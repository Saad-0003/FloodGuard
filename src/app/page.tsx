"use client";

import { Suspense } from "react";
import { useRouter } from "next/navigation";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer,
  Tooltip as ReTooltip, XAxis, YAxis,
} from "recharts";
import {
  ArrowRight, Building2, CalendarDays, FileBarChart, MapPinned, Play, Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChartCard } from "@/components/common/chart-card";
import { DemoDataBanner } from "@/components/common/demo-data-banner";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { RiskBadge } from "@/components/common/risk-badge";
import { StatCard } from "@/components/common/stat-card";
import { PakistanMap } from "@/components/map/pakistan-map";
import {
  DEMO_KPIS, DEMO_MONTHLY_TREND, DEMO_OBSERVATIONS, DEMO_PROVINCE_SUMMARY,
  DEMO_SUSCEPTIBILITY_DISTRIBUTION, DEMO_TIMELINE,
} from "@/data/analytics";
import { formatCompact, formatNumber, relativeTime } from "@/lib/utils";

const RISK_STACK = [
  { key: "veryLow", label: "Very Low", color: "#16a34a" },
  { key: "low", label: "Low", color: "#84cc16" },
  { key: "moderate", label: "Moderate", color: "#eab308" },
  { key: "high", label: "High", color: "#f97316" },
  { key: "veryHigh", label: "Very High", color: "#dc2626" },
] as const;

