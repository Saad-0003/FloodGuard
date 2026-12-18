"use client";

import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

type DemoDataBannerVariant = "default" | "model-output";

interface DemoDataBannerProps {
  compact?: boolean;
  className?: string;
  variant?: DemoDataBannerVariant;
  message?: string;
}

const DEFAULT_MESSAGES: Record<DemoDataBannerVariant, string> = {
  default: "Illustrative demo data — not live measurements, official risk rankings or model predictions.",
  "model-output":
    "Demo data — simulated tehsil-level result from the local mock adapter, not a real model prediction.",
};

/** Prominent, reusable disclosure that all values in the workspace are demo data. */
export function DemoDataBanner({
  compact = false,
  className,
  variant = "default",
  message = DEFAULT_MESSAGES[variant],
}: DemoDataBannerProps) {
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100",
        compact ? "px-3 py-2 text-xs" : "px-4 py-3 text-sm",
        className,
      )}
      role="note"
    >
      <AlertTriangle className={cn("mt-0.5 shrink-0", compact ? "h-3.5 w-3.5" : "h-4 w-4")} />
      <p className="leading-relaxed">
        <span className="font-semibold">DEMO.</span> {message}
      </p>
    </div>
  );
}
