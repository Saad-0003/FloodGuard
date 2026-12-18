"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  Bell, Check, ChevronDown, ChevronRight, CircleHelp, Copy, Database, LogOut, Menu,
  PanelLeftClose, PanelLeftOpen, Settings2, UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { LocationSearch } from "@/components/map/location-search";
import { api, IS_DEMO_MODE } from "@/lib/api";
import { useAppStore } from "@/lib/store/app-store";
import { PAGE_META } from "@/lib/navigation";
import type { SearchResult } from "@/lib/types";
import { cn, relativeTime } from "@/lib/utils";

type BackendStatus = "demo" | "checking" | "online" | "offline";

const HEALTH_MAX_AGE_MS = 5 * 60 * 1000;

const PROVENANCE_DATASETS = [
  {
    id: "monsoon",
    label: "Monsoon Flood & Spatial Clustering (2022–2025)",
    fullTitle:
      "A Multi-Resolution Geospatial Dataset of Monsoon Flood Extent and Spatial Clustering for Pakistan (2022–2025)",
    role: "Primary",
  },
  {
    id: "raster",
    label: "Pakistan Geospatial Raster (Source)",
    fullTitle: "Geospatial raster dataset for Pakistan (source dataset)",
    role: "Source",
  },
] as const;

interface AppHeaderProps {
  onMenuClick: () => void;
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
}

