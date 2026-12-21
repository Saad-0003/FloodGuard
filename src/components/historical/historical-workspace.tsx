"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import {
  CalendarDays,
  List,
  ExternalLink,
  Loader2,
  MapPinned,
  RotateCcw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { EmptyState } from "@/components/common/empty-state";
import { HistoricalEventCard } from "@/components/historical/historical-event-card";
import { HistoricalOfflineNotice } from "@/components/historical/historical-offline-notice";
import { HISTORICAL_EVENTS } from "@/data/historicalEvents";
import {
  HISTORICAL_ARCHIVE_PAGE_URL,
  HISTORICAL_ARCHIVE_SOURCE_LABEL,
  fetchHistoricalArchive,
  readArchiveCache,
  writeArchiveCache,
} from "@/lib/historical-archive";
import {
  ESTIMATE_NOTE,
  formatEstimatedCompact,
  getHistoricalEventMetrics,
  sumHistoricalEventMetrics,
} from "@/lib/historical-estimates";
import { cn, formatCompact, formatNumber } from "@/lib/utils";
import type { HistoricalDataSource, HistoricalEvent } from "@/lib/types";

const BeforeAfterCompare = dynamic(
  () => import("@/components/historical/before-after-compare").then((mod) => mod.BeforeAfterCompare),
  {
    ssr: false,
    loading: () => (
      <div className="space-y-3">
        <div className="h-[clamp(270px,42svh,420px)] w-full animate-pulse rounded-xl border bg-surface-3 lg:h-[clamp(260px,calc(100dvh-370px),680px)]" />
        <div className="h-7 w-full animate-pulse rounded-lg bg-surface-3" />
      </div>
    ),
  },
);

const ALL = "All";
const ALL_PROVINCES = "All regions";

function formatSyncTime(timestamp: number): string {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date(timestamp));
}

