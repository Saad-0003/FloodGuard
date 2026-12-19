"use client";

import { useEffect, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RechartsTooltip, XAxis, YAxis } from "recharts";
import { BarChart3, ChevronDown, GitBranch, Info, ListChecks, MapPinned, Maximize2, Minimize2, ShieldAlert } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { FloodFrequencyBadge } from "@/components/common/flood-frequency-badge";
import {
  FEATURE_IMPORTANCES,
  MODEL_INFO,
  MODEL_TEST_METRICS,
  REMAINING_FEATURES_NOTE,
  getFeatureMeta,
} from "@/data/modelInfo";
import { api } from "@/lib/api";
import { RISK_COLORS, cn, formatCoordinatePair } from "@/lib/utils";
import type { FloodAssessment, GeoJSONFeature } from "@/lib/types";

const TehsilPreviewMap = dynamic(
  () => import("@/components/prediction/tehsil-preview-map").then((mod) => mod.TehsilPreviewMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-[220px] w-full animate-pulse rounded-lg border border-border bg-surface-3" />
    ),
  },
);

const axisTick = { fontSize: 10, fill: "hsl(var(--muted-foreground))", fontFamily: "var(--font-geist-sans)" };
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

function formatFeatureValue(value: number): string {
  if (!Number.isFinite(value)) return String(value);
  const abs = Math.abs(value);
  if (abs === 0) return "0";
  if (abs >= 1000) {
    return value.toLocaleString("en-US", { maximumFractionDigits: 1 });
  }
  if (abs >= 100) {
    return value.toFixed(1).replace(/\.0$/, "");
  }
  if (abs >= 1) {
    return value.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
  }
  return value.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
}

function CollapsibleCard({
  trigger,
  meta,
  className,
  divider = false,
  children,
}: {
  trigger: ReactNode;
  meta?: ReactNode;
  className?: string;
  divider?: boolean;
  children: ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Card className="overflow-hidden">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className={cn(
          "flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-surface-3/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring max-md:min-h-12 max-md:px-4 max-md:py-3",
          isOpen && divider && "border-b border-border",
          className,
        )}
      >
        {trigger}
        <span className="flex shrink-0 items-center gap-2">
          {meta}
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "h-3.5 w-3.5 text-muted-foreground transition-transform duration-300 ease-out",
              isOpen && "rotate-180",
            )}
          />
        </span>
      </button>
      <div
        aria-hidden={!isOpen}
        className={cn(
          "grid transition-[grid-template-rows] duration-300 ease-out",
          isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="min-h-0 overflow-hidden">{children}</div>
      </div>
    </Card>
  );
}

