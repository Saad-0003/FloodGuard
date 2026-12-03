import { cn, RISK_COLORS } from "@/lib/utils";
import type { RiskLevel } from "@/lib/types";

const TEXT_COLORS: Record<RiskLevel, string> = {
  "Very Low": "text-signal-green border-signal-green/35 bg-signal-green/10",
  Low: "text-lime-400 border-lime-500/30 bg-lime-500/10",
  Moderate: "text-signal-amber border-signal-amber/35 bg-signal-amber/10",
  High: "text-signal-orange border-signal-orange/35 bg-signal-orange/10",
  "Very High": "text-signal-red border-signal-red/35 bg-signal-red/10",
};

export function RiskBadge({ risk, showDot = true, className }: { risk: RiskLevel; showDot?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-sm border px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-tech whitespace-nowrap", TEXT_COLORS[risk], className)}>
      {showDot && <span className="h-1.5 w-1.5 shrink-0" style={{ backgroundColor: RISK_COLORS[risk] }} aria-hidden="true" />}
      {risk}
    </span>
  );
}
