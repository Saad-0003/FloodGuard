"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer,
  Tooltip as ReTooltip, XAxis, YAxis,
} from "recharts";
import { ArrowUpRight, FileBarChart, Layers, MapPinned, Play, TrendingDown, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChartCard } from "@/components/common/chart-card";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { RiskBadge } from "@/components/common/risk-badge";
import { StatCard } from "@/components/common/stat-card";
import { PakistanMap } from "@/components/map/pakistan-map";
import {
  DEMO_MONTHLY_TREND, DEMO_NOTIFICATIONS, DEMO_OBSERVATIONS, DEMO_TIMELINE,
} from "@/data/analytics";
import { FLOOD_CLASS_COLORS } from "@/data/modelInfo";
import { api } from "@/lib/api";
import type { TehsilSummariesResult } from "@/lib/types";
import { RelativeTime } from "@/components/common/relative-time";

const CLASS_STACK = [
  { key: "lower", label: "Lower observed frequency", color: FLOOD_CLASS_COLORS[0] },
  { key: "higher", label: "Higher observed frequency", color: FLOOD_CLASS_COLORS[1] },
] as const;

const LEVEL1_LABEL = "Level 1 · tehsil-level · 2022–2025 observed frequency";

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
  const [tehsilData, setTehsilData] = useState<TehsilSummariesResult | null>(null);
  const [tehsilError, setTehsilError] = useState(false);
  const [loadingTehsils, setLoadingTehsils] = useState(true);
  const [tehsilReloadToken, setTehsilReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoadingTehsils(true);
    setTehsilError(false);
    api
      .getTehsilSummaries()
      .then((data) => {
        if (cancelled) return;
        setTehsilData(data);
        setTehsilError(false);
      })
      .catch(() => {
        if (cancelled) return;
        setTehsilData(null);
        setTehsilError(true);
      })
      .finally(() => {
        if (!cancelled) setLoadingTehsils(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tehsilReloadToken]);

  const summary = useMemo(() => {
    const tehsils = tehsilData?.tehsils ?? [];
    let higher = 0;
    let lower = 0;
    let scoreOne = 0;
    const provinceMap = new Map<string, { province: string; higher: number; lower: number; total: number }>();
    for (const tehsil of tehsils) {
      if (tehsil.predictedClass === 1) higher += 1;
      else lower += 1;
      if (tehsil.modelScoreHighFrequency === 1) scoreOne += 1;
      const entry = provinceMap.get(tehsil.province) ?? {
        province: tehsil.province,
        higher: 0,
        lower: 0,
        total: 0,
      };
      entry.total += 1;
      if (tehsil.predictedClass === 1) entry.higher += 1;
      else entry.lower += 1;
      provinceMap.set(tehsil.province, entry);
    }
    const order = ["Punjab", "Sindh", "Khyber Pakhtunkhwa", "Balochistan"];
    const provinces = [...provinceMap.values()].sort(
      (a, b) => order.indexOf(a.province) - order.indexOf(b.province),
    );
    return {
      total: tehsils.length,
      higher,
      lower,
      scoreOne,
      provinceCount: provinceMap.size,
      provinces,
      isMock: tehsilData?.isMock ?? false,
    };
  }, [tehsilData]);

  const unavailable = loadingTehsils || tehsilError;
  const countValue = (value: number) => (unavailable ? "—" : String(value));
  const classBars = [
    { band: "Higher", count: summary.higher, color: FLOOD_CLASS_COLORS[1] },
    { band: "Lower", count: summary.lower, color: FLOOD_CLASS_COLORS[0] },
  ];

  return (
    <div className="fg-page">
      <div className="fg-page-header">
        <div className="min-w-0">
          <h1 className="text-[20px] font-semibold tracking-tight text-foreground">Overview</h1>
          <p className="mt-1 text-[12px] text-muted-foreground max-md:line-clamp-2 max-md:leading-snug">
            Pakistan · Level 1 tehsil-level Decision Tree · 2022–2025 observed flood frequency · other overlays demo
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 max-md:grid max-md:w-full max-md:grid-cols-3 max-md:gap-2">
          <Button size="sm" variant="outline" className="max-md:w-full max-md:px-1.5 max-md:[&_svg]:hidden" onClick={() => router.push("/risk-map")}>
            <MapPinned className="h-3.5 w-3.5" /> Open map
          </Button>
          <Button size="sm" variant="outline" className="max-md:w-full max-md:px-1.5 max-md:[&_svg]:hidden" onClick={() => router.push("/ai-prediction")}>
            <Play className="h-3.5 w-3.5" /> Analyze location
          </Button>
          <Button size="sm" className="max-md:w-full max-md:px-1.5 max-md:[&_svg]:hidden" onClick={() => router.push("/reports")}>
            <FileBarChart className="h-3.5 w-3.5" /> Generate report
          </Button>
        </div>
      </div>

      {/* One instrument strip, not four separate cards. */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border shadow-panel lg:grid-cols-4">
        <div className="bg-card">
          <StatCard title="Tehsils assessed" value={countValue(summary.total)} subtitle="Covered tehsils" icon={MapPinned} />
        </div>
        <div className="bg-card">
          <StatCard title="Higher observed frequency" value={countValue(summary.higher)} subtitle="Predicted class 1" icon={TrendingUp} tone="risk" />
        </div>
        <div className="bg-card">
          <StatCard title="Lower observed frequency" value={countValue(summary.lower)} subtitle="Predicted class 0" icon={TrendingDown} />
        </div>
        <div className="bg-card">
          <StatCard title="Provinces covered" value={countValue(summary.provinceCount)} subtitle="Punjab · Sindh · KP · Balochistan" icon={Layers} />
        </div>
      </div>
      <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground max-md:mt-1.5 max-md:text-[11px] max-md:leading-snug max-md:line-clamp-2" data-testid="dashboard-level1-note">
        {loadingTehsils ? (
          "Loading Level 1 tehsil counts…"
        ) : tehsilError ? (
          <span className="inline-flex flex-wrap items-center gap-2">
            Counts unavailable · {LEVEL1_LABEL} (backend unreachable or still waking up).
            <button
              type="button"
              onClick={() => setTehsilReloadToken((token) => token + 1)}
              className="font-medium text-primary hover:underline max-md:inline-flex max-md:min-h-11 max-md:items-center max-md:px-1.5"
            >
              Retry
            </button>
          </span>
        ) : (
          <>
            {summary.isMock ? "Demo mock data · " : ""}
            {LEVEL1_LABEL}
            {summary.isMock ? " · clearly-mock tehsils" : ` · ${summary.scoreOne} tehsils at score 1.0`}
          </>
        )}
      </p>

      <div className="mt-4 grid min-w-0 gap-4 max-md:mt-3 max-md:gap-3 xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card className="flex min-w-0 flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 py-3 max-md:flex-wrap max-md:gap-1 max-md:px-3 max-md:py-2">
            <div className="min-w-0">
              <p className="text-[13px] font-semibold tracking-tight text-foreground max-md:text-[14px]">Pakistan risk overview</p>
              <p className="mt-0.5 truncate text-[11px] text-muted-foreground max-md:hidden">
                12 focus areas · schematic overlays · OSM tiles
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => router.push("/risk-map")} className="max-md:h-7 max-md:px-2 max-md:text-[12px]">
              Full workspace <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="fg-map-frame min-h-0">
            <Suspense fallback={<LoadingSkeleton variant="map" className="h-[clamp(520px,calc(100dvh-320px),820px)] w-full rounded-none border-0 max-md:h-[min(38svh,340px)] max-md:min-h-[240px]" />}>
              <PakistanMap
                variant="preview"
                heightClassName="h-[clamp(520px,calc(100dvh-320px),820px)] max-md:h-[min(38svh,340px)] max-md:min-h-[240px]"
                className="rounded-none border-0"
              />
            </Suspense>
          </div>
        </Card>

        <div className="fg-no-scrollbar grid min-w-0 gap-4 max-md:flex max-md:snap-x max-md:snap-mandatory max-md:gap-3 max-md:overflow-x-auto max-md:overscroll-x-contain max-md:pb-1 md:grid-cols-2 xl:grid-cols-1 xl:grid-rows-3">
          <ChartCard title="Level 1 class distribution" description={LEVEL1_LABEL} className="max-md:min-w-[85vw] max-md:w-[85vw] max-md:snap-start">
            <div className="h-full min-h-[120px] max-md:h-[150px] max-md:min-h-[150px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={classBars} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="2 4" vertical={false} stroke="hsl(var(--border))" strokeOpacity={0.6} />
                  <XAxis dataKey="band" tick={{ ...axisTick, fontSize: 9 }} axisLine={false} tickLine={false} interval={0} tickMargin={6} />
                  <YAxis tick={axisTick} axisLine={false} tickLine={false} width={28} />
                  <ReTooltip cursor={{ fill: "hsl(var(--surface-3) / 0.55)" }} contentStyle={tooltipStyle} />
                  <Bar dataKey="count" radius={[3, 3, 0, 0]} maxBarSize={36} isAnimationActive={false}>
                    {classBars.map((entry) => (
                      <Cell key={entry.band} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <ChartCard title="Province profile — Level 1 classes" description="Tehsil counts by province" className="max-md:min-w-[85vw] max-md:w-[85vw] max-md:snap-start" bodyClassName="flex min-h-0 flex-1 flex-col">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 pb-1 text-[10px] text-muted-foreground">
              {CLASS_STACK.map((item) => (
                <span key={item.key} className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-sm" style={{ backgroundColor: item.color }} aria-hidden />
                  {item.label}
                </span>
              ))}
            </div>
            <div className="min-h-[100px] flex-1 max-md:h-[130px] max-md:min-h-[130px] max-md:flex-none">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.provinces} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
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
                  {CLASS_STACK.map((item) => (
                    <Bar key={item.key} dataKey={item.key} name={item.label} stackId="a" fill={item.color} isAnimationActive={false} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <ChartCard title="Seasonal signal" description="Illustrative monthly demo score" className="max-md:min-w-[85vw] max-md:w-[85vw] max-md:snap-start md:col-span-2 xl:col-span-1">
            <div className="h-full min-h-[120px] max-md:h-[150px] max-md:min-h-[150px]">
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

      <div className="mt-4 grid gap-4 max-md:mt-3 max-md:gap-3 lg:grid-cols-4">
        <Card className="lg:col-span-1">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5 max-md:px-3 max-md:py-2">
            <p className="text-[13px] font-semibold tracking-tight max-md:text-[14px]">Historical activity</p>
            <span className="text-[10px] text-muted-foreground">Sample</span>
          </div>
          <div className="p-5 max-md:p-3">
            <div className="relative space-y-4 pl-4 max-md:space-y-1">
              <div className="absolute bottom-2 left-[3px] top-2 w-px bg-border" />
              {DEMO_TIMELINE.map((event) => (
                <button
                  key={event.year}
                  type="button"
                  onClick={() => router.push(`/historical-floods?year=${event.year}`)}
                  className="group relative block w-full text-left max-md:min-h-0 max-md:py-1"
                >
                  <span className="absolute -left-[14px] top-1.5 h-1.5 w-1.5 rounded-full bg-primary/70 transition-colors group-hover:bg-primary" />
                  <p className="text-[12px] font-medium tabular text-foreground transition-colors group-hover:text-primary max-md:text-[11px]">{event.year}</p>
                  <p className="text-[11px] text-muted-foreground max-md:leading-snug">{event.title}</p>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => router.push("/historical-floods")}
              className="mt-4 inline-flex items-center text-[11px] font-medium text-primary hover:underline max-md:mt-1 max-md:min-h-0 max-md:px-1"
            >
              Open archive →
            </button>
          </div>
        </Card>

        <Card className="overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-3.5 max-md:flex-wrap max-md:px-3 max-md:py-2">
            <p className="text-[13px] font-semibold tracking-tight max-md:text-[14px]">Recent location assessments</p>
            <button type="button" onClick={() => router.push("/ai-prediction")} className="inline-flex items-center text-[11px] font-medium text-primary hover:underline max-md:min-h-0 max-md:px-1">
              New assessment
            </button>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Location</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Band</TableHead>
                <TableHead className="text-right max-md:hidden">When</TableHead>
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
                    <p className="hidden text-[11px] text-muted-foreground max-md:block"><RelativeTime value={obs.date} /></p>
                  </TableCell>
                  <TableCell className="tabular text-[12px] text-foreground">{obs.score}/100</TableCell>
                  <TableCell><RiskBadge risk={obs.demoRisk} /></TableCell>
                  <TableCell className="text-right text-[11px] text-muted-foreground max-md:hidden"><RelativeTime value={obs.date} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        <Card className="lg:col-span-1">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5 max-md:px-3 max-md:py-2">
            <p className="text-[13px] font-semibold tracking-tight max-md:text-[14px]">Activity feed</p>
            <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden />
          </div>
          <div className="divide-y divide-border">
            {DEMO_NOTIFICATIONS.slice(0, 3).map((n) => (
              <div key={n.id} className="px-5 py-3 max-md:px-3 max-md:py-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[12px] font-medium text-foreground max-md:text-[11px]">{n.title}</p>
                  <RelativeTime value={n.time} className="shrink-0 text-[10px] text-muted-foreground/70 max-md:text-[11px]" />
                </div>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground max-md:line-clamp-1 max-md:leading-snug">{n.description}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-border px-5 py-2.5 text-[10px] text-muted-foreground max-md:px-3 max-md:py-1.5">Demo events</div>
        </Card>
      </div>
    </div>
  );
}
