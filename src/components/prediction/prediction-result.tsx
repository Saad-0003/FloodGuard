"use client";

import { GitBranch, Leaf, ListChecks, ShieldAlert, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { DemoDataBanner } from "@/components/common/demo-data-banner";
import { RiskBadge } from "@/components/common/risk-badge";
import { ModelComparisonCard } from "@/components/prediction/model-comparison-card";
import { RISK_COLORS, cn } from "@/lib/utils";
import type { RiskPrediction } from "@/lib/types";

export function PredictionResult({ prediction }: { prediction: RiskPrediction }) {
  return (
    <div className="space-y-4">
      <DemoDataBanner compact message="This result was produced by a deterministic front-end placeholder, not by trained Decision Tree or Logistic Regression models." />

      <Card className="overflow-hidden border-brand-200 dark:border-brand-800">
        <div className="h-1 w-full" style={{ background: RISK_COLORS[prediction.predictedClass] }} />
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Demo prediction result</p>
              <CardTitle className="mt-1.5 text-xl">{prediction.predictedClass} susceptibility</CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">{prediction.locationName}</p>
            </div>
            <RiskBadge risk={prediction.predictedClass} />
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-end justify-between">
            <div>
              <p className="text-4xl font-semibold tracking-tight">{prediction.susceptibilityScore}<span className="text-lg text-muted-foreground">/100</span></p>
              <p className="mt-1 text-[11px] text-muted-foreground">Illustrative susceptibility score</p>
            </div>
            <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">DEMO ONLY</Badge>
          </div>
          <Progress className="mt-4 h-2.5" value={prediction.susceptibilityScore} indicatorClassName="bg-gradient-to-r from-emerald-500 via-amber-500 to-red-500" />
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        {prediction.models.map((model) => (
          <Card key={model.model}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg", model.model === "Decision Tree" ? "bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200" : "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-200")}>
                    {model.model === "Decision Tree" ? <GitBranch className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                  </div>
                  <div>
                    <p className="text-xs font-semibold">{model.model}</p>
                    <p className="text-[10px] text-muted-foreground">Placeholder output</p>
                  </div>
                </div>
                <RiskBadge risk={model.predictedClass} />
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px]">
                <span className="text-muted-foreground">Demo confidence</span>
                <span className="font-semibold">{Math.round(model.confidence * 100)}%</span>
              </div>
              <Progress className="mt-1.5 h-1.5" value={model.confidence * 100} />
              <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">{model.demoNote}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <ModelComparisonCard />

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm"><ListChecks className="h-4 w-4 text-brand-600" /> Demo feature contributions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {prediction.featureContributions.map((feature) => (
            <div key={feature.feature}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-medium">{feature.feature}</span>
                <span className="text-muted-foreground">{feature.contribution.toFixed(1)} pts</span>
              </div>
              <Progress value={Math.min(100, feature.contribution * 2.2)} />
              <p className="mt-1 text-[10px] text-muted-foreground">{feature.detail}</p>
            </div>
          ))}
          <p className="text-[10px] text-muted-foreground">Weights were hand-authored for UI demonstration.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm"><GitBranch className="h-4 w-4 text-brand-600" /> Demo decision rule</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="rounded-lg border border-border bg-muted/40 p-3 font-mono text-[11px] leading-relaxed text-foreground">
            {prediction.decisionRule}
          </p>
          <p className="mt-2 text-[10px] text-muted-foreground">This is readable demo logic, not an extracted tree from a trained model.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm"><Leaf className="h-4 w-4 text-brand-600" /> Environmental factor summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-xs leading-relaxed text-muted-foreground">{prediction.environmentalSummary}</p>
          <div className="flex items-center gap-2 rounded-lg bg-amber-50 p-2.5 text-[11px] text-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
            <ShieldAlert className="h-4 w-4 shrink-0" /> Do not use these values for emergency decisions.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