export function PredictionResult({ assessment }: { assessment: FloodAssessment }) {
  const { location, prediction, meta, query } = assessment;
  const isHigher = prediction.predictedClass === 1;
  const score = prediction.modelScoreHighFrequency;
  const featureEntries = assessment.tehsilFeatures
    ? Object.entries(assessment.tehsilFeatures).filter(([, value]) => typeof value === "number")
    : [];
  const [tehsilGeometry, setTehsilGeometry] = useState<GeoJSONFeature | null>(null);
  const [isMapExpanded, setIsMapExpanded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setTehsilGeometry(null);
    if (!location.tehsilCode) return;
    api
      .getTehsilGeometry(location.tehsilCode)
      .then((feature) => {
        if (!cancelled) setTehsilGeometry(feature);
      })
      .catch(() => {
        // Geometry preview is optional; never fail the assessment because of it.
      });
    return () => {
      cancelled = true;
    };
  }, [location.tehsilCode, meta.requestId]);

  return (
    <div className="space-y-4">
      {/* 1. Tehsil header */}
      <Card className="overflow-hidden">
        <div
          className="h-0.5 w-full"
          style={{ backgroundColor: isHigher ? RISK_COLORS.High : "hsl(var(--line-strong))" }}
        />
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 max-md:flex-col max-md:gap-2.5 max-md:px-4 max-md:py-3.5">
          <div className="min-w-0">
            <p className="fg-label">Tehsil-level assessment</p>
            <p className="mt-1 text-[18px] font-semibold tracking-tight text-foreground max-md:break-words">{location.tehsilName}</p>
            <p className="mt-0.5 text-[12px] text-muted-foreground">
              {location.district} · {location.province}
            </p>
            <p className="mt-1 font-mono text-[11px] text-muted-foreground" data-telemetry>
              Queried {formatCoordinatePair(query.latitude, query.longitude)}
            </p>
            {meta.boundaryMatch === "border" && (
              <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                This point lies on a shared tehsil boundary; it was assigned deterministically to the
                lowest tehsil code.
              </p>
            )}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5 max-md:flex-row max-md:items-center max-md:gap-3">
            <FloodFrequencyBadge predictedClass={prediction.predictedClass} />
            <span className="text-[10px] font-medium text-muted-foreground">
              {meta.isMock ? "Demo output" : `${meta.observationPeriod} observations`}
            </span>
          </div>
        </div>
      </Card>

      {/* 2. Model score */}
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-2 px-5 pb-2 pt-4 max-md:px-4">
          <div className="flex items-center gap-1.5">
            <p className="fg-label">Model score (high-frequency class)</p>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label="About the model score"
                  className="relative inline-flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground max-md:after:absolute max-md:after:left-1/2 max-md:after:top-1/2 max-md:after:h-11 max-md:after:w-11 max-md:after:-translate-x-1/2 max-md:after:-translate-y-1/2 max-md:after:content-['']"
                >
                  <Info className="h-3.5 w-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top">
                Class probability output by the Decision Tree; not calibrated to real-world flood probability.
              </TooltipContent>
            </Tooltip>
          </div>
          <span className="text-[10px] text-muted-foreground">{meta.modelName}</span>
        </div>
        <div className="px-5 pb-4 max-md:px-4">
          <p className="text-[28px] font-semibold leading-none tracking-tight tabular text-foreground max-md:text-[24px]" data-telemetry>
            {score.toFixed(2)}
            <span className="ml-2 text-[12px] font-normal text-muted-foreground">
              {Math.round(score * 100)} / 100
            </span>
          </p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-4" aria-hidden="true">
            <div className="h-full rounded-full bg-primary/70" style={{ width: `${Math.round(score * 100)}%` }} />
          </div>
          <p className="mt-2.5 text-[12px] leading-relaxed text-muted-foreground">Model-estimated class probability</p>
        </div>
      </Card>

      {/* 2b. Tehsil boundary preview (best-effort; silently skipped on failure) */}
      {tehsilGeometry && (
        <Card className="overflow-hidden">
          <div className="fg-panel-head">
            <p className="fg-label flex items-center gap-1.5">
              <MapPinned className="h-3.5 w-3.5 text-muted-foreground" /> Tehsil boundary (assessment area)
            </p>
            <button
              type="button"
              aria-expanded={isMapExpanded}
              aria-label={isMapExpanded ? "Collapse map height" : "Expand map height"}
              title={isMapExpanded ? "Collapse map height" : "Expand map height"}
              onClick={() => setIsMapExpanded((prev) => !prev)}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-surface-3 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring max-md:h-11 max-md:w-11"
            >
              {isMapExpanded ? (
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
          <div className="p-3 max-md:p-2.5">
            <TehsilPreviewMap
              geometry={tehsilGeometry.geometry}
              latitude={query.latitude}
              longitude={query.longitude}
              tehsilName={location.tehsilName}
              isExpanded={isMapExpanded}
            />
            <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
              Highlighted boundary is simplified for display. The assessment applies to the entire
              tehsil, not just the queried point.
            </p>
          </div>
        </Card>
      )}

      {/* 3. Meaning strip */}
      <Card className="overflow-hidden">
        <div className="flex items-start gap-2.5 px-5 py-3.5 text-[12px] leading-relaxed text-muted-foreground max-md:px-4 max-md:py-3">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
          <p>
            <span className="font-medium text-foreground">Higher</span> = flood detected in 3–4 of the 4 observed
            years ({meta.observationPeriod}). <span className="font-medium text-foreground">Lower</span> = 0–2 of 4.
          </p>
        </div>
      </Card>

      {/* 4. Tehsil features panel (only when supplied by the adapter) */}
      {featureEntries.length > 0 && (
        <CollapsibleCard
          key={meta.requestId}
          divider
          trigger={
            <span className="fg-label flex items-center gap-1.5">
              <ListChecks className="h-3.5 w-3.5 text-muted-foreground" /> Tehsil features
            </span>
          }
          meta={
            <span className="text-[10px] text-muted-foreground">
              {featureEntries.length} stored predictor values
            </span>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[280px] text-left text-[11px]">
              <thead className="border-b border-border bg-surface-3/60">
                <tr>
                  <th scope="col" className="px-5 py-2 font-medium text-muted-foreground max-md:px-4">Feature</th>
                  <th scope="col" className="px-5 py-2 text-right font-medium text-muted-foreground max-md:px-4">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {featureEntries.map(([key, value]) => {
                  const info = getFeatureMeta(key);
                  return (
                    <tr key={key}>
                      <td className="px-5 py-2 text-foreground max-md:px-4">{info.label}</td>
                      <td className="px-5 py-2 text-right tabular text-foreground max-md:px-4" data-telemetry>
                        {formatFeatureValue(value)}
                        {info.unit && (
                          <span className="ml-1 text-[10px] text-muted-foreground">{info.unit}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CollapsibleCard>
      )}

      {/* 5. Global feature importance */}
      <Card className="overflow-hidden">
        <div className="fg-panel-head">
          <p className="fg-label flex items-center gap-1.5">
            <BarChart3 className="h-3.5 w-3.5 text-muted-foreground" /> Global feature importance
          </p>
          <span className="text-[10px] text-muted-foreground">Decision Tree</span>
        </div>
        <div className="px-3 pb-4 pt-4 max-md:px-2">
          <div className="h-[220px] max-md:h-[200px] max-md:overflow-x-auto max-md:overscroll-x-contain">
            <div className="h-full max-md:min-w-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={FEATURE_IMPORTANCES}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 4, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="2 4"
                  horizontal={false}
                  stroke="hsl(var(--border))"
                  strokeOpacity={0.6}
                />
                <XAxis
                  type="number"
                  domain={[0, 0.8]}
                  tick={axisTick}
                  axisLine={false}
                  tickLine={false}
                  width={36}
                  tickFormatter={(value: number) => value.toFixed(1)}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  tick={{ ...axisTick, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  width={132}
                />
                <RechartsTooltip
                  cursor={{ fill: "hsl(var(--surface-3) / 0.55)" }}
                  contentStyle={tooltipStyle}
                />
                <Bar
                  dataKey="importance"
                  name="Importance"
                  fill="#6FA9C9"
                  barSize={10}
                  radius={[0, 2, 2, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
            </div>
          </div>
          <div className="space-y-1 px-2 pt-2">
            <p className="text-[10px] leading-relaxed text-muted-foreground">
              Importance across the whole trained tree, not specific to this tehsil.
            </p>
            <p className="text-[10px] text-muted-foreground">{REMAINING_FEATURES_NOTE}</p>
          </div>
        </div>
      </Card>

      {/* 6. Scope & limitations */}
      <CollapsibleCard
        trigger={
          <span className="flex min-w-0 items-center gap-1.5">
            <ShieldAlert className="h-4 w-4 shrink-0 text-signal-amber" />
            <span className="text-[12px] font-semibold text-signal-amber">Scope &amp; limitations</span>
          </span>
        }
      >
        <div className="px-5 pb-5 max-md:px-4 max-md:pb-4">
          <div className="rounded-lg border border-signal-amber/25 bg-signal-amber/10 p-3.5">
            <p className="text-[12px] leading-relaxed text-signal-amber">{assessment.scopeWarning}</p>
            <ul className="mt-2.5 list-disc space-y-1 pl-4 text-[11px] leading-relaxed text-signal-amber">
              <li>Tehsil-level result — not property-level or point-level.</li>
              <li>Historical observed flood frequency, not real-time or current flooding.</li>
              <li>Not for emergency decisions.</li>
            </ul>
          </div>
        </div>
      </CollapsibleCard>

      {/* Model info */}
      <CollapsibleCard
        divider
        trigger={
          <span className="fg-label flex items-center gap-1.5">
            <GitBranch className="h-3.5 w-3.5 text-muted-foreground" /> Model info
          </span>
        }
        meta={<span className="text-[10px] text-muted-foreground">Single model</span>}
      >
        <div className="space-y-4 p-5 max-md:p-4">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border max-[339px]:grid-cols-1 sm:grid-cols-3">
            <div className="bg-card px-4 py-3 max-sm:col-span-2 max-[339px]:col-span-1">
              <p className="text-[10px] text-muted-foreground">Model</p>
              <p className="mt-0.5 text-[13px] font-semibold text-foreground">{MODEL_INFO.name}</p>
            </div>
            <div className="bg-card px-4 py-3">
              <p className="text-[10px] text-muted-foreground">Training tehsils</p>
              <p className="mt-0.5 text-[13px] font-semibold tabular text-foreground" data-telemetry>
                {MODEL_INFO.trainingTehsils}
              </p>
            </div>
            <div className="bg-card px-4 py-3">
              <p className="text-[10px] text-muted-foreground">Predictors</p>
              <p className="mt-0.5 text-[13px] font-semibold tabular text-foreground" data-telemetry>
                {MODEL_INFO.predictorCount}
              </p>
            </div>
          </div>

          <div>
            <p className="text-[11px] font-medium text-muted-foreground">Held-out test metrics</p>
            <div className="mt-2 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3 lg:grid-cols-6">
              {MODEL_TEST_METRICS.map((entry) => (
                <div key={entry.metric} className="bg-card px-3 py-2">
                  <p className="text-[10px] text-muted-foreground">{entry.metric}</p>
                  <p className="mt-0.5 text-[13px] font-semibold tabular text-foreground" data-telemetry>
                    {entry.value.toFixed(2)}%
                  </p>
                </div>
              ))}
            </div>
          </div>

          <p className={cn("text-[10px] leading-relaxed text-muted-foreground")}>{MODEL_INFO.splitNote}</p>
        </div>
      </CollapsibleCard>
    </div>
  );
}
