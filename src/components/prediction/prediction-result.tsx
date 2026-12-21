"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RechartsTooltip, XAxis, YAxis } from "recharts";
import { BarChart3, ChevronDown, GitBranch, Info, ListChecks, MapPinned } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { FLOOD_CLASS_COLORS, FLOOD_CLASS_LABELS } from "@/data/modelInfo";
import {
  FEATURE_IMPORTANCES,
  MODEL_INFO,
  MODEL_TEST_METRICS,
  REMAINING_FEATURES_NOTE,
  getFeatureMeta,
} from "@/data/modelInfo";
import { api } from "@/lib/api";
import { cn, formatCoordinatePair } from "@/lib/utils";
import type { FloodAssessment, GeoJSONFeature } from "@/lib/types";

const TehsilPreviewMap = dynamic(
  () => import("@/components/prediction/tehsil-preview-map").then((mod) => mod.TehsilPreviewMap),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-[220px] w-full flex-1 animate-pulse rounded-lg border border-border bg-surface-3" />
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
  const contentId = useId();

  return (
    <Card className="overflow-hidden">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={contentId}
        onClick={() => setIsOpen((prev) => !prev)}
        className={cn(
          "flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-surface-3/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring max-md:min-h-12 max-md:px-4 max-md:py-3",
          isOpen && divider && "border-b border-border",
          "lg:min-h-14 lg:px-6 lg:duration-150 lg:aria-expanded:bg-surface-3/40 lg:aria-expanded:text-primary",
          className,
        )}
      >
        {trigger}
        <span className="flex shrink-0 items-center gap-2">
          {meta}
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 ease-out lg:size-4 lg:ease-survey",
              isOpen && "rotate-180",
            )}
          />
        </span>
      </button>
      <div
        id={contentId}
        inert={!isOpen} aria-hidden={!isOpen}
        className={cn(
          "grid transition-[grid-template-rows] duration-200 ease-out lg:ease-survey",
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
  const groups = ["Terrain", "Rainfall and drainage", "Vegetation and roads"];
  function category(feature: string) {
    if (/rainfall|drainage|river|twi/.test(feature)) return groups[1];
    if (/ndvi|roads/.test(feature)) return groups[2];
    return groups[0];
  }
  const score = prediction.modelScoreHighFrequency;
  const featureEntries = assessment.tehsilFeatures
    ? Object.entries(assessment.tehsilFeatures).filter(([, value]) => typeof value === "number")
    : [];
  // Reserve the desktop map column while the optional boundary loads.
  const [tehsilGeometry, setTehsilGeometry] = useState<GeoJSONFeature | null | undefined>();
  const waitingForBoundary = Boolean(location.tehsilCode) && tehsilGeometry === undefined;

  useEffect(() => {
    let cancelled = false;
    setTehsilGeometry(undefined);
    if (!location.tehsilCode) return;
    api
      .getTehsilGeometry(location.tehsilCode)
      .then((feature) => {
        if (!cancelled) setTehsilGeometry(feature);
      })
      .catch(() => {
        // Geometry preview is optional; never fail the assessment because of it.
        if (!cancelled) setTehsilGeometry(null);
      });
    return () => {
      cancelled = true;
    };
  }, [location.tehsilCode, meta.requestId]);

  return (
    <div className="space-y-4 animate-in fade-in duration-200 lg:duration-300 lg:motion-safe:slide-in-from-bottom-1">
      <div className="grid gap-4 lg:grid-cols-2 xl:gap-6">
        <Card className="overflow-hidden lg:only:col-span-2 lg:only:grid lg:only:grid-cols-[1.4fr_1fr] lg:only:grid-rows-[auto_1fr]">
          <div className="space-y-2 px-5 py-5 lg:row-span-2 lg:space-y-3 lg:p-6 lg:[&>p]:max-w-[68ch]">
            <p className="text-sm text-muted-foreground">{meta.isMock ? "Demo · " : ""}{meta.observationPeriod} observations</p>
            <h2 className="flex items-baseline gap-3 text-2xl font-semibold tracking-tight md:text-3xl lg:items-center xl:text-[32px]">
              <span className="size-4 shrink-0 rounded-full" style={{background: FLOOD_CLASS_COLORS[prediction.predictedClass]}} />
              {FLOOD_CLASS_LABELS[prediction.predictedClass]}
            </h2>
            <p className="text-sm leading-relaxed">The model places this tehsil in the group with flood detections in {prediction.predictedClass === 1 ? "three or four" : "zero to two"} of the four observed years.</p>
            <div className="border-t pt-3">
              <p className="mt-1 text-[18px] font-semibold tracking-tight text-foreground max-md:break-words lg:text-xl">{location.tehsilName}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {location.district} · {location.province}
              </p>
              <p className="mt-1 font-mono text-[13px] text-muted-foreground" data-telemetry>
                Queried {formatCoordinatePair(query.latitude, query.longitude)}
              </p>
              {meta.boundaryMatch === "border" && (
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  This point lies on a shared tehsil boundary; it was assigned deterministically to the
                  lowest tehsil code.
                </p>
              )}
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">This classification covers the whole tehsil. It cannot predict flooding at a property or guide emergency decisions.</p>
          </div>
          <div className="flex flex-wrap items-start justify-between gap-2 px-5 pb-2 pt-4 max-md:px-4 lg:bg-surface-3/50 lg:px-6 lg:pt-5">
            <div className="flex items-center gap-1.5">
              <p className="fg-label lg:text-sm lg:text-foreground">Model score (high-frequency class)</p>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label="About the model score"
                    className="relative inline-flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground lg:size-6 lg:shrink-0 lg:hover:bg-surface-4 max-md:after:absolute max-md:after:left-1/2 max-md:after:top-1/2 max-md:after:h-11 max-md:after:w-11 max-md:after:-translate-x-1/2 max-md:after:-translate-y-1/2 max-md:after:content-['']"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top">
                  Class probability output by the Decision Tree; not calibrated to real-world flood probability.
                </TooltipContent>
              </Tooltip>
            </div>
            <span className="text-xs text-muted-foreground">{meta.modelName}</span>
          </div>
          <div className="px-5 pb-4 max-md:px-4 lg:bg-surface-3/50 lg:px-6 lg:pb-6">
            <p className="text-[28px] font-semibold leading-none tracking-tight tabular text-foreground max-md:text-[24px]" data-telemetry>
              {score.toFixed(2)}
            </p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-4" aria-hidden="true">
              <div className="h-full rounded-full bg-primary/70 lg:motion-safe:animate-[atlas-reveal_400ms_ease-out]" style={{ width: `${Math.round(score * 100)}%` }} />
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">The score estimates membership in the higher-frequency class. It does not measure the chance of a future flood.</p>
          </div>
        </Card>

        {/* 2b. Tehsil boundary preview (best-effort; silently skipped on failure) */}
        {waitingForBoundary && <div aria-hidden className="hidden rounded-xl border bg-surface-2 lg:block lg:motion-safe:animate-pulse" />}
        {tehsilGeometry && (
          <Card className="flex min-w-0 flex-col overflow-hidden">
            <div className="fg-panel-head">
              <h3 className="fg-label flex items-center gap-1.5 lg:gap-2 lg:text-base lg:font-semibold lg:text-foreground">
                <MapPinned className="size-4 shrink-0" aria-hidden="true" />
                Tehsil boundary · {location.tehsilName}
              </h3>
            </div>
            <div className="flex flex-1 flex-col p-3 max-md:p-2.5 lg:p-4">
              <TehsilPreviewMap
                geometry={tehsilGeometry.geometry}
                latitude={query.latitude}
                longitude={query.longitude}
              />
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground lg:mt-3 lg:text-[13px]">
                Highlighted boundary is simplified for display. The assessment applies to the entire
                tehsil, not just the queried point.
              </p>
            </div>
          </Card>
        )}

      </div>
      <CollapsibleCard divider trigger={<span className="font-semibold">Why this classification?</span>}>
        <div className="space-y-3 p-5 text-sm lg:p-6">
          {assessment.explanation?.path.length ? <>
            <p>The Decision Tree followed these comparisons for {location.tehsilName}, in order.</p>
            <ol className="list-decimal space-y-2 pl-5 lg:max-w-3xl lg:space-y-0 lg:divide-y lg:divide-border lg:marker:text-muted-foreground">
              {assessment.explanation.path.map((step, index) => (
                <li key={index} className="lg:py-2.5 lg:pl-2 lg:font-medium">
                  {getFeatureMeta(step.feature).label}
                  <span className="block break-words font-mono text-xs text-muted-foreground lg:ml-4 lg:inline lg:text-[13px] lg:text-primary">
                    {step.value} {step.operator === "<=" ? "≤" : ">"} {step.threshold}
                  </span>
                </li>
              ))}
            </ol>
          </> : <p>Individual decision steps are unavailable for this result.</p>}
          <p className="text-muted-foreground">{assessment.scopeWarning}</p>
        </div>
      </CollapsibleCard>
      {/* 4. Tehsil features panel (only when supplied by the adapter) */}
      {featureEntries.length > 0 && (
        <CollapsibleCard
          key={meta.requestId}
          divider
          trigger={
            <span className="fg-label flex items-center gap-1.5 lg:gap-2 lg:text-base lg:font-semibold lg:text-foreground">
              <ListChecks className="h-3.5 w-3.5 text-muted-foreground" /> Environmental features
            </span>
          }
          meta={
            <span className="text-xs text-muted-foreground">
              {featureEntries.length}
            </span>
          }
        >
          <div className="overflow-x-auto xl:grid xl:grid-cols-3 xl:items-start xl:divide-x xl:divide-border">
            {groups.map(group => (
            <table key={group} className="w-full min-w-[280px] text-left text-[13px] lg:text-sm xl:min-w-0 xl:[&_td]:px-3 xl:[&_th]:px-3">
              <thead className="border-b border-border bg-surface-3/60">
                <tr>
                  <th scope="col" className="px-5 py-2 font-medium text-muted-foreground max-md:px-4">{group}</th>
                  <th scope="col" className="px-5 py-2 text-right font-medium text-muted-foreground max-md:px-4">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {featureEntries.filter(([key]) => category(key) === group).map(([key, value]) => {
                  const info = getFeatureMeta(key);
                  return (
                    <tr key={key} className="lg:transition-colors lg:hover:bg-surface-3/50">
                      <td className="px-5 py-2 text-foreground max-md:px-4">{info.label}</td>
                      <td className="px-5 py-2 text-right tabular text-foreground max-md:px-4" data-telemetry>
                        {formatFeatureValue(value)}
                        {info.unit && (
                          <span className="ml-1 text-xs text-muted-foreground">{info.unit}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            ))}
          </div>
        </CollapsibleCard>
      )}

      {/* Model info */}
      <CollapsibleCard
        divider
        trigger={
          <span className="fg-label flex items-center gap-1.5 lg:gap-2 lg:text-base lg:font-semibold lg:text-foreground">
            <GitBranch className="h-3.5 w-3.5 text-muted-foreground" /> Model information
          </span>
        }

      >
        <div className="space-y-4 p-5 max-md:p-4 lg:p-6 lg:[&_[data-telemetry]]:text-base">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border max-[339px]:grid-cols-1 sm:grid-cols-3">
            <div className="bg-card px-4 py-3 max-sm:col-span-2 max-[339px]:col-span-1">
              <p className="text-xs text-muted-foreground">Model</p>
              <p className="mt-0.5 text-[13px] font-semibold text-foreground">{MODEL_INFO.name}</p>
            </div>
            <div className="bg-card px-4 py-3">
              <p className="text-xs text-muted-foreground">Training tehsils</p>
              <p className="mt-0.5 text-[13px] font-semibold tabular text-foreground" data-telemetry>
                {MODEL_INFO.trainingTehsils}
              </p>
            </div>
            <div className="bg-card px-4 py-3">
              <p className="text-xs text-muted-foreground">Predictors</p>
              <p className="mt-0.5 text-[13px] font-semibold tabular text-foreground" data-telemetry>
                {MODEL_INFO.predictorCount}
              </p>
            </div>
          </div>

          <div>
            <p className="text-[13px] font-medium text-muted-foreground">Held-out test metrics</p>
            <div className="mt-2 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3 lg:grid-cols-6">
              {MODEL_TEST_METRICS.map((entry) => (
                <div key={entry.metric} className="bg-card px-3 py-2 lg:py-3">
                  <p className="text-xs text-muted-foreground">{entry.metric}</p>
                  <p className="mt-0.5 text-[13px] font-semibold tabular text-foreground" data-telemetry>
                    {entry.value.toFixed(2)}%
                  </p>
                </div>
              ))}
            </div>
          </div>

          <p className={cn("text-xs leading-relaxed text-muted-foreground")}>{MODEL_INFO.splitNote}</p>
        </div>
        <div className="fg-panel-head">
          <p className="fg-label flex items-center gap-1.5 lg:gap-2 lg:text-base lg:font-semibold lg:text-foreground">
            <BarChart3 className="h-3.5 w-3.5 text-muted-foreground" /> Global feature importance
          </p>
          <span className="text-xs text-muted-foreground">Decision Tree</span>
        </div>
        <div className="px-3 pb-4 pt-4 max-md:px-2">
          <div className="h-[220px] lg:h-[272px] lg:[&_.recharts-cartesian-axis-tick-value]:text-xs max-md:h-[200px] max-md:overflow-x-auto max-md:overscroll-x-contain">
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
            <p className="text-xs leading-relaxed text-muted-foreground">
              These rankings describe the whole trained tree. Individual decisions follow the path above.
              <span className="sr-only">{FEATURE_IMPORTANCES.map(item => item.label + " " + item.importance).join(", ")}</span>
            </p>
            <p className="text-xs text-muted-foreground">{REMAINING_FEATURES_NOTE}</p>
          </div>
        </div>
      </CollapsibleCard>
    </div>
  );
}
