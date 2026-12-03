import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: LucideIcon;
  tone?: "brand" | "amber" | "rose" | "sky";
  trend?: string;
  className?: string;
}

const TONES = {
  brand: "text-signal-green",
  amber: "text-signal-amber",
  rose: "text-signal-red",
  sky: "text-signal-blue",
};

/** Compact telemetry block: label, instrument readout, context line. */
export function StatCard({ title, value, subtitle, icon: Icon, tone = "brand", trend, className }: StatCardProps) {
  return (
    <Card className={cn("relative overflow-hidden p-3", className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="fg-label leading-snug">{title}</p>
        <Icon className={cn("h-3.5 w-3.5 shrink-0 opacity-80", TONES[tone])} />
      </div>
      <p className="mt-2 font-mono text-lg font-medium leading-none tracking-tight text-foreground" data-telemetry>{value}</p>
      <div className="mt-2 flex items-center justify-between gap-2 border-t border-border pt-1.5">
        <p className="text-[10px] leading-snug text-muted-foreground">{subtitle}</p>
        {trend && <span className="shrink-0 font-mono text-[9px] uppercase text-signal-green">{trend}</span>}
      </div>
    </Card>
  );
}
