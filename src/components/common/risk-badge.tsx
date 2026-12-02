import { cn, RISK_COLORS } from "@/lib/utils";
import type { RiskLevel } from "@/lib/types";

const TEXT_COLORS: Record<RiskLevel, string> = {
  "Very Low": "text-emerald-700 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-800",
  Low: "text-lime-700 bg-lime-50 border-lime-200 dark:bg-lime-950/40 dark:text-lime-200 dark:border-lime-800",
  Moderate: "text-amber-700 bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-800",
  High: "text-orange-700 bg-orange-50 border-orange-200 dark:bg-orange-950/40 dark:text-orange-200 dark:border-orange-800",
  "Very High": "text-red-700 bg-red-50 border-red-200 dark:bg-red-950/40 dark:text-red-200 dark:border-red-800",
};

export function RiskBadge({
  risk,
  showDot = true,
  className,
}: {
  risk: RiskLevel;
  showDot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        TEXT_COLORS[risk],
        className,
      )}
    >
      {showDot && (
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: RISK_COLORS[risk] }}
          aria-hidden="true"
        />
      )}
      {risk}
    </span>
  );
}
