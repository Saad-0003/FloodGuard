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
    <div className="space-y-3">
      <Card className="overflow-hidden border-l-0">
        <div className="h-0.5 w-full" style={{ backgroundColor: RISK_COLORS[prediction.predictedClass] }} />
        <div className="fg-panel-head">
          <div className="min-w-0">
            <p className="fg-label">Location assessment</p>
            <p className="mt-1 truncate font-mono text-[10px] text-foreground">{prediction.locationName}</p>
            <p className="mt-0.5 font-mono text-[9px] text-signal-green" data-telemetry>
              {prediction.latitude.toFixed(4)}°N / {prediction.longitude.toFixed(4)}°E
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <RiskBadge risk={prediction.predictedClass} />
            <span className="font-mono text-[8px] uppercase tracking-tech text-muted-foreground">Demo output</span>
          </div>
        </div>

        <div className="grid gap-px bg-border sm:grid-cols-3">
          <div className="bg-card p-3">
            <p className="fg-label">Susceptibility</p>
            <p className="mt-1.5 font-mono text-2xl font-medium leading-none tracking-tight text-foreground" data-telemetry>
              {prediction.susceptibilityScore}<span className="text-[11px] text-muted-foreground">/100</span>
            </p>
          </div>
          <div className="bg-card p-3 sm:col-span-2">
            <p className="fg-label">Demo risk scale</p>
            <div className="mt-2 flex gap-0.5">
              {RISK_ORDER.map((risk, i) => (
                <div key={risk} className="min-w-0 flex-1">
                  <div
                    className={cn("h-2 transition-opacity", i === activeIndex ? "opacity-100" : "opacity-20")}
                    style={{ backgroundColor: RISK_COLORS[risk] }}
                  />
                  <p className={cn("mt-1 truncate font-mono text-[8px] uppercase tracking-tight", i === activeIndex ? "text-foreground" : "text-muted-foreground")}>
                    {risk}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-px border border-border bg-border sm:grid-cols-2">
        {prediction.models.map((model) => (
          <div key={model.model} className="bg-card p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <GitBranch className="h-3.5 w-3.5 text-signal-green" />
                <div>
                  <p className="text-[11px] font-semibold text-foreground">{model.model}</p>
                </div>
              </div>
              <RiskBadge risk={model.predictedClass} />
            </div>
            <div className="mt-3 flex items-end justify-between gap-2">
              <p className="font-mono text-[9px] uppercase text-muted-foreground">Confidence</p>
              <p className="font-mono text-sm text-foreground" data-telemetry>{Math.round(model.confidence * 100)}%</p>
            </div>
            <div className="mt-1.5 grid grid-cols-10 gap-0.5">
              {Array.from({ length: 10 }, (_, i) => (
                <span key={i} className={cn("h-1", i < Math.round(model.confidence * 10) ? "bg-signal-green" : "bg-muted")} />
              ))}
            </div>
          </div>
        ))}
      </div>

      <ModelComparisonCard />

      <Card>
        <div className="fg-panel-head">
          <p className="fg-label flex items-center gap-1.5"><ListChecks className="h-3 w-3 text-signal-green" /> Feature contributions</p>
          <span className="font-mono text-[8px] uppercase text-muted-foreground">DEMO WEIGHTS</span>
        </div>
        <div className="divide-y divide-border">
          {prediction.featureContributions.map((feature) => (
            <div key={feature.feature} className="grid grid-cols-[110px_1fr_42px] items-center gap-3 px-3 py-2">
              <span className="truncate text-[10px] font-medium text-foreground">{feature.feature}</span>
              <div className="h-1.5 bg-muted">
                <div className="h-full bg-signal-green/70" style={{ width: `${Math.min(100, feature.contribution * 2.2)}%` }} />
              </div>
              <span className="text-right font-mono text-[10px] text-muted-foreground" data-telemetry>{feature.contribution.toFixed(1)}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <div className="fg-panel-head">
          <p className="fg-label flex items-center gap-1.5"><GitBranch className="h-3 w-3 text-signal-green" /> Decision rule</p>
          <span className="font-mono text-[8px] uppercase text-muted-foreground">READABLE DEMO LOGIC</span>
        </div>
        <p className="p-3 font-mono text-[10px] leading-relaxed text-slate-200 dark:text-slate-300">{prediction.decisionRule}</p>
      </Card>

      <Card>
        <div className="fg-panel-head">
          <p className="fg-label flex items-center gap-1.5"><Leaf className="h-3 w-3 text-signal-green" /> Environmental factors</p>
        </div>
        <div className="p-3">
          <p className="text-[11px] leading-relaxed text-muted-foreground">{prediction.environmentalSummary}</p>
          <div className="mt-3 flex items-start gap-2 border border-signal-amber/25 bg-signal-amber/10 p-2">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal-amber" />
            <p className="font-mono text-[9px] uppercase leading-relaxed text-signal-amber">
              Do not use demo output for emergency decisions.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
