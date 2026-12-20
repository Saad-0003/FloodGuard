import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: LucideIcon;
  /** `risk` is the only tone that carries meaning; everything else stays neutral. */
  tone?: "brand" | "amber" | "rose" | "sky" | "risk";
  trend?: string;
  className?: string;
}

/**
 * One cell of the KPI strip. The page supplies the shared panel and the
 * hairline dividers so four readouts read as a single instrument, not four cards.
 */
export function StatCard({ title, value, subtitle, icon: Icon, tone = "brand", trend, className }: StatCardProps) {
  const riskTone = tone === "rose" || tone === "risk";

  return (
    <div className={cn("flex min-w-0 flex-col justify-between gap-2 px-5 py-3 max-md:gap-1 max-md:px-3 max-md:py-2", className)}>
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[11px] font-medium text-muted-foreground max-md:text-[12px] max-md:leading-tight">{title}</p>
        <Icon className={cn("h-3.5 w-3.5 shrink-0 max-md:h-3.5 max-md:w-3.5", riskTone ? "text-risk-veryhigh" : "text-muted-foreground/70")} />
      </div>
      <p className="text-[24px] font-semibold leading-none tracking-tight tabular text-foreground max-md:text-[20px]">{value}</p>
      <div className="flex items-center justify-between gap-2 max-md:hidden">
        <p className="truncate text-[11px] leading-snug text-muted-foreground max-md:whitespace-normal">{subtitle}</p>
        {trend && <span className="shrink-0 text-[10px] font-medium text-muted-foreground/80">{trend}</span>}
      </div>
    </div>
  );
}
