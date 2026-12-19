"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import {
  CalendarDays,
  ChevronRight,
  ExternalLink,
  Loader2,
  MapPinned,
  RotateCcw,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { EmptyState } from "@/components/common/empty-state";
import { StatCard } from "@/components/common/stat-card";
import { HistoricalEventCard } from "@/components/historical/historical-event-card";
import { HistoricalOfflineNotice } from "@/components/historical/historical-offline-notice";
import { HISTORICAL_EVENTS } from "@/data/historicalEvents";
import {
  HISTORICAL_ARCHIVE_SOURCE_LABEL,
  fetchHistoricalArchive,
  readArchiveCache,
  writeArchiveCache,
} from "@/lib/historical-archive";
import { formatCompact, formatNumber } from "@/lib/utils";
import type { HistoricalDataSource, HistoricalEvent } from "@/lib/types";

const BeforeAfterCompare = dynamic(
  () => import("@/components/historical/before-after-compare").then((mod) => mod.BeforeAfterCompare),
  {
    ssr: false,
    loading: () => (
      <div className="space-y-3">
        <div className="h-[340px] w-full animate-pulse rounded-xl border border-border bg-surface-3 sm:h-[430px]" />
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
    people: events.reduce((sum, e) => sum + e.estimatedAffectedPeople, 0),
    houses: events.reduce((sum, e) => sum + e.estimatedHousesDamaged, 0),
    districts: new Set(events.flatMap((e) => e.affectedDistricts)).size,
  }), [events]);

  const affectedReported = events.some((event) => event.affectedPeopleReported ?? event.estimatedAffectedPeople > 0);
  const housesReported = events.some((event) => event.housesDamagedReported ?? event.estimatedHousesDamaged > 0);
  const activeAffectedReported = activeEvent
    ? activeEvent.affectedPeopleReported ?? activeEvent.estimatedAffectedPeople > 0
    : false;
  const activeHousesReported = activeEvent
    ? activeEvent.housesDamagedReported ?? activeEvent.estimatedHousesDamaged > 0
    : false;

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

  function openEvent(event: HistoricalEvent) {
    setActiveEvent(event);
    setCompareEvent(event);
    setDrawerOpen(true);
  }

  function resetFilters() {
    setYear(ALL);
    setProvince(ALL_PROVINCES);
  }

  const subtitle = loading
    ? dataSource === "archive" && lastSynced
      ? "Refreshing public archive…"
      : "Connecting to the public flood archive…"
    : isArchive
      ? `Public archive · ${HISTORICAL_ARCHIVE_SOURCE_LABEL} · ${records.length} flood records${lastSynced ? ` · synced ${formatSyncTime(lastSynced)}` : ""}`
      : "Sample archive · verification: none · map: Esri satellite vs OpenStreetMap";

  return (
    <div className="fg-page">
      <div className="fg-page-header">
        <div className="min-w-0">
          <h1 className="text-[20px] font-semibold tracking-tight text-foreground">Historical floods</h1>
          <p className="mt-1 text-[12px] text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {loading ? (
            <Badge variant="secondary" className="gap-1">
              <Loader2 className="h-3 w-3 animate-spin" />
              {dataSource === "archive" ? "Refreshing archive" : "Loading archive"}
            </Badge>
          ) : isArchive ? (
            <Badge variant="brand" className="gap-1">
              <ShieldCheck className="h-3 w-3" />
              Archive source
            </Badge>
          ) : (
            <Badge variant="secondary" className="gap-1">Sample data</Badge>
          )}
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger className="h-8 w-28 text-[12px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All years</SelectItem>
              {years.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={province} onValueChange={setProvince}>
            <SelectTrigger className="h-8 w-44 text-[12px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_PROVINCES}>{ALL_PROVINCES}</SelectItem>
              {provinces.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={resetFilters}><RotateCcw className="h-3.5 w-3.5" /> Reset</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border shadow-panel lg:grid-cols-4">
        <div className="bg-card">
          <StatCard
            title={isArchive ? "Archive events" : "Sample events"}
            value={String(totals.events)}
            subtitle="Matching current filters"
            icon={CalendarDays}
          />
        </div>
        <div className="bg-card">
          <StatCard
            title="Affected people"
            value={isArchive && !affectedReported ? "—" : formatCompact(totals.people)}
            subtitle={
              isArchive
                ? affectedReported ? "Reported where available" : "Not reported by source"
                : "Illustrative sample figures"
            }
            icon={Users}
          />
        </div>
        <div className="bg-card">
          <StatCard
            title="Houses damaged"
            value={isArchive && !housesReported ? "—" : formatCompact(totals.houses)}
            subtitle={
              isArchive
                ? housesReported ? "Reported where available" : "Not reported by source"
                : "Illustrative sample figures"
            }
            icon={MapPinned}
          />
        </div>
        <div className="bg-card">
          <StatCard
            title={isArchive ? "Locations referenced" : "Districts referenced"}
            value={String(totals.districts)}
            subtitle={isArchive ? "Across matching archive records" : "Across matching events"}
            icon={MapPinned}
          />
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="fg-section-title">Event archive</h2>
            <span className="text-[11px] text-muted-foreground">{events.length} shown</span>
          </div>
          {events.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {events.map((event) => (
                <HistoricalEventCard
                  key={event.id}
                  event={event}
                  isArchive={isArchive}
                  onOpen={() => openEvent(event)}
                />
              ))}
            </div>
          ) : (
            <Card><EmptyState icon={CalendarDays} title="No events match these filters" description="Try another year or region." action={<Button variant="outline" onClick={resetFilters}>Reset filters</Button>} /></Card>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Event timeline</CardTitle>
            <CardDescription>
              {isArchive ? "Archive records in chronological order." : "Sample records in chronological order."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="fg-scrollbar max-h-[620px] overflow-y-auto pr-1.5">
              <div className="relative space-y-5 pl-5">
                <div className="absolute bottom-3 left-[7px] top-3 w-px bg-border" />
                {records.map((event) => (
                  <button key={event.id} type="button" onClick={() => openEvent(event)} className="group relative block w-full text-left">
                    <span className="absolute -left-[18px] top-1 h-3 w-3 rounded-full border-2 border-card bg-primary" />
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13px] font-semibold text-foreground transition-colors group-hover:text-primary">{event.year}</p>
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                    </div>
                    <p className="text-[12px] text-foreground">{event.name}</p>
                    <p className="text-[11px] text-muted-foreground">{event.province}</p>
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <div>
            <CardTitle>Map comparison view</CardTitle>
            <CardDescription className="mt-1">
              {isArchive
                ? "Esri World Imagery satellite against OpenStreetMap for the selected archive event. Slide to compare or switch basemaps."
                : "Esri World Imagery satellite against OpenStreetMap for the selected sample event. Slide to compare or switch basemaps."}
            </CardDescription>
          </div>
          <Select
            value={compareEvent.id}
            onValueChange={(id) => {
              const event = records.find((item) => item.id === id);
              if (event) setCompareEvent(event);
            }}
          >
            <SelectTrigger className="w-64"><SelectValue /></SelectTrigger>
            <SelectContent>
              {records.map((event) => (
                <SelectItem key={event.id} value={event.id}>
                  {event.year} · {event.locationLabel ?? event.province}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          <BeforeAfterCompare event={compareEvent} isArchive={isArchive} />
        </CardContent>
      </Card>

      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="right" className="w-full sm:max-w-lg">
          <SheetHeader className="border-b border-border">
            <SheetTitle>{activeEvent ? `${activeEvent.year} event` : "Event details"}</SheetTitle>
            <p className="text-[11px] text-muted-foreground">
              {isArchive ? `Public archive record · ${HISTORICAL_ARCHIVE_SOURCE_LABEL}` : "Sample archive record"}
            </p>
          </SheetHeader>
          {activeEvent && (
            <div className="fg-scrollbar flex-1 space-y-5 overflow-y-auto p-5">
              <div>
                <Badge variant={isArchive ? "brand" : "secondary"} className="gap-1">
                  {isArchive && <ShieldCheck className="h-3 w-3" />}
                  {isArchive ? "Archive record" : "Sample record"}
                </Badge>
                <h3 className="mt-3 text-xl font-semibold tracking-tight">{activeEvent.name}</h3>
                <p className="mt-1 text-[12px] text-muted-foreground">
                  {activeEvent.locationLabel ?? activeEvent.province} · {activeEvent.year}
                  {activeEvent.eventDateLabel ? ` · ${activeEvent.eventDateLabel}` : ""}
                </p>
                {activeEvent.glideNumber && (
                  <p className="fg-mono mt-1 text-[10px] text-muted-foreground">GLIDE {activeEvent.glideNumber}</p>
                )}
              </div>
              <p className="text-[12px] leading-relaxed text-muted-foreground">{activeEvent.description}</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-border bg-surface-3 p-3">
                  <p className="text-[11px] text-muted-foreground">
                    Affected people {isArchive ? (activeAffectedReported ? "(reported)" : "(not reported)") : "(sample)"}
                  </p>
                  <p className="mt-1 text-base font-semibold tabular">
                    {isArchive && !activeAffectedReported ? "—" : formatNumber(activeEvent.estimatedAffectedPeople)}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-surface-3 p-3">
                  <p className="text-[11px] text-muted-foreground">
                    Houses damaged {isArchive ? (activeHousesReported ? "(reported)" : "(not reported)") : "(sample)"}
                  </p>
                  <p className="mt-1 text-base font-semibold tabular">
                    {isArchive && !activeHousesReported ? "—" : formatNumber(activeEvent.estimatedHousesDamaged)}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-[12px] font-semibold">
                  {isArchive ? "Locations referenced" : "Districts referenced"}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeEvent.affectedDistricts.length > 0 ? (
                    activeEvent.affectedDistricts.map((district) => (
                      <Badge key={district} variant="secondary" className="text-[10px]">{district}</Badge>
                    ))
                  ) : (
                    <span className="text-[11px] text-muted-foreground">Not listed in source.</span>
                  )}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-surface-3 p-3 text-[12px] leading-relaxed text-muted-foreground">
                <p className="font-semibold text-foreground">{isArchive ? "Archive note" : "River note"}</p>
                <p className="mt-1">{activeEvent.peakRiverLevelNote}</p>
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] italic text-muted-foreground">{activeEvent.sourceNote}</p>
                {activeEvent.sourceUrl && (
                  <a
                    href={activeEvent.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                  >
                    View public archive source <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
              <Button variant="outline" className="w-full" onClick={() => { setCompareEvent(activeEvent); setDrawerOpen(false); }}>
                Show in comparison view
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <HistoricalOfflineNotice open={noticeOpen} onOpenChange={setNoticeOpen} />
    </div>
  );
}