export default function OverviewPage() {
  const router = useRouter();

  return (
    <div className="fg-page">
      <div className="fg-page-header">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
            <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">DEMO DASHBOARD</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Illustrative flood intelligence snapshot for Pakistan — review demo patterns and open the interactive workspace.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="brand" onClick={() => router.push("/risk-map")}><MapPinned className="h-4 w-4" /> Open Risk Map</Button>
          <Button variant="outline" onClick={() => router.push("/ai-prediction")}><Play className="h-4 w-4" /> Analyze Location</Button>
          <Button variant="outline" onClick={() => router.push("/reports")}><FileBarChart className="h-4 w-4" /> Generate Report</Button>
        </div>
      </div>

      <DemoDataBanner className="mb-6" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Monitored locations" value={String(DEMO_KPIS.monitoredLocations)} subtitle="Demo focus areas in the dataset" icon={MapPinned} tone="brand" trend="Static demo dataset" />
        <StatCard title="High-risk focus areas" value={String(DEMO_KPIS.highRiskAreas)} subtitle="Illustrative High / Very High labels" icon={CalendarDays} tone="rose" />
        <StatCard title="Exposed buildings" value={formatCompact(DEMO_KPIS.exposedBuildings)} subtitle="Invented exposure estimate" icon={Building2} tone="amber" />
        <StatCard title="Exposed population" value={formatCompact(DEMO_KPIS.exposedPopulation)} subtitle="Invented exposure estimate" icon={Users} tone="sky" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <ChartCard
          title="Flood susceptibility distribution"
          description="Demo counts across illustrative risk bands"
          className="xl:col-span-1"
        >
          <div className="h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DEMO_SUSCEPTIBILITY_DISTRIBUTION} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="band" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} interval={0} />
                <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                <ReTooltip cursor={{ fill: "hsl(var(--muted))" }} contentStyle={{ borderRadius: 10, border: "1px solid hsl(var(--border))", fontSize: 12 }} />
                <Bar dataKey="count" radius={[5, 5, 0, 0]}>
                  {DEMO_SUSCEPTIBILITY_DISTRIBUTION.map((entry) => <Cell key={entry.band} fill={entry.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Risk distribution by province" description="Demo sample counts — not official statistics" className="xl:col-span-1">
          <div className="h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DEMO_PROVINCE_SUMMARY} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="province" tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} interval={0} />
                <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                <ReTooltip contentStyle={{ borderRadius: 10, border: "1px solid hsl(var(--border))", fontSize: 12 }} />
                <Legend iconSize={8} wrapperStyle={{ fontSize: 10 }} />
                {RISK_STACK.map((item) => <Bar key={item.key} dataKey={item.key} name={item.label} stackId="a" fill={item.color} />)}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Seasonal demo signal" description="Illustrative monthly pattern for chart demonstration" className="xl:col-span-1">
          <div className="h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={DEMO_MONTHLY_TREND} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="demoScoreGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2c7f59" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#2c7f59" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                <ReTooltip contentStyle={{ borderRadius: 10, border: "1px solid hsl(var(--border))", fontSize: 12 }} />
                <Area type="monotone" dataKey="demoScore" name="Demo score" stroke="#2c7f59" strokeWidth={2} fill="url(#demoScoreGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <Card className="mt-4 overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 pb-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-sm">
              <MapPinned className="h-4 w-4 text-brand-600" /> Pakistan demo risk map
            </CardTitle>
            <CardDescription className="mt-1 text-xs">Colored markers show illustrative demo scores at sample locations.</CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={() => router.push("/risk-map")}>
            Open full map <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <Suspense fallback={<LoadingSkeleton variant="map" className="h-[420px] w-full rounded-none border-0" />}>
            <PakistanMap variant="preview" heightClassName="h-[420px]" className="rounded-none border-0 border-t border-border" />
          </Suspense>
          <div className="flex flex-wrap items-center gap-4 border-t border-border px-5 py-3">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Demo scale</span>
            {DEMO_SUSCEPTIBILITY_DISTRIBUTION.map((entry) => (
              <span key={entry.band} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} /> {entry.band}
              </span>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm">Historical flood timeline</CardTitle>
            <CardDescription className="text-xs">Sample entries used to demonstrate the comparison views.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative space-y-5 pl-5">
              <div className="absolute bottom-3 left-[7px] top-3 w-px bg-border" />
              {DEMO_TIMELINE.map((event) => (
                <button key={event.year} type="button" onClick={() => router.push(`/historical-floods?year=${event.year}`)} className="group relative block w-full text-left">
                  <span className={`absolute -left-[18px] top-1 h-3 w-3 rounded-full border-2 border-background ${event.tone === "red" ? "bg-red-500" : event.tone === "violet" ? "bg-violet-500" : event.tone === "blue" ? "bg-blue-500" : "bg-cyan-500"}`} />
                  <p className="text-sm font-semibold group-hover:text-brand-700 dark:group-hover:text-brand-300">{event.year}</p>
                  <p className="text-xs text-foreground">{event.title}</p>
                  <p className="text-[11px] text-muted-foreground">{event.subtitle}</p>
                </button>
              ))}
            </div>
            <Button variant="link" className="mt-5 h-auto p-0 text-xs" onClick={() => router.push("/historical-floods")}>
              View all events <ArrowRight className="h-3 w-3" />
            </Button>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle className="text-sm">Recent location analyses</CardTitle>
              <CardDescription className="text-xs">Simulated demo results, not model predictions.</CardDescription>
            </div>
            <Button variant="link" className="h-auto p-0 text-xs" onClick={() => router.push("/ai-prediction")}>New analysis</Button>
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Location</TableHead>
                  <TableHead>Demo score</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead className="text-right">When</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {DEMO_OBSERVATIONS.map((obs) => (
                  <TableRow key={obs.id} className="cursor-pointer" onClick={() => router.push(`/risk-map?loc=${obs.id}&lat=&lng=&name=${encodeURIComponent(obs.locationName)}`)}>
                    <TableCell>
                      <p className="text-xs font-medium">{obs.locationName}</p>
                      <p className="text-[11px] text-muted-foreground">{obs.province}</p>
                    </TableCell>
                    <TableCell className="text-xs font-semibold">{obs.score}/100</TableCell>
                    <TableCell><RiskBadge risk={obs.demoRisk} /></TableCell>
                    <TableCell className="text-right text-[11px] text-muted-foreground">{relativeTime(obs.date)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <p className="px-4 pb-4 pt-2 text-[10px] text-muted-foreground">
              {formatNumber(DEMO_KPIS.monitoredLocations)} demo locations · values are illustrative placeholders.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
