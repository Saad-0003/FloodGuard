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
import { RISK_COLORS, formatCompact, relativeTime } from "@/lib/utils";

const RISK_STACK = [
  { key: "veryLow", label: "Very low", color: RISK_COLORS["Very Low"] },
  { key: "low", label: "Low", color: RISK_COLORS.Low },
  { key: "moderate", label: "Moderate", color: RISK_COLORS.Moderate },
  { key: "high", label: "High", color: RISK_COLORS.High },
  { key: "veryHigh", label: "Very high", color: RISK_COLORS["Very High"] },
] as const;

const axisTick = { fontSize: 10, fill: "hsl(var(--muted-foreground))", fontFamily: "var(--font-geist-sans)" };
const PROVINCE_SHORT: Record<string, string> = {
  Sindh: "Sindh",
  Punjab: "Punjab",
  "Khyber Pakhtunkhwa": "KP",
  Balochistan: "Baloch.",
  ICT: "ICT",
};
const tooltipStyle = {
  borderRadius: 8,
  border: "1px solid hsl(var(--line-strong))",
  background: "hsl(var(--surface-3))",
  color: "hsl(var(--foreground))",
  fontSize: 12,
  fontFamily: "var(--font-geist-sans)",
  boxShadow: "0 16px 40px -16px rgba(0,0,0,0.65)",
  padding: "8px 10px",
};

