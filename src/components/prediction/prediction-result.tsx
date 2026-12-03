"use client";

import { GitBranch, Leaf, ListChecks, ShieldAlert } from "lucide-react";
import { Card } from "@/components/ui/card";
import { RiskBadge } from "@/components/common/risk-badge";
import { ModelComparisonCard } from "@/components/prediction/model-comparison-card";
import { RISK_COLORS, RISK_ORDER, cn } from "@/lib/utils";
import type { RiskPrediction } from "@/lib/types";

export function PredictionResult({ prediction }: { prediction: RiskPrediction }) {
  const activeIndex = RISK_ORDER.indexOf(prediction.predictedClass);

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden">
        <div className="h-0.5 w-full" style={{ backgroundColor: RISK_COLORS[prediction.predictedClass] }} />
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
          <div className="min-w-0">
            <p className="fg-label">Location assessment</p>
            <p className="mt-1 truncate text-[15px] font-semibold tracking-tight text-foreground">{prediction.locationName}</p>
            <p className="mt-0.5 font-mono text-[11px] text-muted-foreground" data-telemetry>
              {prediction.latitude.toFixed(4)}°N / {prediction.longitude.toFixed(4)}°E
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <RiskBadge risk={prediction.predictedClass} />
            <span className="text-[10px] font-medium text-muted-foreground">Demo output</span>
          </div>
        </div>

        <div className="grid gap-px border-t border-border bg-border sm:grid-cols-3">
          <div className="bg-card px-5 py-4">
            <p className="fg-label">Susceptibility</p>
            <p className="mt-1.5 text-[28px] font-semibold leading-none tracking-tight tabular text-foreground">
              {prediction.susceptibilityScore}<span className="ml-1 text-[12px] font-normal text-muted-foreground">/100</span>
            </p>
          </div>
          <div className="bg-card px-5 py-4 sm:col-span-2">
            <p className="fg-label">Demo risk scale</p>
            <div className="mt-3 flex gap-1">
              {RISK_ORDER.map((risk, i) => (
                <div key={risk} className="min-w-0 flex-1">
                  <div
                    className={cn("h-1.5 rounded-sm transition-opacity", i === activeIndex ? "opacity-100" : "opacity-25")}
                    style={{ backgroundColor: RISK_COLORS[risk] }}
                  />
                  <p className={cn("mt-1.5 truncate text-[10px]", i === activeIndex ? "font-medium text-foreground" : "text-muted-foreground")}>
                    {risk}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        {prediction.models.map((model) => (
          <Card key={model.model} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <GitBranch className="h-3.5 w-3.5 text-muted-foreground" />
                <p className="text-[12px] font-semibold text-foreground">{model.model}</p>
              </div>
              <RiskBadge risk={model.predictedClass} />
            </div>
            <div className="mt-4 flex items-end justify-between gap-2">
              <p className="text-[11px] text-muted-foreground">Confidence</p>
              <p className="text-[13px] font-semibold tabular text-foreground" data-telemetry>{Math.round(model.confidence * 100)}%</p>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-4">
              <div className="h-full rounded-full bg-primary/70" style={{ width: `${Math.round(model.confidence * 100)}%` }} />
            </div>
          </Card>
        ))}
      </div>

      <ModelComparisonCard />

      <Card className="overflow-hidden">
        <div className="fg-panel-head">
          <p className="fg-label flex items-center gap-1.5"><ListChecks className="h-3.5 w-3.5 text-muted-foreground" /> Feature contributions</p>
          <span className="text-[10px] text-muted-foreground">Demo weights</span>
        </div>
        <div className="divide-y divide-border">
          {prediction.featureContributions.map((feature) => (
            <div key={feature.feature} className="grid grid-cols-[130px_1fr_42px] items-center gap-3 px-5 py-2.5">
              <span className="truncate text-[11px] font-medium text-foreground">{feature.feature}</span>
              <div className="h-1.5 overflow-hidden rounded-full bg-surface-4">
                <div className="h-full rounded-full bg-primary/70" style={{ width: `${Math.min(100, feature.contribution * 2.2)}%` }} />
              </div>
              <span className="text-right text-[11px] tabular text-muted-foreground" data-telemetry>{feature.contribution.toFixed(1)}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="fg-panel-head">
          <p className="fg-label flex items-center gap-1.5"><GitBranch className="h-3.5 w-3.5 text-muted-foreground" /> Decision rule</p>
          <span className="text-[10px] text-muted-foreground">Readable demo logic</span>
        </div>
        <p className="px-5 py-4 font-mono text-[11px] leading-relaxed text-muted-foreground">{prediction.decisionRule}</p>
      </Card>

      <Card className="overflow-hidden">
        <div className="fg-panel-head">
          <p className="fg-label flex items-center gap-1.5"><Leaf className="h-3.5 w-3.5 text-muted-foreground" /> Environmental factors</p>
        </div>
        <div className="p-5">
          <p className="text-[12px] leading-relaxed text-muted-foreground">{prediction.environmentalSummary}</p>
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-signal-amber/25 bg-signal-amber/10 p-3">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal-amber" />
            <p className="text-[11px] font-medium leading-relaxed text-signal-amber">
              Do not use demo output for emergency decisions.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
