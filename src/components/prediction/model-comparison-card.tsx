"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "@/components/ui/card";
import { DEMO_MODEL_COMPARISON } from "@/data/mockPredictions";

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

export function ModelComparisonCard() {
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-2 pt-4">
        <p className="text-[13px] font-semibold tracking-tight text-foreground">Model comparison</p>
        <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-sm" style={{ backgroundColor: "#6FA9C9" }} /> Decision tree</span>
          <span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-sm" style={{ backgroundColor: "#8798A6" }} /> Logistic regression</span>
        </div>
      </div>
      <div className="px-3 pb-4 pt-1">
        <div className="h-[172px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={DEMO_MODEL_COMPARISON} margin={{ top: 4, right: 8, left: 0, bottom: 0 }} barGap={2}>
              <CartesianGrid strokeDasharray="2 4" vertical={false} stroke="hsl(var(--border))" strokeOpacity={0.6} />
              <XAxis dataKey="metric" tick={{ ...axisTick, fontSize: 9 }} axisLine={false} tickLine={false} interval={0} tickMargin={6} />
              <YAxis domain={[0, 100]} tick={axisTick} axisLine={false} tickLine={false} width={28} />
              <Tooltip cursor={{ fill: "hsl(var(--surface-3) / 0.55)" }} contentStyle={tooltipStyle} />
              <Bar dataKey="decisionTree" name="Decision Tree (demo)" fill="#6FA9C9" barSize={10} radius={[2, 2, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="logisticRegression" name="Logistic Regression (demo)" fill="#8798A6" barSize={10} radius={[2, 2, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="px-2 pt-2 text-[10px] leading-relaxed text-muted-foreground">
          Static demo values · not evaluation metrics
        </p>
      </div>
    </Card>
  );
}
