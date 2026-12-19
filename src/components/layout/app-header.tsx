"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  Bell, ChevronDown, ChevronRight, Database, ExternalLink, Menu,
  PanelLeftClose, PanelLeftOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { LocationSearch } from "@/components/map/location-search";
import { Logo } from "@/components/brand/logo";
import { AppMobileNav } from "@/components/layout/app-sidebar";
import { api, IS_DEMO_MODE } from "@/lib/api";
import { useAppStore } from "@/lib/store/app-store";
import { PAGE_META } from "@/lib/navigation";
import { RelativeTime } from "@/components/common/relative-time";
import type { SearchResult } from "@/lib/types";
import { cn } from "@/lib/utils";

type BackendStatus = "demo" | "checking" | "online" | "offline";

const HEALTH_MAX_AGE_MS = 5 * 60 * 1000;

const PROVENANCE_DATASETS = [
  {
    id: "monsoon",
    label: "Monsoon Flood & Spatial Clustering (2022–2025)",
    fullTitle:
      "A Multi-Resolution Geospatial Dataset of Monsoon Flood Extent and Spatial Clustering for Pakistan (2022–2025)",
    role: "Primary",
    href: "https://zenodo.org/records/20100773",
    ariaLabel: "Open Monsoon Flood & Spatial Clustering dataset on Zenodo",
  },
  {
    id: "raster",
    label: "Pakistan Geospatial Raster (Source)",
    fullTitle: "Geospatial raster dataset for Pakistan (source dataset)",
    role: "Source",
    href: "https://pakistangis.org/raster-datasets/",
    ariaLabel: "Open Pakistan Geospatial Raster dataset",
  },
] as const;

interface AppHeaderProps {
  onMenuClick: () => void;
  mobileNavOpen?: boolean;
  onMobileNavOpenChange?: (open: boolean) => void;
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
}