export function AppHeader({ onMenuClick, sidebarCollapsed = false, onToggleSidebar }: AppHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { notifications, markNotificationsRead } = useAppStore();
  const [today, setToday] = useState("");
  const [datasetsOpen, setDatasetsOpen] = useState(false);
  const [copiedDataset, setCopiedDataset] = useState<string | null>(null);
  const copyResetTimerRef = useRef<number | null>(null);
  const [backendStatus, setBackendStatus] = useState<BackendStatus>(IS_DEMO_MODE ? "demo" : "checking");
  const lastHealthCheckRef = useRef(0);
  const healthInFlightRef = useRef(false);
  const unread = notifications.filter((n) => !n.read).length;
  const meta = PAGE_META[pathname] ?? { title: "Workspace", description: "FloodGuard AI" };

  useEffect(() => {
    setToday(format(new Date(), "dd MMM yyyy"));
  }, []);

  useEffect(
    () => () => {
      if (copyResetTimerRef.current) window.clearTimeout(copyResetTimerRef.current);
    },
    [],
  );

  const copyDatasetCitation = useCallback(async (id: string, citation: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(citation);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = citation;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopiedDataset(id);
      if (copyResetTimerRef.current) window.clearTimeout(copyResetTimerRef.current);
      copyResetTimerRef.current = window.setTimeout(() => setCopiedDataset(null), 1600);
    } catch {
      // Clipboard access can be blocked by permissions; keep the list usable either way.
    }
  }, []);

  const checkHealth = useCallback(async (force = false) => {
    if (IS_DEMO_MODE) {
      setBackendStatus("demo");
      return;
    }
    const now = Date.now();
    if (!force && now - lastHealthCheckRef.current < HEALTH_MAX_AGE_MS) return;
    if (healthInFlightRef.current) return;
    healthInFlightRef.current = true;
    setBackendStatus((prev) => (prev === "online" || prev === "offline" ? prev : "checking"));
    try {
      const health = await api.getHealth();
      setBackendStatus(health.status === "ok" && health.modelLoaded ? "online" : "offline");
    } catch {
      setBackendStatus("offline");
    } finally {
      lastHealthCheckRef.current = Date.now();
      healthInFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (IS_DEMO_MODE) return;
    void checkHealth(true);
    const onFocus = () => void checkHealth();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [checkHealth]);

  const statusColor =
    backendStatus === "online" ? "#4EAE8C" : backendStatus === "offline" ? "#DE5B5B" : "#94A3B8";
  const statusLabel =
    backendStatus === "checking" ? "Model: checking…" : `Model: ${backendStatus}`;
  const statusTitle = IS_DEMO_MODE
    ? "Demo mode is on — predictions use the local mock adapter. Set NEXT_PUBLIC_DEMO_MODE=false to call the Flask backend."
    : backendStatus === "online"
      ? "Flask backend /health responded with the model loaded. Click to re-check."
      : backendStatus === "offline"
        ? "Flask backend /health is unreachable. Click to re-check."
        : "Checking the Flask backend /health endpoint…";

  function handleLocationSelect(result: SearchResult) {
    const params = new URLSearchParams();
    params.set("loc", result.id);
    params.set("lat", String(result.latitude));
    params.set("lng", String(result.longitude));
    params.set("name", result.name);
    params.set("province", result.province);
    router.push(`/risk-map?${params.toString()}`);
  }

  return (
    <header className="sticky top-0 z-50 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-surface-1/95 px-3 text-foreground backdrop-blur-md lg:px-4">
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 lg:hidden"
        onClick={onMenuClick}
        aria-label="Open navigation"
      >
        <Menu className="h-4 w-4" />
      </Button>

      <Link href="/" className="flex items-center md:hidden">
        <span className="text-[13px] font-semibold tracking-tight text-foreground">
          FloodGuard <span className="text-primary">AI</span>
        </span>
      </Link>

      {onToggleSidebar && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="hidden h-8 w-8 lg:inline-flex"
              onClick={onToggleSidebar}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}</TooltipContent>
        </Tooltip>
      )}

      <div className="hidden min-w-0 shrink-0 items-center gap-1.5 text-[12px] md:flex">
        <Link href="/" className="text-muted-foreground transition-colors hover:text-foreground">
          FloodGuard
        </Link>
        <ChevronRight className="h-3 w-3 text-muted-foreground/50" />
        <span className="truncate font-medium text-foreground">{meta.title}</span>
      </div>

      <div className="mx-auto hidden w-full max-w-sm md:block lg:max-w-md">
        <LocationSearch onSelect={handleLocationSelect} placeholder="Search city or district…" compact showOnlineOption />
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => void checkHealth(true)}
          title={statusTitle}
          aria-label={statusTitle}
          className="hidden items-center gap-1.5 rounded-md border border-border bg-surface-3 px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-4 hover:text-foreground sm:inline-flex"
          data-testid="backend-status-chip"
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: statusColor }}
            aria-hidden
          />
          {statusLabel}
        </button>

        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="hidden items-center gap-1.5 rounded-md border border-border bg-surface-3 px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-4 hover:text-foreground sm:flex"
            >
              <Database className="h-3 w-3" /> {IS_DEMO_MODE ? "Demo data" : "Data & model"}
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 border-border bg-popover p-0">
            <div className="border-b border-border px-4 py-3">
              <p className="text-[12px] font-semibold text-foreground">Data provenance</p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                {IS_DEMO_MODE
                  ? "This workspace runs on illustrative local demo data. No live monitoring or verified risk rankings. The prediction page uses a tehsil-level demo adapter aligned to the Level 1 model."
                  : "Predictions come from the local Flask backend serving the shipped Level 1 Decision Tree (tehsil-level historical observed flood frequency, 2022–2025). Maps, focus areas, reports and other workspace content remain illustrative demo data."}
              </p>
            </div>
            <div className="divide-y divide-border text-[11px]">
              <div className="flex items-center justify-between gap-3 px-4 py-2">
                <span className="text-muted-foreground">Basemap</span>
                <span className="text-right font-medium text-foreground">OpenStreetMap</span>
              </div>

              <div>
                <button
                  type="button"
                  aria-expanded={datasetsOpen}
                  aria-controls="provenance-datasets"
                  onClick={() => setDatasetsOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-2 text-left transition-colors hover:bg-surface-3/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <span className="text-muted-foreground">Datasets</span>
                  <span className="flex min-w-0 items-center justify-end gap-1.5 text-right font-medium text-foreground">
                    <span className="truncate">
                      2 datasets <span className="font-normal text-muted-foreground">· Monsoon &amp; raster</span>
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className={cn(
                        "h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-200",
                        datasetsOpen && "rotate-180",
                      )}
                    />
                  </span>
                </button>
                <div
                  id="provenance-datasets"
                  aria-hidden={!datasetsOpen}
                  className={cn(
                    "grid transition-[grid-template-rows] duration-200 ease-out",
                    datasetsOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                  )}
                >
                  <div className="min-h-0 overflow-hidden">
                    <ul className="space-y-2 px-4 pb-3 pt-1">
                      {PROVENANCE_DATASETS.map((dataset) => {
                        const isCopied = copiedDataset === dataset.id;
                        return (
                          <li
                            key={dataset.id}
                            className="min-w-0 rounded-md border border-border bg-surface-3/60 p-2.5"
                            title={dataset.fullTitle}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="min-w-0 break-words text-[11px] font-medium leading-snug text-foreground">
                                {dataset.label}
                                <span className="ml-1.5 inline-block rounded-sm border border-border bg-surface-2 px-1 py-0.5 align-middle text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
                                  {dataset.role}
                                </span>
                              </p>
                              <button
                                type="button"
                                onClick={() => void copyDatasetCitation(dataset.id, dataset.fullTitle)}
                                title={`Copy citation: ${dataset.fullTitle}`}
                                aria-label={isCopied ? "Citation copied" : `Copy citation for ${dataset.label}`}
                                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border bg-surface-2 px-1.5 py-1 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-surface-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                {isCopied ? (
                                  <Check className="h-3 w-3 text-primary" aria-hidden="true" />
                                ) : (
                                  <Copy className="h-3 w-3" aria-hidden="true" />
                                )}
                                <span aria-live="polite">{isCopied ? "Copied" : "Copy"}</span>
                              </button>
                            </div>
                            <p
                              className="mt-1 break-words text-[10px] leading-relaxed text-muted-foreground"
                              title={dataset.fullTitle}
                            >
                              {dataset.fullTitle}
                            </p>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 px-4 py-2">
                <span className="text-muted-foreground">Models</span>
                <span className="text-right font-medium text-foreground">
                  {IS_DEMO_MODE ? "Level 1 Decision Tree (demo)" : "Level 1 Decision Tree (Flask API)"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-2">
                <span className="text-muted-foreground">API</span>
                <span className="text-right font-medium text-foreground">
                  {IS_DEMO_MODE ? "Demo adapter" : "Flask backend / local mock for demo flows"}
                </span>
              </div>
            </div>
          </PopoverContent>
        </Popover>

        <div className="hidden text-[11px] tabular text-muted-foreground xl:block">
          <span className="text-foreground/80">{today || "—"}</span>
          <span className="ml-1.5 text-muted-foreground/60">PKT</span>
        </div>

        <div className="mx-1 hidden h-5 w-px bg-border sm:block" />

        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative h-8 w-8" aria-label="Notifications">
              <Bell className="h-4 w-4" />
              {unread > 0 && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-primary" />}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 border-border bg-popover p-0">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div>
                <p className="text-[12px] font-semibold text-foreground">Activity</p>
                <p className="text-[11px] text-muted-foreground">Demo workspace events</p>
              </div>
              {unread > 0 && (
                <Button variant="link" className="h-auto p-0 text-[11px] text-primary" onClick={markNotificationsRead}>
                  Mark read
                </Button>
              )}
            </div>
            <div className="max-h-80 overflow-y-auto">
              {notifications.map((n) => (
                <div key={n.id} className="flex gap-2.5 border-b border-border/70 px-4 py-2.5 last:border-0">
                  <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${n.read ? "bg-surface-4" : "bg-primary"}`} />
                  <div className="min-w-0">
                    <p className="text-[12px] font-medium text-foreground">{n.title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{n.description}</p>
                    <p className="mt-1 text-[10px] text-muted-foreground/70">{relativeTime(n.time)}</p>
                  </div>
                </div>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background" aria-label="User menu">
              <Avatar className="h-7 w-7 border border-border">
                <AvatarFallback className="rounded-full bg-surface-3 text-[10px]">FG</AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 border-border bg-popover">
            <DropdownMenuLabel className="text-[11px] font-normal text-muted-foreground">
              <span className="block text-[12px] font-medium text-foreground">Demo user</span>
              frontend@floodguard.demo
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/settings")}><UserRound /> Profile</DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/settings")}><Settings2 /> Preferences</DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/settings")}><CircleHelp /> About</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() =>
                toast.info("Demo mode", { description: "There is no account or sign-out in this frontend demo." })
              }
            >
              <LogOut /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
