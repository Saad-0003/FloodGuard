"use client";

import { Suspense } from "react";
import { useRouter } from "next/navigation";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer,
  Tooltip as ReTooltip, XAxis, YAxis,
} from "recharts";
import { ArrowUpRight, Building2, FileBarChart, MapPinned, Play, Users, Waves } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChartCard } from "@/components/common/chart-card";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { RiskBadge } from "@/components/common/risk-badge";
import { StatCard } from "@/components/common/stat-card";
import { PakistanMap } from "@/components/map/pakistan-map";
import {
  DEMO_KPIS, DEMO_MONTHLY_TREND, DEMO_NOTIFICATIONS, DEMO_OBSERVATIONS,
  DEMO_PROVINCE_SUMMARY, DEMO_SUSCEPTIBILITY_DISTRIBUTION, DEMO_TIMELINE,
} from "@/data/analytics";
import { formatCompact, relativeTime } from "@/lib/utils";

const RISK_STACK = [
  { key: "veryLow", label: "VL", color: "#39B879" },
  { key: "low", label: "L", color: "#8FBF4B" },
  { key: "moderate", label: "M", color: "#E5A23B" },
  { key: "high", label: "H", color: "#EA762F" },
  { key: "veryHigh", label: "VH", color: "#E34D4D" },
] as const;

const axisTick = { fontSize: 9, fill: "hsl(var(--muted-foreground))", fontFamily: "var(--font-mono)" };
const tooltipStyle = { borderRadius: 2, border: "1px solid hsl(var(--border))", background: "hsl(var(--popover))", color: "hsl(var(--popover-foreground))", fontSize: 10, fontFamily: "var(--font-mono)" };