export function AppHeader({
  onMenuClick,
  mobileNavOpen = false,
  onMobileNavOpenChange,
  sidebarCollapsed = false,
  onToggleSidebar,
}: AppHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { notifications, markNotificationsRead } = useAppStore();
  const [today, setToday] = useState("");
  const [datasetsOpen, setDatasetsOpen] = useState(false);
  const [menuProvenanceOpen, setMenuProvenanceOpen] = useState(false);
  const [menuDatasetsOpen, setMenuDatasetsOpen] = useState(false);
  const [backendStatus, setBackendStatus] = useState<BackendStatus>(IS_DEMO_MODE ? "demo" : "checking");
  const lastHealthCheckRef = useRef(0);
  const healthInFlightRef = useRef(false);
  const unread = notifications.filter((n) => !n.read).length;
  const meta = PAGE_META[pathname] ?? { title: "Workspace", description: "FloodGuard AI" };

  useEffect(() => {
    setToday(format(new Date(), "dd MMM yyyy"));
  }, []);

  useEffect(() => {
    onMobileNavOpenChange?.(false);
    setMenuProvenanceOpen(false);
    setMenuDatasetsOpen(false);
  }, [pathname, onMobileNavOpenChange]);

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

  const isModelAvailable = backendStatus === "online" || backendStatus === "demo";
  const statusDotStyle = {
    backgroundColor: isModelAvailable ? "#34D399" : backendStatus === "offline" ? "#FB7185" : "#94A3B8",
    boxShadow: isModelAvailable
      ? "0 0 0 3px rgba(52, 211, 153, 0.22), 0 0 8px rgba(52, 211, 153, 0.75)"
      : backendStatus === "offline"
        ? "0 0 0 3px rgba(251, 113, 133, 0.22), 0 0 8px rgba(251, 113, 133, 0.75)"
        : "0 0 0 3px rgba(148, 163, 184, 0.2)",
  };
  const statusAriaLabel =
    backendStatus === "checking"
      ? "AI model: checking…"
      : backendStatus === "offline"
        ? "AI model: offline or waking up — click to retry"
        : `AI model: ${backendStatus}`;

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
    <header className="sticky top-0 z-50 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-surface-1 px-3 text-foreground lg:px-4 max-md:h-auto max-md:min-h-[calc(52px+env(safe-area-inset-top))] max-md:gap-1 max-md:pb-0 max-md:pl-[max(0.75rem,env(safe-area-inset-left))] max-md:pr-[max(0.75rem,env(safe-area-inset-right))] max-md:pt-[env(safe-area-inset-top)]">
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 lg:hidden max-md:order-last max-md:h-11 max-md:w-11 max-md:rounded-lg max-md:[&_svg]:size-5"
        onClick={onMenuClick}
        aria-label="Open navigation"
        aria-expanded={mobileNavOpen}
      >
        <Menu className="h-4 w-4" />
      </Button>

      <Link
        href="/"
        className="flex min-w-0 items-center gap-2 md:hidden max-md:order-first max-md:mr-auto max-md:min-h-11"
      >
        <Logo compact showText={false} className="max-md:gap-0" />
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="truncate text-[12px] font-medium text-muted-foreground">FloodGuard AI</span>
          <span className="truncate text-[15px] font-semibold tracking-tight text-foreground">{meta.title}</span>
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

      <div className="ml-auto flex shrink-0 items-center gap-1.5 max-md:gap-1">
        <button
          type="button"
          onClick={() => void checkHealth(true)}
          title={statusAriaLabel}
          aria-label={statusAriaLabel}
          className="hidden items-center gap-1.5 rounded-md border border-border bg-surface-3 px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex max-md:hidden"
          data-testid="backend-status-chip"
        >
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={statusDotStyle}
            aria-hidden
          />
          AI model
        </button>

        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="Open data provenance"
              title="Data provenance"
              className="hidden items-center gap-1.5 rounded-md border border-border bg-surface-3 px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex max-md:hidden"
            >
              <Database className="h-3 w-3" /> Info
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 border-border bg-popover p-0 max-md:w-[calc(100vw-1.5rem)]">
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
                  className="flex w-full items-center justify-between gap-3 px-4 py-2 text-left transition-colors hover:bg-surface-3/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring max-md:min-h-11"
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
                      {PROVENANCE_DATASETS.map((dataset) => (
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
                            <a
                              href={dataset.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`Open: ${dataset.fullTitle}`}
                              aria-label={dataset.ariaLabel}
                              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border bg-surface-2 px-1.5 py-1 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-surface-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring max-md:min-h-11 max-md:px-2.5"
                            >
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              <span>Open</span>
                            </a>
                          </div>
                          <p
                            className="mt-1 break-words text-[10px] leading-relaxed text-muted-foreground"
                            title={dataset.fullTitle}
                          >
                            {dataset.fullTitle}
                          </p>
                        </li>
                      ))}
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

        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative h-8 w-8 max-md:h-11 max-md:w-11 max-md:rounded-lg max-md:[&_svg]:size-5"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unread > 0 && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-primary max-md:right-2.5 max-md:top-2.5" />}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 border-border bg-popover p-0 max-md:w-[calc(100vw-1.5rem)]">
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
                    <RelativeTime value={n.time} className="mt-1 block text-[10px] text-muted-foreground/70" />
                  </div>
                </div>
              ))}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <Sheet open={mobileNavOpen} onOpenChange={onMobileNavOpenChange}>
        <SheetContent
          side="top"
          overlayClassName="max-md:bg-black/40"
          className="gap-0 rounded-b-2xl border-b border-border bg-surface-2 p-0"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 pr-14">
            <div className="min-w-0">
              <SheetTitle className="text-[16px]">Menu</SheetTitle>
              <p className="mt-0.5 truncate text-[12px] text-muted-foreground">{meta.title}</p>
            </div>
          </div>

          <div className="px-2 py-2">
            <AppMobileNav onNavigate={() => onMobileNavOpenChange?.(false)} />

            <div className="mt-2 space-y-0.5 border-t border-border px-0 pb-1 pt-3">
              <button
                type="button"
                onClick={() => void checkHealth(true)}
                aria-label={statusAriaLabel}
                className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-[13px] font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-3 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="h-2 w-2 shrink-0 rounded-full" style={statusDotStyle} aria-hidden />
                <span>AI model</span>
                <span className="ml-auto text-[12px] font-normal text-muted-foreground">
                  {backendStatus === "demo"
                    ? "Demo mode"
                    : backendStatus === "online"
                      ? "Online"
                      : backendStatus === "offline"
                        ? "Offline — tap to retry"
                        : "Checking…"}
                </span>
              </button>

              <button
                type="button"
                aria-expanded={menuProvenanceOpen}
                aria-controls="mobile-provenance"
                onClick={() => setMenuProvenanceOpen((prev) => !prev)}
                className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 text-left text-[13px] font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-3 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex items-center gap-2.5">
                  <Database className="h-4 w-4 shrink-0" aria-hidden />
                  Data provenance
                </span>
                <ChevronDown
                  aria-hidden
                  className={cn("h-4 w-4 shrink-0 transition-transform duration-200", menuProvenanceOpen && "rotate-180")}
                />
              </button>

              <div
                id="mobile-provenance"
                aria-hidden={!menuProvenanceOpen}
                className={cn(
                  "grid transition-[grid-template-rows] duration-200 ease-out",
                  menuProvenanceOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                )}
              >
                <div className="min-h-0 overflow-hidden">
                  <div className="space-y-3 px-3 pb-2 pt-1">
                    <p className="text-[12px] leading-relaxed text-muted-foreground">
                      {IS_DEMO_MODE
                        ? "This workspace runs on illustrative local demo data. No live monitoring or verified risk rankings. The prediction page uses a tehsil-level demo adapter aligned to the Level 1 model."
                        : "Predictions come from the local Flask backend serving the shipped Level 1 Decision Tree (tehsil-level historical observed flood frequency, 2022–2025). Maps, focus areas, reports and other workspace content remain illustrative demo data."}
                    </p>

                    <div className="rounded-lg border border-border bg-surface-3/60">
                      <button
                        type="button"
                        aria-expanded={menuDatasetsOpen}
                        aria-controls="mobile-provenance-datasets"
                        onClick={() => setMenuDatasetsOpen((prev) => !prev)}
                        className="flex min-h-11 w-full items-center justify-between gap-3 px-3 text-left text-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                      >
                        <span className="text-muted-foreground">Datasets</span>
                        <span className="flex min-w-0 items-center justify-end gap-1.5 text-right font-medium text-foreground">
                          <span className="truncate">2 datasets · Monsoon &amp; raster</span>
                          <ChevronDown
                            aria-hidden
                            className={cn("h-3.5 w-3.5 shrink-0 transition-transform duration-200", menuDatasetsOpen && "rotate-180")}
                          />
                        </span>
                      </button>
                      <div
                        id="mobile-provenance-datasets"
                        aria-hidden={!menuDatasetsOpen}
                        className={cn(
                          "grid transition-[grid-template-rows] duration-200 ease-out",
                          menuDatasetsOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                        )}
                      >
                        <div className="min-h-0 overflow-hidden">
                          <ul className="space-y-2 px-3 pb-3 pt-1">
                            {PROVENANCE_DATASETS.map((dataset) => (
                              <li key={dataset.id} className="min-w-0 rounded-md border border-border bg-surface-2 p-2.5">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="min-w-0 break-words text-[12px] font-medium leading-snug text-foreground">
                                    {dataset.label}
                                    <span className="ml-1.5 inline-block rounded-sm border border-border bg-surface-3 px-1 py-0.5 align-middle text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                                      {dataset.role}
                                    </span>
                                  </p>
                                  <a
                                    href={dataset.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={dataset.ariaLabel}
                                    className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-md border border-border bg-surface-2 px-2.5 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-surface-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Open</span>
                                  </a>
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>

                    <dl className="space-y-1.5 text-[12px]">
                      <div className="flex items-start justify-between gap-3">
                        <dt className="text-muted-foreground">Basemap</dt>
                        <dd className="text-right font-medium text-foreground">OpenStreetMap</dd>
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <dt className="text-muted-foreground">Models</dt>
                        <dd className="text-right font-medium text-foreground">
                          {IS_DEMO_MODE ? "Level 1 Decision Tree (demo)" : "Level 1 Decision Tree (Flask API)"}
                        </dd>
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <dt className="text-muted-foreground">API</dt>
                        <dd className="text-right font-medium text-foreground">
                          {IS_DEMO_MODE ? "Demo adapter" : "Flask backend / local mock for demo flows"}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