export default function OverviewPage() {
  const router = useRouter();

  return (
    <div className="fg-page">
      <div className="fg-page-header">
        <div className="min-w-0">
          <h1 className="text-[20px] font-semibold tracking-tight text-foreground">Overview</h1>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Pakistan · 12 focus areas · local demo dataset · tehsil-level prediction demo
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => router.push("/risk-map")}>
            <MapPinned className="h-3.5 w-3.5" /> Open map
          </Button>
          <Button size="sm" variant="outline" onClick={() => router.push("/ai-prediction")}>
            <Play className="h-3.5 w-3.5" /> Analyze location
          </Button>
          <Button size="sm" onClick={() => router.push("/reports")}>
            <FileBarChart className="h-3.5 w-3.5" /> Generate report
          </Button>
        </div>
      </div>

      {/* One instrument strip, not four separate cards. */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border shadow-panel lg:grid-cols-4">
        <div className="bg-card">
          <StatCard title="Monitored locations" value={String(DEMO_KPIS.monitoredLocations)} subtitle="Demo focus areas" icon={MapPinned} />
        </div>
        <div className="bg-card">
          <StatCard title="High-risk areas" value={String(DEMO_KPIS.highRiskAreas)} subtitle="High / very high labels" icon={Waves} tone="risk" />
        </div>
        <div className="bg-card">
          <StatCard title="Exposed buildings" value={formatCompact(DEMO_KPIS.exposedBuildings)} subtitle="Illustrative estimate" icon={Building2} />
        </div>
        <div className="bg-card">
          <StatCard title="Exposed population" value={formatCompact(DEMO_KPIS.exposedPopulation)} subtitle="Illustrative estimate" icon={Users} />
        </div>
      </div>

      <div className="mt-4 grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card className="flex min-w-0 flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 py-3">
            <div className="min-w-0">
              <p className="text-[13px] font-semibold tracking-tight text-foreground">Pakistan risk overview</p>
              <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                12 focus areas · schematic overlays · OSM tiles
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => router.push("/risk-map")}>
              Full workspace <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="fg-map-frame min-h-0">
            <Suspense fallback={<LoadingSkeleton variant="map" className="h-[clamp(520px,calc(100dvh-320px),820px)] w-full rounded-none border-0" />}>
              <PakistanMap
                variant="preview"
                heightClassName="h-[clamp(520px,calc(100dvh-320px),820px)]"
                className="rounded-none border-0"
              />
            </Suspense>
          </div>
        </Card>

        <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-1 xl:grid-rows-3">
          <ChartCard title="Susceptibility distribution" description="Demo counts by band">
            <div className="h-full min-h-[120px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={DEMO_SUSCEPTIBILITY_DISTRIBUTION} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="2 4" vertical={false} stroke="hsl(var(--border))" strokeOpacity={0.6} />
                  <XAxis dataKey="band" tick={{ ...axisTick, fontSize: 9 }} axisLine={false} tickLine={false} interval={0} tickMargin={6} />
                  <YAxis tick={axisTick} axisLine={false} tickLine={false} width={28} />
                  <ReTooltip cursor={{ fill: "hsl(var(--surface-3) / 0.55)" }} contentStyle={tooltipStyle} />
                  <Bar dataKey="count" radius={[3, 3, 0, 0]} maxBarSize={20} isAnimationActive={false}>
                    {DEMO_SUSCEPTIBILITY_DISTRIBUTION.map((entry) => (
                      <Cell key={entry.band} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <ChartCard title="Province risk profile" description="Sample records · stacked bands" bodyClassName="flex min-h-0 flex-1 flex-col">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 pb-1 text-[10px] text-muted-foreground">
              {RISK_STACK.map((item) => (
                <span key={item.key} className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-sm" style={{ backgroundColor: item.color }} aria-hidden />
                  {item.label}
                </span>
              ))}
            </div>
            <div className="min-h-[100px] flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={DEMO_PROVINCE_SUMMARY} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="2 4" vertical={false} stroke="hsl(var(--border))" strokeOpacity={0.6} />
                  <XAxis
                    dataKey="province"
                    tick={{ ...axisTick, fontSize: 9 }}
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                    tickMargin={6}
                    tickFormatter={(value: string) => PROVINCE_SHORT[value] ?? value}
                  />
                  <YAxis tick={axisTick} axisLine={false} tickLine={false} width={28} />
                  <ReTooltip cursor={{ fill: "hsl(var(--surface-3) / 0.55)" }} contentStyle={tooltipStyle} />
                  {RISK_STACK.map((item) => (
                    <Bar key={item.key} dataKey={item.key} name={item.label} stackId="a" fill={item.color} isAnimationActive={false} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <ChartCard title="Seasonal signal" description="Illustrative monthly demo score" className="md:col-span-2 xl:col-span-1">
            <div className="h-full min-h-[120px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={DEMO_MONTHLY_TREND} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="2 4" vertical={false} stroke="hsl(var(--border))" strokeOpacity={0.6} />
                  <XAxis dataKey="month" tick={axisTick} axisLine={false} tickLine={false} tickMargin={6} />
                  <YAxis tick={axisTick} axisLine={false} tickLine={false} width={28} />
                  <ReTooltip contentStyle={tooltipStyle} cursor={{ stroke: "hsl(var(--line-strong))", strokeWidth: 1 }} />
                  <Area
                    type="monotone"
                    dataKey="demoScore"
                    name="Demo score"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    fill="hsl(var(--primary) / 0.12)"
                    activeDot={{ r: 3, strokeWidth: 0 }}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-4">
        <Card className="lg:col-span-1">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <p className="text-[13px] font-semibold tracking-tight">Historical activity</p>
            <span className="text-[10px] text-muted-foreground">Sample</span>
          </div>
          <div className="p-5">
            <div className="relative space-y-4 pl-4">
              <div className="absolute bottom-2 left-[3px] top-2 w-px bg-border" />
              {DEMO_TIMELINE.map((event) => (
                <button
                  key={event.year}
                  type="button"
                  onClick={() => router.push(`/historical-floods?year=${event.year}`)}
                  className="group relative block w-full text-left"
                >
                  <span className="absolute -left-[14px] top-1.5 h-1.5 w-1.5 rounded-full bg-primary/70 transition-colors group-hover:bg-primary" />
                  <p className="text-[12px] font-medium tabular text-foreground transition-colors group-hover:text-primary">{event.year}</p>
                  <p className="text-[11px] text-muted-foreground">{event.title}</p>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => router.push("/historical-floods")}
              className="mt-4 text-[11px] font-medium text-primary hover:underline"
            >
              Open archive →
            </button>
          </div>
        </Card>

        <Card className="overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <p className="text-[13px] font-semibold tracking-tight">Recent location assessments</p>
            <button type="button" onClick={() => router.push("/ai-prediction")} className="text-[11px] font-medium text-primary hover:underline">
              New assessment
            </button>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Location</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Band</TableHead>
                <TableHead className="text-right">When</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {DEMO_OBSERVATIONS.map((obs) => (
                <TableRow
                  key={obs.id}
                  className="cursor-pointer"
                  onClick={() => router.push(`/risk-map?loc=${obs.id}&lat=&lng=&name=${encodeURIComponent(obs.locationName)}`)}
                >
                  <TableCell>
                    <p className="text-[12px] font-medium text-foreground">{obs.locationName}</p>
                    <p className="text-[11px] text-muted-foreground">{obs.province}</p>
                  </TableCell>
                  <TableCell className="tabular text-[12px] text-foreground">{obs.score}/100</TableCell>
                  <TableCell><RiskBadge risk={obs.demoRisk} /></TableCell>
                  <TableCell className="text-right text-[11px] text-muted-foreground">{relativeTime(obs.date)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        <Card className="lg:col-span-1">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <p className="text-[13px] font-semibold tracking-tight">Activity feed</p>
            <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden />
          </div>
          <div className="divide-y divide-border">
            {DEMO_NOTIFICATIONS.slice(0, 3).map((n) => (
              <div key={n.id} className="px-5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[12px] font-medium text-foreground">{n.title}</p>
                  <span className="shrink-0 text-[10px] text-muted-foreground/70">{relativeTime(n.time)}</span>
                </div>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">{n.description}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-border px-5 py-2.5 text-[10px] text-muted-foreground">Demo events</div>
        </Card>
      </div>
    </div>
  );
}