export default function OverviewPage() {
  const router = useRouter();

  return (
    <div className="fg-page">
      <div className="fg-page-header">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <h1 className="text-[15px] font-semibold tracking-tight text-foreground">SITUATION OVERVIEW</h1>
            <span className="font-mono text-[9px] uppercase tracking-tech text-signal-amber">Demo dataset</span>
          </div>
          <p className="mt-1 font-mono text-[10px] text-muted-foreground">
            REGION: PAKISTAN · FOCUS AREAS: 12 · SOURCE: LOCAL DEMO · STATUS: OFFLINE
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button size="sm" variant="outline" className="h-7 border-border bg-transparent font-mono text-[9px] uppercase tracking-tech" onClick={() => router.push("/risk-map")}>
            <MapPinned className="h-3 w-3" /> Open map
          </Button>
          <Button size="sm" variant="outline" className="h-7 border-border bg-transparent font-mono text-[9px] uppercase tracking-tech" onClick={() => router.push("/ai-prediction")}>
            <Play className="h-3 w-3" /> Analyze location
          </Button>
          <Button size="sm" className="h-7 bg-signal-green font-mono text-[9px] uppercase tracking-tech text-ops-900 hover:bg-brand-300" onClick={() => router.push("/reports")}>
            <FileBarChart className="h-3 w-3" /> Generate report
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-px border border-border bg-border lg:grid-cols-4">
        <div className="bg-card"><StatCard title="Monitored locations" value={String(DEMO_KPIS.monitoredLocations)} subtitle="Demo focus areas" icon={MapPinned} tone="brand" trend="STATIC" /></div>
        <div className="bg-card"><StatCard title="High-risk areas" value={String(DEMO_KPIS.highRiskAreas)} subtitle="High / very high labels" icon={Waves} tone="rose" /></div>
        <div className="bg-card"><StatCard title="Exposed buildings" value={formatCompact(DEMO_KPIS.exposedBuildings)} subtitle="Invented estimate" icon={Building2} tone="amber" /></div>
        <div className="bg-card"><StatCard title="Exposed population" value={formatCompact(DEMO_KPIS.exposedPopulation)} subtitle="Invented estimate" icon={Users} tone="sky" /></div>
      </div>

      <div className="mt-3 grid min-w-0 gap-3 xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_390px]">
        <Card className="relative min-w-0 overflow-hidden">
          <div className="fg-panel-head">
            <div className="min-w-0">
              <p className="fg-label">Pakistan — demo risk overview</p>
              <p className="mt-1 font-mono text-[9px] text-muted-foreground">12 FOCUS AREAS · SCHEMATIC OVERLAYS · OSM TILES</p>
            </div>
            <Button variant="ghost" size="sm" className="h-6 font-mono text-[9px] uppercase text-signal-green hover:bg-ops-700" onClick={() => router.push("/risk-map")}>
              Full workspace <ArrowUpRight className="h-3 w-3" />
            </Button>
          </div>
          <Suspense fallback={<LoadingSkeleton variant="map" className="h-[520px] w-full rounded-none border-0" />}>
            <PakistanMap variant="preview" heightClassName="h-[520px]" className="rounded-none border-0" />
          </Suspense>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border px-3 py-2">
            <span className="fg-label">Bands</span>
            {DEMO_SUSCEPTIBILITY_DISTRIBUTION.map((entry) => (
              <span key={entry.band} className="flex items-center gap-1.5 font-mono text-[9px] uppercase text-muted-foreground">
                <span className="h-1.5 w-1.5" style={{ backgroundColor: entry.color }} /> {entry.band}
              </span>
            ))}
          </div>
        </Card>

        <div className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-1">
          <ChartCard title="Susceptibility distribution" description="Demo counts by band">
            <div className="h-[176px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={DEMO_SUSCEPTIBILITY_DISTRIBUTION} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="2 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="band" tick={axisTick} axisLine={false} tickLine={false} interval={0} />
                  <YAxis tick={axisTick} axisLine={false} tickLine={false} />
                  <ReTooltip cursor={{ fill: "hsl(var(--muted) / 0.5)" }} contentStyle={tooltipStyle} />
                  <Bar dataKey="count" radius={0} barSize={18}>
                    {DEMO_SUSCEPTIBILITY_DISTRIBUTION.map((entry) => <Cell key={entry.band} fill={entry.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <ChartCard title="Province risk profile" description="Sample records · stacked bands">
            <div className="h-[176px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={DEMO_PROVINCE_SUMMARY} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="2 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="province" tick={{ ...axisTick, fontSize: 8 }} axisLine={false} tickLine={false} interval={0} />
                  <YAxis tick={axisTick} axisLine={false} tickLine={false} />
                  <ReTooltip contentStyle={tooltipStyle} />
                  {RISK_STACK.map((item) => <Bar key={item.key} dataKey={item.key} name={item.label} stackId="a" fill={item.color} />)}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <ChartCard title="Seasonal signal" description="Illustrative monthly demo score" className="md:col-span-2 xl:col-span-1">
            <div className="h-[176px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={DEMO_MONTHLY_TREND} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="2 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={axisTick} axisLine={false} tickLine={false} />
                  <YAxis tick={axisTick} axisLine={false} tickLine={false} />
                  <ReTooltip contentStyle={tooltipStyle} />
                  <Area type="monotone" dataKey="demoScore" name="Demo score" stroke="#39B879" strokeWidth={1.5} fill="rgba(57,184,121,0.12)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-4">
        <Card className="lg:col-span-1">
          <div className="fg-panel-head"><p className="fg-label">Historical activity</p><span className="font-mono text-[9px] text-slate-500">SAMPLE</span></div>
          <div className="p-3">
            <div className="relative space-y-4 pl-4">
              <div className="absolute bottom-3 left-[3px] top-3 w-px bg-border" />
              {DEMO_TIMELINE.map((event) => (
                <button key={event.year} type="button" onClick={() => router.push(`/historical-floods?year=${event.year}`)} className="group relative block w-full text-left">
                  <span className={`absolute -left-[14px] top-1 h-1.5 w-1.5 ${event.tone === "red" ? "bg-signal-red" : event.tone === "violet" ? "bg-violet-400" : event.tone === "blue" ? "bg-signal-blue" : "bg-cyan-400"}`} />
                  <p className="font-mono text-[11px] font-medium text-foreground group-hover:text-signal-green">{event.year}</p>
                  <p className="text-[10px] text-muted-foreground">{event.title}</p>
                </button>
              ))}
            </div>
            <button type="button" onClick={() => router.push("/historical-floods")} className="mt-4 font-mono text-[9px] uppercase tracking-tech text-signal-green hover:underline">Open archive →</button>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <div className="fg-panel-head"><p className="fg-label">Recent location assessments</p><button type="button" onClick={() => router.push("/ai-prediction")} className="font-mono text-[9px] uppercase tracking-tech text-signal-green hover:underline">New assessment</button></div>
          <div className="px-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="h-8 font-mono text-[9px] uppercase tracking-tech">Location</TableHead>
                  <TableHead className="h-8 font-mono text-[9px] uppercase tracking-tech">Score</TableHead>
                  <TableHead className="h-8 font-mono text-[9px] uppercase tracking-tech">Band</TableHead>
                  <TableHead className="h-8 text-right font-mono text-[9px] uppercase tracking-tech">When</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {DEMO_OBSERVATIONS.map((obs) => (
                  <TableRow key={obs.id} className="cursor-pointer" onClick={() => router.push(`/risk-map?loc=${obs.id}&lat=&lng=&name=${encodeURIComponent(obs.locationName)}`)}>
                    <TableCell className="py-2">
                      <p className="text-[11px] font-medium">{obs.locationName}</p>
                      <p className="font-mono text-[9px] text-muted-foreground">{obs.province}</p>
                    </TableCell>
                    <TableCell className="py-2 font-mono text-[11px]" data-telemetry>{obs.score}/100</TableCell>
                    <TableCell className="py-2"><RiskBadge risk={obs.demoRisk} /></TableCell>
                    <TableCell className="py-2 text-right font-mono text-[9px] text-muted-foreground">{relativeTime(obs.date)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>

        <Card className="lg:col-span-1">
          <div className="fg-panel-head"><p className="fg-label">Activity feed</p><span className="h-1 w-1 bg-signal-green" /></div>
          <div className="divide-y divide-border">
            {DEMO_NOTIFICATIONS.slice(0, 3).map((n) => (
              <div key={n.id} className="px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[10px] font-medium text-foreground">{n.title}</p>
                  <span className="shrink-0 font-mono text-[8px] text-muted-foreground">{relativeTime(n.time)}</span>
                </div>
                <p className="mt-0.5 line-clamp-2 text-[9px] leading-relaxed text-muted-foreground">{n.description}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-border px-3 py-2 font-mono text-[9px] text-muted-foreground">FEED: DEMO EVENTS</div>
        </Card>
      </div>
    </div>
  );
}