export function HistoricalWorkspace() {
  const searchParams = useSearchParams();
  const [records, setRecords] = useState<HistoricalEvent[]>(HISTORICAL_EVENTS);
  const [dataSource, setDataSource] = useState<HistoricalDataSource>("sample");
  const [loading, setLoading] = useState(true);
  const [lastSynced, setLastSynced] = useState<number | null>(null);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [mapView, setMapView] = useState(false);
  const [mapMounted, setMapMounted] = useState(false);

  // Keep the map mounted after first use, but defer tile requests on phones.
  useEffect(() => {
    if (mapMounted) return;
    const wide = window.matchMedia("(min-width: 1024px)");
    const mount = () => { if (wide.matches || mapView) setMapMounted(true); };
    mount();
    wide.addEventListener("change", mount);
    return () => wide.removeEventListener("change", mount);
  }, [mapView, mapMounted]);
  const mapSelect = useRef<HTMLButtonElement>(null);
  const mappedRow = useRef<HTMLLIElement>(null);
  const returnFocus = useRef<HTMLButtonElement | null>(null);
  const showMapAfterClose = useRef(false);
  const loadTokenRef = useRef(0);
  const appliedYearParamRef = useRef<string | null>(null);

  const [year, setYear] = useState(ALL);
  const [province, setProvince] = useState(ALL_PROVINCES);
  const [activeEvent, setActiveEvent] = useState<HistoricalEvent | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [compareEvent, setCompareEvent] = useState<HistoricalEvent>(HISTORICAL_EVENTS[3]);

  const loadArchive = useCallback(async () => {
    const token = loadTokenRef.current + 1;
    loadTokenRef.current = token;

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setRecords(HISTORICAL_EVENTS);
      setDataSource("sample");
      setLastSynced(null);
      setLoading(false);
      setNoticeOpen(true);
      return;
    }

    setLoading(true);
    try {
      const archive = await fetchHistoricalArchive();
      if (loadTokenRef.current !== token) return;
      setRecords(archive);
      setDataSource("archive");
      setLastSynced(Date.now());
      writeArchiveCache(archive);
      setLoading(false);
    } catch {
      if (loadTokenRef.current !== token) return;
      setRecords(HISTORICAL_EVENTS);
      setDataSource("sample");
      setLastSynced(null);
      setNoticeOpen(true);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (navigator.onLine) {
      const cached = readArchiveCache();
      if (cached) {
        setRecords(cached.records);
        setDataSource("archive");
        setLastSynced(cached.fetchedAt);
      }
    }
    void loadArchive();
    return () => {
      loadTokenRef.current += 1;
    };
  }, [loadArchive]);

  useEffect(() => {
    const handleOnline = () => {
      void loadArchive();
    };
    const handleOffline = () => {
      loadTokenRef.current += 1;
      setRecords(HISTORICAL_EVENTS);
      setDataSource("sample");
      setLastSynced(null);
      setLoading(false);
      setNoticeOpen(true);
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [loadArchive]);

  const isArchive = dataSource === "archive";

  const years = useMemo(
    () => Array.from(new Set(records.map((event) => event.year))).sort((a, b) => a - b),
    [records],
  );

  const provinces = useMemo<string[]>(
    () => Array.from(new Set(records.map((event) => event.province as string))),
    [records],
  );

  const events = useMemo(
    () => records.filter((event) => {
      if (year !== ALL && String(event.year) !== year) return false;
      if (province !== ALL_PROVINCES && event.province !== province && !event.affectedDistricts.some((d) => province.includes(d))) return false;
      return true;
    }),
    [records, year, province],
  );

  const totals = useMemo(() => ({
    events: events.length,
    districts: new Set(events.flatMap((e) => e.affectedDistricts)).size,
  }), [events]);

  const metricTotals = useMemo(
    () => sumHistoricalEventMetrics(events, isArchive),
    [events, isArchive],
  );
  const activeMetrics = useMemo(
    () => (activeEvent ? getHistoricalEventMetrics(activeEvent, isArchive) : null),
    [activeEvent, isArchive],
  );

  // Keep filters valid when switching between bundled sample records and the live archive.
  useEffect(() => {
    if (year !== ALL && !years.includes(Number(year))) setYear(ALL);
    if (province !== ALL_PROVINCES && !provinces.includes(province)) setProvince(ALL_PROVINCES);
  }, [year, province, years, provinces]);

  // Apply a deep-linked year once the archive has settled (or fallen back).
  useEffect(() => {
    const yearParam = searchParams.get("year");
    if (!yearParam || loading) return;
    if (appliedYearParamRef.current === yearParam) return;
    const event = records.find((item) => String(item.year) === yearParam);
    if (!event) return;
    appliedYearParamRef.current = yearParam;
    setYear(yearParam);
    setActiveEvent(event);
    setCompareEvent(event);
    setDrawerOpen(true);
  }, [loading, records, searchParams]);

  // Replace an open sample drawer if the archive loaded without that record.
  useEffect(() => {
    if (!activeEvent) return;
    const next = records.find((item) => item.id === activeEvent.id);
    if (next) {
      if (next !== activeEvent) setActiveEvent(next);
    } else {
      setActiveEvent(null);
      setDrawerOpen(false);
    }
  }, [records, activeEvent]);

  // Keep the comparison pointed at a record that exists in the active dataset.
  useEffect(() => {
    setCompareEvent((previous) => records.find((item) => item.id === previous.id) ?? records[records.length - 1] ?? HISTORICAL_EVENTS[3]);
  }, [records]);

  const mapped = events.find(event => event.id === compareEvent.id) ?? events[0];

  function openEvent(event: HistoricalEvent) {
    returnFocus.current = document.activeElement instanceof HTMLButtonElement ? document.activeElement : null;
    setActiveEvent(event);
    setCompareEvent(event);
    setDrawerOpen(true);
  }

  function resetFilters() {
    setYear(ALL);
    setProvince(ALL_PROVINCES);
  }

  const locationNoun = isArchive ? "location" : "district";
  const estimated = metricTotals.affectedEstimated || metricTotals.housesEstimated;
  const source = isArchive
    ? `${HISTORICAL_ARCHIVE_SOURCE_LABEL} · Public archive${lastSynced ? ` · Synced ${formatSyncTime(lastSynced)}` : ""}`
    : "Sample archive · Illustrative figures";

  return (
    <div className="fg-page space-y-5 md:py-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="atlas-title">Historical floods</h1>
          <p role="status" className="atlas-caption flex items-center gap-2">
            {loading && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
            {loading ? isArchive ? "Refreshing public archive…" : "Loading public archive · Showing samples" : source}
          </p>
        </div>
        <div className="grid w-full grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)_auto] gap-2 sm:w-auto sm:grid-cols-[124px_210px_auto]">
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger aria-label="Filter by year" className={cn("min-h-11 min-w-0 px-2 max-md:text-sm lg:px-3", year !== ALL && "lg:border-primary/60")}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All years</SelectItem>
              {years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={province} onValueChange={setProvince}>
            <SelectTrigger aria-label="Filter by region" className={cn("h-auto min-h-11 min-w-0 gap-1 whitespace-normal px-2 text-left max-md:text-sm [&>span]:whitespace-normal lg:px-3", province !== ALL_PROVINCES && "lg:border-primary/60")}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_PROVINCES}>{ALL_PROVINCES}</SelectItem>
              {provinces.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={resetFilters} aria-label="Reset filters" title="Reset filters" className="h-11 min-w-11 px-2">
            <RotateCcw aria-hidden="true" /><span className="hidden md:inline">Reset</span>
          </Button>
        </div>
      </div>

      <section aria-label="Filtered flood impact" className="fg-panel p-4 md:px-6 lg:grid lg:grid-cols-[1fr_1.4fr] lg:items-center lg:gap-x-6 lg:gap-y-1">
        <p aria-live="polite" className={cn("mb-3 text-sm font-medium lg:mb-0 lg:text-base lg:tabular-nums", !estimated && "lg:row-span-2")}>
          {totals.events} {totals.events === 1 ? "event" : "events"} · {totals.districts} {locationNoun}{totals.districts !== 1 && "s"} referenced
        </p>
        <dl className="grid grid-cols-2 divide-x border-t pt-3 lg:col-start-2 lg:row-[1/3] lg:border-l lg:border-t-0 lg:pt-0">
          <div className="pr-2 lg:pl-6">
            <dt className="text-[13px] text-muted-foreground md:text-sm">People affected</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums tracking-tight md:text-3xl">
              {metricTotals.affectedEstimated && "≈ "}{formatCompact(metricTotals.affectedPeople)}
            </dd>
          </div>
          <div className="pl-3 md:pl-6">
            <dt className="text-[13px] text-muted-foreground md:text-sm">Houses damaged</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums tracking-tight md:text-3xl">
              {metricTotals.housesEstimated && "≈ "}{formatCompact(metricTotals.housesDamaged)}
            </dd>
          </div>
        </dl>
        {estimated && <p className="mt-3 text-xs leading-relaxed text-muted-foreground lg:mt-0 lg:max-w-[46ch] lg:text-[13px]">≈ Includes unverified estimates based on alerts and regions.</p>}
      </section>

      {!mapped ? (
        <EmptyState icon={CalendarDays} title="No events match these filters" description="Try another year or region." action={<Button variant="outline" onClick={resetFilters}>Reset filters</Button>} />
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-6">
          <div role="group" aria-label="Archive view" className="grid grid-cols-2 gap-1 rounded-xl border bg-surface-1 p-1 lg:hidden">
            {[{name: "Timeline", icon: List, map: false}, {name: "Event map", icon: MapPinned, map: true}].map(({name, icon: Icon, map}) => (
              <button key={name} type="button" aria-pressed={mapView === map} onClick={() => setMapView(map)}
                className="flex min-h-11 items-center justify-center gap-2 rounded-lg text-sm font-medium text-muted-foreground transition-colors hover:text-foreground aria-pressed:bg-surface-3 aria-pressed:text-primary">
                <Icon size={17} aria-hidden="true" />{name}
              </button>
            ))}
          </div>
          <section aria-label="Event timeline" className={cn("min-w-0", mapView && "max-lg:hidden")}>
            <h2 className="fg-section-title mb-3 hidden lg:block">Event timeline</h2>
            <ol className="divide-y">
              {events.map(event => (
                <li key={event.id} ref={mapped.id === event.id ? mappedRow : null}
                  className="lg:flex lg:items-center lg:gap-2 lg:py-1">
                  <HistoricalEventCard event={event} isArchive={isArchive} onOpen={() => openEvent(event)} selected={mapped.id === event.id} />
                  <button type="button" onClick={() => setCompareEvent(event)}
                    title="Show on map" aria-label={`Show ${event.name}, ${event.eventDateLabel ?? event.year} on map`}
                    aria-pressed={mapped.id === event.id}
                    className="hidden size-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-surface-3 hover:text-foreground aria-pressed:bg-primary/10 aria-pressed:text-primary lg:flex">
                    <MapPinned aria-hidden size={18} />
                  </button>
                </li>
              ))}
            </ol>
          </section>
          <section aria-label="Event map" className={cn("min-w-0 space-y-3 lg:sticky lg:top-20", !mapView && "max-lg:hidden")}>
            <div className="hidden items-center justify-between gap-3 lg:flex">
              <h2 className="fg-section-title">Event map</h2>
              <button type="button" className="flex items-center gap-1.5 text-sm font-medium text-primary hover:underline" onClick={() => {
                mappedRow.current?.querySelector("button")?.focus({ preventScroll: true });
                mappedRow.current?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
              }}>
                <List aria-hidden size={16} /> Find in timeline
              </button>
            </div>
            <Select value={mapped.id} onValueChange={id => {
              const selected = events.find(item => item.id === id);
              if (selected) setCompareEvent(selected);
            }}>
              <SelectTrigger ref={mapSelect} aria-label="Event to display on map" className="h-auto min-h-11 gap-2 text-left max-md:text-sm [&>span]:whitespace-normal"><SelectValue /></SelectTrigger>
              <SelectContent className="max-w-[calc(100vw-1.5rem)]">
                {events.map(event => (
                  <SelectItem key={event.id} value={event.id}>
                    {event.eventDateLabel ?? event.year} · {event.locationLabel ?? event.province}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {mapMounted && <BeforeAfterCompare event={mapped} isArchive={isArchive} />}
            <Button variant="outline" className="w-full" onClick={() => openEvent(mapped)}>Open event details</Button>
          </section>
        </div>
      )}

      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="right" className="w-full gap-0 md:max-w-lg max-md:top-auto max-md:h-[90dvh] max-md:rounded-t-2xl max-md:pb-[env(safe-area-inset-bottom)]"
          onCloseAutoFocus={event => {
            event.preventDefault();
            if (showMapAfterClose.current) {
              showMapAfterClose.current = false;
              mapSelect.current?.focus({preventScroll: true});
              mapSelect.current?.scrollIntoView({block: "start"});
            } else returnFocus.current?.focus({preventScroll: true});
          }}>
          <SheetHeader className="border-b border-border">
            <SheetTitle>{activeEvent ? `${activeEvent.year} event` : "Event details"}</SheetTitle>
            <p className="text-[13px] text-muted-foreground">
              {isArchive ? `Public archive record · ${HISTORICAL_ARCHIVE_SOURCE_LABEL}` : "Sample archive record"}
            </p>
          </SheetHeader>
          {activeEvent && activeMetrics && (
            <div className="fg-scrollbar min-h-0 flex-1 space-y-5 break-words overflow-y-auto p-5 max-md:p-4 lg:space-y-6 lg:p-6">
              <div>
                <h3 className="text-xl font-semibold tracking-tight lg:text-2xl">{activeEvent.name.replace(/^Flood event — /, "")}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {activeEvent.eventDateLabel ?? activeEvent.locationLabel ?? activeEvent.province}
                </p>
                <Button variant="outline" className="mt-3 w-full" onClick={() => {
                  showMapAfterClose.current = true;
                  setMapView(true);
                  setDrawerOpen(false);
                }}>
                  <MapPinned aria-hidden="true" />View on map
                </Button>
                {activeEvent.glideNumber && (
                  <p className="fg-mono mt-1 text-xs text-muted-foreground">GLIDE {activeEvent.glideNumber}</p>
                )}
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">{activeEvent.description}</p>
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-border bg-surface-3 p-3">
                    <p className="text-[13px] text-muted-foreground">
                      Affected people {isArchive ? (activeMetrics.affectedEstimated ? "(estimated)" : "(reported)") : "(sample)"}
                    </p>
                    <p className="mt-1 text-base font-semibold tabular lg:text-xl">
                      {activeMetrics.affectedEstimated
                        ? formatEstimatedCompact(activeMetrics.affectedPeople)
                        : formatNumber(activeMetrics.affectedPeople)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-surface-3 p-3">
                    <p className="text-[13px] text-muted-foreground">
                      Houses damaged {isArchive ? (activeMetrics.housesEstimated ? "(estimated)" : "(reported)") : "(sample)"}
                    </p>
                    <p className="mt-1 text-base font-semibold tabular lg:text-xl">
                      {activeMetrics.housesEstimated
                        ? formatEstimatedCompact(activeMetrics.housesDamaged)
                        : formatNumber(activeMetrics.housesDamaged)}
                    </p>
                  </div>
                </div>
                {isArchive && (activeMetrics.affectedEstimated || activeMetrics.housesEstimated) && (
                  <p className="text-xs leading-snug text-muted-foreground">{ESTIMATE_NOTE}</p>
                )}
              </div>
              <div>
                <p className="text-sm font-semibold">
                  {isArchive ? "Locations referenced" : "Districts referenced"}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeEvent.affectedDistricts.length > 0 ? (
                    activeEvent.affectedDistricts.map((district) => (
                      <Badge key={district} variant="secondary" className="whitespace-normal text-xs">{district}</Badge>
                    ))
                  ) : (
                    <span className="text-[13px] text-muted-foreground">Not listed in source.</span>
                  )}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-surface-3 p-3 text-sm leading-relaxed text-muted-foreground">
                <p className="font-semibold text-foreground">{isArchive ? "Archive note" : "River note"}</p>
                <p className="mt-1">{activeEvent.peakRiverLevelNote}</p>
              </div>
              <div className="space-y-1.5">
                <p className="text-[13px] italic text-muted-foreground">{activeEvent.sourceNote}</p>
              </div>
              <Button asChild className="w-full">
                <a
                  href={activeEvent.sourceUrl ?? HISTORICAL_ARCHIVE_PAGE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View public archive source <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <HistoricalOfflineNotice open={noticeOpen} onOpenChange={setNoticeOpen} />
    </div>
  );
}
