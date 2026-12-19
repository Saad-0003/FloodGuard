"use client";

import { useEffect, useState } from "react";
import { relativeTime } from "@/lib/utils";

interface RelativeTimeProps {
  value: string;
  className?: string;
}

/**
 * Hydration-safe relative timestamp. The server and first client render emit
 * a stable placeholder; the relative label is computed after mount so clock
 * boundaries can never cause a server/client text mismatch.
 */
export function RelativeTime({ value, className }: RelativeTimeProps) {
  const [label, setLabel] = useState<string | null>(null);

  useEffect(() => {
    setLabel(relativeTime(value));
  }, [value]);

  return (
    <span className={className} suppressHydrationWarning>
      {label ?? "\u00a0"}
    </span>
  );
}
