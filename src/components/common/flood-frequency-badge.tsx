import { FLOOD_FREQUENCY_CATEGORIES } from "@/data/modelInfo";
import { cn, RISK_COLORS } from "@/lib/utils";
import type { FloodFrequencyClass } from "@/lib/types";

/**
 * Two-state badge for the Level 1 tehsil-level classifier.
 * "Higher" uses the existing high-risk colour token; "Lower" is deliberately
 * neutral — lower observed flood frequency does not mean safe.
 */
export function FloodFrequencyBadge({
  predictedClass,
  className,
}: {
  predictedClass: FloodFrequencyClass;
  className?: string;
}) {
  const isHigher = predictedClass === 1;
  const dotColor = isHigher ? RISK_COLORS.High : "hsl(var(--muted-foreground))";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium leading-5 text-foreground",
        className,
      )}
      style={
        isHigher
          ? { borderColor: `${RISK_COLORS.High}55`, backgroundColor: `${RISK_COLORS.High}1A` }
          : { borderColor: "hsl(var(--line-strong))", backgroundColor: "hsl(var(--surface-3))" }
      }
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: dotColor }} aria-hidden="true" />
      {FLOOD_FREQUENCY_CATEGORIES[predictedClass]}
    </span>
  );
}
