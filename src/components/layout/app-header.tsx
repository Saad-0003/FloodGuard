"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  Bell, ChevronRight, CircleHelp, Database, LogOut, Menu, PanelLeftClose, PanelLeftOpen,
  Settings2, UserRound,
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
import { relativeTime } from "@/lib/utils";

type BackendStatus = "demo" | "checking" | "online" | "offline";

const HEALTH_MAX_AGE_MS = 5 * 60 * 1000;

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
  const [backendStatus, setBackendStatus] = useState<BackendStatus>(IS_DEMO_MODE ? "demo" : "checking");
  const lastHealthCheckRef = useRef(0);
  const healthInFlightRef = useRef(false);
  const unread = notifications.filter((n) => !n.read).length;
  const meta = PAGE_META[pathname] ?? { title: "Workspace", description: "FloodGuard AI" };

  useEffect(() => {
    setToday(format(new Date(), "dd MMM yyyy"));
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
              {(IS_DEMO_MODE
                ? [
                    ["Basemap", "OpenStreetMap"],
                    ["Datasets", "Local demo"],
                    ["Models", "Level 1 Decision Tree (demo)"],
                    ["API", "Demo adapter"],
                  ]
                : [
                    ["Basemap", "OpenStreetMap"],
                    ["Datasets", "Demo + shipped model_config"],
                    ["Models", "Level 1 Decision Tree (Flask API)"],
                    ["API", "Flask backend / local mock for demo flows"],
                  ]
              ).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between gap-3 px-4 py-2">
                  <span className="text-muted-foreground">{key}</span>
                  <span className="text-right font-medium text-foreground">{value}</span>
                </div>
              ))}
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
