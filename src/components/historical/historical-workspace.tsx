"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarDays, ChevronRight, MapPinned, RotateCcw, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { DemoDataBanner } from "@/components/common/demo-data-banner";
import { EmptyState } from "@/components/common/empty-state";
import { StatCard } from "@/components/common/stat-card";
import { BeforeAfterCompare } from "@/components/historical/before-after-compare";
import { HistoricalEventCard } from "@/components/historical/historical-event-card";
import { EVENT_YEARS, HISTORICAL_EVENTS } from "@/data/historicalEvents";
import { formatCompact, formatNumber } from "@/lib/utils";
import type { HistoricalEvent } from "@/lib/types";

const ALL = "All";
const ALL_PROVINCES = "All regions";

export function HistoricalWorkspace() {
  const searchParams = useSearchParams();
  const [year, setYear] = useState(ALL);
  const [province, setProvince] = useState(ALL_PROVINCES);
  const [activeEvent, setActiveEvent] = useState<HistoricalEvent | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [compareEvent, setCompareEvent] = useState<HistoricalEvent>(HISTORICAL_EVENTS[3]);

  useEffect(() => {
    const yearParam = searchParams.get("year");
    if (yearParam && EVENT_YEARS.includes(Number(yearParam))) {
      setYear(yearParam);
      const event = HISTORICAL_EVENTS.find((e) => e.year === Number(yearParam));
      if (event) { setActiveEvent(event); setDrawerOpen(true); }
    }
  }, [searchParams]);

  const provinces = useMemo(
    () => Array.from(new Set(HISTORICAL_EVENTS.map((e) => e.province))),
    [],
  );

  const events = useMemo(
    () => HISTORICAL_EVENTS.filter((event) => {
      if (year !== ALL && String(event.year) !== year) return false;
      if (province !== ALL_PROVINCES && event.province !== province && !event.affectedDistricts.some((d) => province.includes(d))) return false;
      return true;
    }),
    [year, province],
  );

  const totals = useMemo(() => ({
    events: events.length,
    people: events.reduce((sum, e) => sum + e.estimatedAffectedPeople, 0),
    houses: events.reduce((sum, e) => sum + e.estimatedHousesDamaged, 0),
    districts: new Set(events.flatMap((e) => e.affectedDistricts)).size,
  }), [events]);

  function openEvent(event: HistoricalEvent) {
    setActiveEvent(event);
    setCompareEvent(event);
    setDrawerOpen(true);
  }

  function resetFilters() {
    setYear(ALL);
    setProvince(ALL_PROVINCES);
  }

  return (
    <div className="fg-page">
      <div className="fg-page-header">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">Historical Floods</h1>
            <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">SAMPLE ARCHIVE</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">Explore sample event records, timelines and schematic before/after views.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All years</SelectItem>
              {EVENT_YEARS.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={province} onValueChange={setProvince}>
            <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_PROVINCES}>{ALL_PROVINCES}</SelectItem>
              {provinces.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={resetFilters}><RotateCcw className="h-4 w-4" /> Reset</Button>
        </div>
      </div>

      <DemoDataBanner className="mb-6" message="Event figures and map views are sample content for interface demonstration. Verify against official post-disaster assessments before any use." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Sample events" value={String(totals.events)} subtitle="Matching current filters" icon={CalendarDays} tone="brand" />
        <StatCard title="Affected people" value={formatCompact(totals.people)} subtitle="Illustrative sample figures" icon={Users} tone="rose" />
        <StatCard title="Houses damaged" value={formatCompact(totals.houses)} subtitle="Illustrative sample figures" icon={MapPinned} tone="amber" />
        <StatCard title="Districts referenced" value={String(totals.districts)} subtitle="Across matching events" icon={MapPinned} tone="sky" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Event cards</h2>
            <span className="text-[11px] text-muted-foreground">{events.length} shown</span>
          </div>
          {events.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {events.map((event) => (
                <HistoricalEventCard key={event.id} event={event} onOpen={() => openEvent(event)} />
              ))}
            </div>
          ) : (
            <Card><EmptyState icon={CalendarDays} title="No events match these filters" description="Try another year or region." action={<Button variant="outline" onClick={resetFilters}>Reset filters</Button>} /></Card>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Event timeline</CardTitle>
            <CardDescription className="text-xs">Sample records in chronological order.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative space-y-5 pl-5">
              <div className="absolute bottom-3 left-[7px] top-3 w-px bg-border" />
              {HISTORICAL_EVENTS.map((event) => (
                <button key={event.id} type="button" onClick={() => openEvent(event)} className="group relative block w-full text-left">
                  <span className="absolute -left-[18px] top-1 h-3 w-3 rounded-full border-2 border-background" style={{ backgroundColor: event.color }} />
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold group-hover:text-brand-700 dark:group-hover:text-brand-300">{event.year}</p>
                    <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </div>
                  <p className="text-xs text-foreground">{event.name}</p>
                  <p className="text-[11px] text-muted-foreground">{event.province}</p>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <div>
            <CardTitle className="text-sm">Map comparison view</CardTitle>
            <CardDescription className="mt-1 text-xs">Schematic sample views — the highlighted area is an illustrative overlay, not observed extent.</CardDescription>
          </div>
          <Select value={compareEvent.id} onValueChange={(id) => {
            const event = HISTORICAL_EVENTS.find((e) => e.id === id);
            if (event) setCompareEvent(event);
          }}>
            <SelectTrigger className="w-60"><SelectValue /></SelectTrigger>
            <SelectContent>
              {HISTORICAL_EVENTS.map((event) => <SelectItem key={event.id} value={event.id}>{event.year} · {event.province}</SelectItem>)}
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          <BeforeAfterCompare event={compareEvent} />
        </CardContent>
      </Card>

      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="right" className="w-full sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>{activeEvent ? `${activeEvent.year} event` : "Event details"}</SheetTitle>
            <p className="text-xs text-muted-foreground">Sample archive record</p>
          </SheetHeader>
          {activeEvent && (
            <div className="fg-scrollbar flex-1 space-y-5 overflow-y-auto p-6">
              <DemoDataBanner compact />
              <div>
                <Badge style={{ backgroundColor: `${activeEvent.color}20`, color: activeEvent.color, borderColor: `${activeEvent.color}55` }} variant="outline">SAMPLE RECORD</Badge>
                <h3 className="mt-3 text-xl font-semibold">{activeEvent.name}</h3>
                <p className="mt-1 text-xs text-muted-foreground">{activeEvent.province} · {activeEvent.year}</p>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">{activeEvent.description}</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-border p-3">
                  <p className="text-[11px] text-muted-foreground">Affected people (sample)</p>
                  <p className="mt-1 text-base font-semibold">{formatNumber(activeEvent.estimatedAffectedPeople)}</p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-[11px] text-muted-foreground">Houses damaged (sample)</p>
                  <p className="mt-1 text-base font-semibold">{formatNumber(activeEvent.estimatedHousesDamaged)}</p>
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold">Districts referenced</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeEvent.affectedDistricts.map((d) => <Badge key={d} variant="secondary" className="text-[10px]">{d}</Badge>)}
                </div>
              </div>
              <div className="rounded-lg bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">
                <p className="font-semibold text-foreground">River note</p>
                <p className="mt-1">{activeEvent.peakRiverLevelNote}</p>
              </div>
              <p className="text-[11px] italic text-muted-foreground">{activeEvent.sourceNote}</p>
              <Button variant="outline" className="w-full" onClick={() => { setCompareEvent(activeEvent); setDrawerOpen(false); }}>
                Show in comparison view
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
