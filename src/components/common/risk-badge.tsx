import { cn, RISK_COLORS } from "@/lib/utils";
import type { RiskLevel } from "@/lib/types";

/**
 * Risk colour is meaning, not decoration: the swatch and the text both come
 * from the shared ramp so a band reads the same in map, chart and table.
 */
export function RiskBadge({ risk, showDot = true, className }: { risk: RiskLevel; showDot?: boolean; className?: string }) {
  const color = RISK_COLORS[risk];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium leading-5 text-foreground",
        className,
      )}
      style={{ borderColor: `${color}55`, backgroundColor: `${color}1A` }}
    >
      {showDot && <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />}
      {risk}
    </span>
  );
}
