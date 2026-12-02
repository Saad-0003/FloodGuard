import type { LucideIcon } from "lucide-react";
import { ArrowUpRight } from "lucide-react";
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
  brand: "bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-200",
  amber: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-200",
  rose: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-200",
  sky: "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-200",
};

export function StatCard({ title, value, subtitle, icon: Icon, tone = "brand", trend, className }: StatCardProps) {
  return (
    <Card className={cn("group relative overflow-hidden p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">{value}</p>
          <p className="mt-1.5 text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", TONES[tone])}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {trend && (
        <div className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-brand-700 dark:text-brand-300">
          <ArrowUpRight className="h-3 w-3" /> {trend}
        </div>
      )}
    </Card>
  );
}
