"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer,
  Tooltip as ReTooltip, XAxis, YAxis,
} from "recharts";
import { ArrowUpRight, FileBarChart, MapPinned } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChartCard } from "@/components/common/chart-card";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { RiskBadge } from "@/components/common/risk-badge";
import { LocationSearch } from "@/components/map/location-search";
import Link from "next/link";
import { PakistanMap } from "@/components/map/pakistan-map";
import {
  DEMO_MONTHLY_TREND, DEMO_OBSERVATIONS, DEMO_TIMELINE,
} from "@/data/analytics";
import { DEMO_LOCATIONS } from "@/data/locations";
import { FLOOD_CLASS_COLORS } from "@/data/modelInfo";
import { useAppStore } from "@/lib/store/app-store";
import { api, IS_DEMO_MODE } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { TehsilSummariesResult } from "@/lib/types";
import { RelativeTime } from "@/components/common/relative-time";

const axisTick = { fontSize: 12, fill: "hsl(var(--muted-foreground))", fontFamily: "var(--font-geist-sans)" };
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

// Remember completed desktop entrances for client-side returns to Overview.
let coverageShown = false;

export default function OverviewPage() {
  const [skipEntrance] = useState(() => coverageShown);
  const { notifications } = useAppStore();
  const router = useRouter();
  const [tehsilData, setTehsilData] = useState<TehsilSummariesResult | null>(null);
  const [tehsilError, setTehsilError] = useState(false);
  const [loadingTehsils, setLoadingTehsils] = useState(true);
  const [tehsilReloadToken, setTehsilReloadToken] = useState(0);
  const [previewProvince, setPreviewProvince] = useState<string>();
  const [pinnedProvince, setPinnedProvince] = useState<string>();

  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1024px)");
    const reset = () => {
      setPreviewProvince(undefined);
      setPinnedProvince(undefined);
    };
    wide.addEventListener("change", reset);
    return () => wide.removeEventListener("change", reset);
  }, []);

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

    const provinceMap = new Map<string, { province: string; higher: number; lower: number; total: number }>();
    for (const tehsil of tehsils) {
      if (tehsil.predictedClass === 1) higher += 1;
      else lower += 1;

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

      provinceCount: provinceMap.size,
      provinces,
      isMock: tehsilData?.isMock ?? false,
    };
  }, [tehsilData]);

  const analyze = <Button asChild size="lg"><Link href="/ai-prediction"><MapPinned />Analyze location</Link></Button>;
  return (
    <div className="fg-page space-y-5 md:py-7" data-coverage-shown={skipEntrance}
      onAnimationEnd={event => {
        if (event.animationName === "atlas-distribution") coverageShown = true;
      }}>
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="atlas-title">Pakistan flood overview</h1>
          <p className="atlas-caption">Historical flood frequency · {tehsilData?.observationPeriod || "2022–2025"}</p>
        </div>
        <div className="hidden md:block">{analyze}</div>
      </div>
      <div className="relative z-10 md:hidden">
        <LocationSearch placeholder="Search city or district…" onSelect={item => router.push(`/risk-map?loc=${encodeURIComponent(item.id)}&lat=${item.latitude}&lng=${item.longitude}&name=${encodeURIComponent(item.name)}`)} />
      </div>
      <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(304px,1fr)] lg:gap-5 xl:gap-6">
        <div className="relative isolate min-h-[clamp(320px,44dvh,440px)] md:min-h-[clamp(460px,60vh,760px)]">
          <Suspense fallback={<LoadingSkeleton variant="map" className="absolute inset-0 h-full" />}>
            <PakistanMap summaries={tehsilData} highlightedProvince={previewProvince ?? pinnedProvince} variant="preview" heightClassName="!absolute inset-0 rounded-xl" />
          </Suspense>
          <Button asChild variant="outline" className="absolute left-3 top-3 z-10 shadow-sm">
            <Link href="/risk-map">Explore Risk Map <ArrowUpRight /></Link>
          </Button>
        </div>
        <section className="fg-panel flex flex-col justify-center gap-5 p-4 lg:gap-4 lg:p-5 xl:p-6 2xl:gap-5 2xl:p-7" aria-busy={loadingTehsils}>
          <h2 className="fg-section-title">{summary.isMock ? "Sample coverage" : "Model coverage"}</h2>
          {loadingTehsils ? <div role="status" className="h-64 animate-pulse rounded-lg bg-surface-3 p-4">Loading coverage…</div>
            : tehsilError || !summary.total ? <div role="alert">
              <p className="mb-3 text-sm">Tehsil coverage is unavailable.</p>
              <Button variant="outline" onClick={() => setTehsilReloadToken(t => t+1)}>Retry</Button>
            </div> : <>
              <p className="text-sm text-muted-foreground lg:flex lg:items-baseline lg:tabular-nums atlas-entrance lg:motion-safe:animate-soft-in"><strong className="mr-2 text-4xl font-semibold tracking-tight text-foreground xl:text-[40px]">{summary.total}</strong>tehsils · {summary.provinceCount} provinces</p>
              <Distribution higher={summary.higher} lower={summary.lower} />
            </>}
          <div className="grid md:hidden">{analyze}</div>
          {!loadingTehsils && summary.total > 0 && <div className="space-y-4 border-t pt-4">
            <h3 className="font-semibold">Provincial distribution</h3>
            {summary.provinces.map(row => (
              <Distribution key={row.province} {...row}
                pinned={pinnedProvince === row.province}
                onPreview={setPreviewProvince}
                onToggle={() => {
                  setPreviewProvince(undefined);
                  setPinnedProvince(current => current === row.province ? undefined : row.province);
                }}
              />
            ))}
            <p className="text-xs leading-relaxed text-muted-foreground xl:text-[13px]">Counts represent whole tehsils. Historical frequency does not forecast future flooding.</p>
          </div>}
        </section>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <h2 className="fg-section-title">Illustrative activity</h2>
        <Button asChild variant="outline"><Link href="/reports"><FileBarChart />Generate report</Link></Button>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(418px,1.05fr)] lg:gap-5 xl:gap-6">
        <ChartCard title="Seasonal pattern" description="Sample monthly scores">
          <div className="h-52 lg:absolute lg:inset-5 lg:h-auto atlas-entrance lg:motion-safe:animate-[atlas-reveal_500ms_ease-out]">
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
          <p className="sr-only">{DEMO_MONTHLY_TREND.map(row => row.month + " " + row.demoScore).join(", ")}</p>
        </ChartCard>
        <Card className="overflow-hidden min-w-0">
          <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-3.5 max-md:flex-wrap max-md:px-3 max-md:py-2 lg:min-h-16">
            <p className="text-base font-semibold tracking-tight">Recent assessments · Sample</p>
            <button type="button" onClick={() => router.push("/ai-prediction")} className="inline-flex items-center text-[13px] font-medium text-primary hover:underline max-md:min-h-11 max-md:px-1">
              New assessment
            </button>
          </div>
          <Table className="lg:[&_th]:text-xs lg:[&_td]:h-14 lg:max-xl:[&_:is(td,th)]:px-2.5 xl:[&_:is(td,th):first-child]:pl-5 xl:[&_:is(td,th):last-child]:pr-5">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Location</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Band</TableHead>
                <TableHead className="text-right max-md:hidden">When</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {DEMO_OBSERVATIONS.map((obs) => {
                const location = DEMO_LOCATIONS.find(item => item.name === obs.locationName);
                const href = location ? `/risk-map?loc=${location.id}` : "/risk-map";
                return (
                  <TableRow
                    key={obs.id}
                    className="relative hover:bg-surface-3 lg:focus-within:bg-surface-3"
                  >
                    <TableCell>
                      <Link href={href} className="text-sm font-medium hover:underline after:absolute after:inset-0">{obs.locationName}</Link>
                      <p className="text-[13px] text-muted-foreground">{obs.province}</p>
                      <p className="hidden text-[13px] text-muted-foreground max-md:block"><RelativeTime value={obs.date} /></p>
                    </TableCell>
                    <TableCell className="tabular text-[12px] text-foreground lg:text-[13px] lg:tabular-nums">{obs.score}/100</TableCell>
                    <TableCell><RiskBadge risk={obs.demoRisk} /></TableCell>
                    <TableCell className="text-right text-[13px] text-muted-foreground max-md:hidden"><RelativeTime value={obs.date} /></TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
        <Card className="lg:col-span-1">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5 max-md:px-3 max-md:py-2">
            <p className="text-base font-semibold tracking-tight">Historical activity</p>
            <span className="text-xs text-muted-foreground">Sample</span>
          </div>
          <div className="p-5 max-md:p-3">
            <div className="relative space-y-4 pl-4 max-md:space-y-1">
              <div className="absolute bottom-2 left-[3px] top-2 w-px bg-border" />
              {DEMO_TIMELINE.map((event) => (
                <button
                  key={event.year}
                  type="button"
                  onClick={() => router.push(`/historical-floods?year=${event.year}`)}
                  className="group relative block w-full text-left max-md:min-h-11 max-md:py-1"
                >
                  <span className="absolute -left-[14px] top-1.5 h-1.5 w-1.5 rounded-full bg-primary/70 transition-colors group-hover:bg-primary" />
                  <p className="text-[12px] font-medium tabular text-foreground transition-colors group-hover:text-primary max-md:text-[13px] lg:text-sm">{event.year}</p>
                  <p className="text-[13px] text-muted-foreground max-md:leading-snug lg:text-sm">{event.title}</p>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => router.push("/historical-floods")}
              className="mt-4 inline-flex items-center text-[13px] font-medium text-primary hover:underline max-md:mt-1 max-md:min-h-11 max-md:px-1"
            >
              Open archive →
            </button>
          </div>
        </Card>


        <Card className="lg:col-span-1">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5 max-md:px-3 max-md:py-2">
            <p className="text-base font-semibold tracking-tight">Activity feed</p>
            {notifications.some(n => !n.read) && <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden />}
          </div>
          <div className="divide-y divide-border">
            {!notifications.length && <p className="px-5 py-8 text-center text-sm text-muted-foreground">No reports generated yet.</p>}
            {notifications.slice(0, 3).map((n) => (
              <div key={n.id} className="px-5 py-3 max-md:px-3 max-md:py-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[12px] font-medium text-foreground max-md:text-[13px] lg:text-sm">{n.title}</p>
                  <RelativeTime value={n.time} className="shrink-0 text-xs text-muted-foreground/70 max-md:text-[13px]" />
                </div>
                <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground max-md:line-clamp-1 max-md:leading-snug">{n.description}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-border px-5 py-2.5 text-xs text-muted-foreground max-md:px-3 max-md:py-1.5">{IS_DEMO_MODE ? "Demo events" : "Report activity this session"}</div>
        </Card>
      </div>
    </div>
  );
}

interface DistributionProps {
  higher: number;
  lower: number;
  province?: string;
  pinned?: boolean;
  onPreview?: (province?: string) => void;
  onToggle?: () => void;
}

function Distribution({ higher, lower, province, pinned, onPreview, onToggle }: DistributionProps) {
  return (
    <div className={cn("space-y-2 text-sm tabular-nums", province && "lg:relative")}>
      {province && <div className="flex items-center justify-between gap-2">
        <span className={pinned ? "lg:font-medium lg:text-primary" : undefined}>{province}</span>
        <span className="shrink-0 text-[13px] text-muted-foreground lg:hidden">
          {higher}<span className="sr-only"> higher</span> / {lower}<span className="sr-only"> lower</span>
        </span>
        <span aria-hidden className="hidden gap-2 text-[13px] text-muted-foreground lg:flex">
          <span className="flex w-11 items-center justify-between"><ClassDot value={1} />{higher}</span>
          <span className="flex w-11 items-center justify-between"><ClassDot value={0} />{lower}</span>
        </span>
        <button
          type="button"
          aria-label={`Highlight ${province} on map, ${higher} higher and ${lower} lower frequency tehsils`}
          aria-pressed={pinned}
          title={pinned ? "Remove highlight" : "Highlight on map"}
          onPointerEnter={() => onPreview?.(province)}
          onPointerLeave={() => onPreview?.()}
          onFocus={() => onPreview?.(province)}
          onBlur={() => onPreview?.()}
          onClick={onToggle}
          className="absolute -inset-2 hidden rounded-lg transition-colors duration-150 hover:bg-primary/10 focus-visible:bg-primary/10 aria-pressed:ring-1 aria-pressed:ring-primary/50 lg:block"
        />
      </div>}
      <div aria-hidden className={cn("flex overflow-hidden rounded-sm atlas-entrance lg:motion-safe:animate-[atlas-distribution_360ms_ease-out]", province ? "h-2" : "h-3")}>
        <span style={{flex: higher, background: FLOOD_CLASS_COLORS[1]}} />
        <span style={{flex: lower, background: FLOOD_CLASS_COLORS[0]}} />
      </div>
      {!province && <div className="flex justify-between">
        <span className="lg:flex lg:items-center lg:gap-1.5"><ClassDot value={1} /><strong>{higher}</strong> Higher</span>
        <span className="lg:flex lg:items-center lg:gap-1.5"><ClassDot value={0} /><strong>{lower}</strong> Lower</span>
      </div>}
    </div>
  );
}

function ClassDot({ value }: { value: 0 | 1 }) {
  return <span aria-hidden className="hidden size-2 rounded-full lg:inline-block" style={{ background: FLOOD_CLASS_COLORS[value] }} />;
}
