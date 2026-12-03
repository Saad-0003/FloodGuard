import { cn, RISK_COLORS, RISK_ORDER } from "@/lib/utils";
import type { RiskLevel } from "@/lib/types";

export function RiskLegend({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn("space-y-2.5", className)}>
      {!compact && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] font-medium text-muted-foreground">Risk bands</p>
          <span className="rounded-md border border-border bg-surface-3 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
            Demo
          </span>
        </div>
      )}
      <div className={cn("grid gap-1.5", compact ? "grid-cols-2" : "grid-cols-1")}>
        {RISK_ORDER.map((risk: RiskLevel) => (
          <div key={risk} className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <span
              className="h-2 w-2 shrink-0 rounded-sm"
              style={{ backgroundColor: RISK_COLORS[risk] }}
              aria-hidden="true"
            />
            <span className="truncate">{risk}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
