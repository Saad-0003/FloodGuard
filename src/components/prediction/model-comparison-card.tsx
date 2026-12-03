"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "@/components/ui/card";
import { DEMO_MODEL_COMPARISON } from "@/data/mockPredictions";

const axisTick = { fontSize: 8, fill: "hsl(var(--muted-foreground))", fontFamily: "var(--font-mono)" };

export function ModelComparisonCard() {
  return (
    <Card>
      <div className="fg-panel-head">
        <p className="fg-label">Model comparison</p>
        <div className="flex items-center gap-3 font-mono text-[8px] uppercase tracking-tight text-muted-foreground">
          <span className="flex items-center gap-1"><i className="h-1.5 w-1.5 bg-brand-400" /> DT</span>
          <span className="flex items-center gap-1"><i className="h-1.5 w-1.5 bg-signal-blue" /> LR</span>
        </div>
      </div>
      <div className="px-2 pb-2 pt-3">
        <div className="h-[172px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={DEMO_MODEL_COMPARISON} margin={{ top: 2, right: 4, left: -30, bottom: 0 }} barGap={2}>
              <CartesianGrid strokeDasharray="2 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="metric" tick={{ ...axisTick, fontSize: 8 }} axisLine={false} tickLine={false} interval={0} />
              <YAxis domain={[0, 100]} tick={axisTick} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: "hsl(var(--muted) / 0.5)" }}
                contentStyle={{ borderRadius: 2, border: "1px solid hsl(var(--border))", background: "hsl(var(--popover))", fontSize: 10, fontFamily: "var(--font-mono)" }}
              />
              <Bar dataKey="decisionTree" name="Decision Tree (demo)" fill="#5CB483" barSize={9} />
              <Bar dataKey="logisticRegression" name="Logistic Regression (demo)" fill="#4B9DCC" barSize={9} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="px-1 pt-2 font-mono text-[8px] uppercase leading-relaxed text-muted-foreground">
          Static demo values · not evaluation metrics
        </p>
      </div>
    </Card>
  );
}
