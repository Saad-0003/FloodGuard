import { cn, RISK_COLORS, RISK_ORDER } from "@/lib/utils";
import type { RiskLevel } from "@/lib/types";

export function RiskLegend({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      {!compact && (
        <div className="flex items-center justify-between">
          <p className="fg-label">Risk bands</p>
          <span className="font-mono text-[9px] text-muted-foreground">DEMO</span>
        </div>
      )}
      <div className={cn("grid gap-1", compact ? "grid-cols-2" : "grid-cols-1")}>
        {RISK_ORDER.map((risk: RiskLevel) => (
          <div key={risk} className="flex items-center gap-2 font-mono text-[10px] text-muted-foreground">
            <span className="h-2 w-2 shrink-0" style={{ backgroundColor: RISK_COLORS[risk] }} aria-hidden="true" />
            <span className="uppercase tracking-tight">{risk}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
