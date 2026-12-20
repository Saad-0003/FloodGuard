"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  Bell, ChevronDown, ChevronRight, Database, ExternalLink, Menu,
  PanelLeftClose, PanelLeftOpen, X,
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
  const menuButtonRef = useRef<HTMLButtonElement>(null);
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
    <header className="sticky top-0 z-50 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-surface-1 px-3 text-foreground lg:px-4 max-md:fixed max-md:inset-x-0 max-md:top-0 max-md:z-[60] max-md:h-[calc(48px+env(safe-area-inset-top))] max-md:gap-1 max-md:pb-0 max-md:pl-[max(0.75rem,env(safe-area-inset-left))] max-md:pr-[max(0.75rem,env(safe-area-inset-right))] max-md:pt-[env(safe-area-inset-top)]">
      <Button
        ref={menuButtonRef}
        variant="ghost"
        size="icon"
        className="relative h-8 w-8 lg:hidden max-md:order-last max-md:h-9 max-md:w-9 max-md:rounded-lg max-md:after:absolute max-md:after:-inset-1 max-md:after:content-[''] max-md:[&_svg]:size-[18px]"
        onClick={onMenuClick}
        aria-label={mobileNavOpen ? "Close navigation" : "Open navigation"}
        aria-expanded={mobileNavOpen}
      >
        {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
      </Button>

      <Link
        href="/"
        className="flex min-w-0 items-center gap-2 md:hidden max-md:order-first max-md:mr-auto max-md:min-h-9"
      >
        <Logo compact showText={false} className="max-md:gap-0" iconClassName="max-md:h-7 max-md:w-7" />
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="truncate text-[12px] font-medium text-muted-foreground max-md:hidden">FloodGuard AI</span>
          <span className="truncate text-[15px] font-semibold tracking-tight text-foreground max-md:text-[15px]">{meta.title}</span>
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
          className="relative hidden items-center gap-1.5 rounded-md border border-border bg-surface-3 px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex max-md:inline-flex max-md:h-9 max-md:w-9 max-md:justify-center max-md:border-0 max-md:bg-transparent max-md:px-0 max-md:after:absolute max-md:after:-inset-1 max-md:after:content-['']"
          data-testid="backend-status-chip"
        >
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={statusDotStyle}
            aria-hidden
          />
          <span className="max-md:hidden">AI model</span>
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
          <PopoverContent align="end" collisionPadding={8} className="w-80 border-border bg-popover p-0 max-md:w-[min(22rem,calc(100vw-16px))]">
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
              className="relative h-8 w-8 max-md:h-9 max-md:w-9 max-md:rounded-lg max-md:after:absolute max-md:after:-inset-1 max-md:after:content-[''] max-md:[&_svg]:size-[18px]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unread > 0 && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-primary max-md:right-2 max-md:top-2" />}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" sideOffset={6} collisionPadding={8} className="w-80 border-border bg-popover p-0 max-md:w-[min(22rem,calc(100vw-16px))] max-md:max-h-[60svh] max-md:overflow-y-auto">
            <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3 max-md:px-3 max-md:py-2.5">
              <div>
                <p className="text-[12px] font-semibold text-foreground max-md:text-[13px]">Activity</p>
                <p className="text-[11px] text-muted-foreground">Demo workspace events</p>
              </div>
              {unread > 0 && (
                <Button variant="link" className="h-auto p-0 text-[11px] text-primary max-md:h-7 max-md:rounded-md max-md:px-2 max-md:py-0 max-md:text-[12px] max-md:hover:bg-surface-3 max-md:hover:no-underline" onClick={markNotificationsRead}>
                  Mark read
                </Button>
              )}
            </div>
            <div className="max-h-80 overflow-y-auto max-md:max-h-[calc(60svh-52px)]">
              {notifications.map((n) => (
                <div key={n.id} className="flex gap-2.5 border-b border-border/70 px-4 py-2.5 last:border-0 max-md:gap-2 max-md:px-3 max-md:py-2">
                  <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${n.read ? "bg-surface-4" : "bg-primary"}`} />
                  <div className="min-w-0">
                    <p className="text-[12px] font-medium text-foreground max-md:text-[13px] max-md:leading-snug">{n.title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground max-md:line-clamp-2 max-md:text-[12px] max-md:leading-snug">{n.description}</p>
                    <RelativeTime value={n.time} className="mt-1 block text-[10px] text-muted-foreground/70 max-md:mt-0.5 max-md:text-[11px]" />
                  </div>
                </div>
              ))}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {mobileNavOpen && (
        <div
          aria-hidden="true"
          data-fg-menu-backdrop=""
          className="pointer-events-none fixed inset-x-0 bottom-0 top-[calc(48px+env(safe-area-inset-top))] z-[1002] bg-black/40 duration-200 animate-in fade-in-0 motion-reduce:animate-none md:hidden"
        />
      )}

      <Sheet open={mobileNavOpen} onOpenChange={onMobileNavOpenChange} modal={false}>
        <SheetContent
          side="right"
          hideClose
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.currentTarget as HTMLElement | null)?.focus({ preventScroll: true });
          }}
          onInteractOutside={(event) => {
            if (menuButtonRef.current?.contains(event.target as Node)) event.preventDefault();
          }}
          overlayClassName="max-md:top-[calc(48px+env(safe-area-inset-top))] max-md:bg-black/40"
          className="gap-0 p-0 max-md:bottom-auto max-md:right-2 max-md:top-[calc(48px+env(safe-area-inset-top)+8px)] max-md:h-auto max-md:max-h-[calc(100svh-48px-env(safe-area-inset-top)-24px)] max-md:w-[min(17rem,80vw)] max-md:overflow-hidden max-md:overscroll-contain max-md:rounded-xl max-md:border max-md:border-border max-md:data-[state=open]:duration-200 max-md:data-[state=closed]:duration-200 max-md:motion-reduce:animate-none max-md:motion-reduce:transition-none md:inset-x-0 md:inset-y-auto md:top-[calc(56px+env(safe-area-inset-top))] md:h-auto md:w-auto md:max-w-none md:max-h-[calc(100svh-72px-env(safe-area-inset-top))] md:rounded-b-2xl md:border-b md:border-l-0 md:border-border md:data-[state=closed]:slide-out-to-top md:data-[state=open]:slide-in-from-top md:data-[state=closed]:[--tw-exit-translate-x:0] md:data-[state=open]:[--tw-enter-translate-x:0]"
        >
          <SheetTitle className="sr-only">Menu</SheetTitle>

          <div className="px-2 py-1 max-md:min-h-0 max-md:overflow-y-auto max-md:overscroll-contain max-md:pt-3">
            <AppMobileNav onNavigate={() => onMobileNavOpenChange?.(false)} />

            <div className="mt-1 space-y-0 border-t border-border px-0 pb-0 pt-1">
              {/* Phone menu is nav-first: model status lives as the header dot. */}
              <button
                type="button"
                onClick={() => void checkHealth(true)}
                aria-label={statusAriaLabel}
                className="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-[12px] font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-3 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring max-md:hidden"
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
                className="relative flex min-h-9 w-full items-center justify-between gap-3 rounded-lg px-3 text-left text-[12px] font-medium text-muted-foreground transition-colors duration-150 after:absolute after:-inset-y-1 after:content-[''] hover:bg-surface-3 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
