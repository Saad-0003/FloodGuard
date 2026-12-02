import { cn, RISK_COLORS, RISK_ORDER } from "@/lib/utils";
import type { RiskLevel } from "@/lib/types";

export function RiskLegend({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      {!compact && (
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Demo risk scale</p>
          <span className="text-[10px] text-muted-foreground">Illustrative</span>
        </div>
      )}
      <div className={cn("grid gap-1.5", compact ? "grid-cols-2" : "grid-cols-1")}>
        {RISK_ORDER.map((risk: RiskLevel) => (
          <div key={risk} className="flex items-center gap-2 text-xs text-foreground">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-white/70 dark:ring-slate-900/70"
              style={{ backgroundColor: RISK_COLORS[risk] }}
            />
            <span>{risk}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
