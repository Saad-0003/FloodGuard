"use client";

import { ChevronRight } from "lucide-react";
import { getHistoricalEventMetrics } from "@/lib/historical-estimates";
import { cn, formatCompact } from "@/lib/utils";
import type { HistoricalEvent } from "@/lib/types";

export function HistoricalEventCard({
  event,
  onOpen,
  isArchive = false,
  selected = false,
}: {
  event: HistoricalEvent;
  onOpen: () => void;
  isArchive?: boolean;
  selected?: boolean;
}) {
  const metrics = getHistoricalEventMetrics(event, isArchive);

  const title = event.name.replace(/^Flood event — /, "").replace(` — ${event.year}`, "");
  const date = event.eventDateLabel ?? event.locationLabel ?? event.province;

  return (
    <button type="button" onClick={onOpen}
      className={cn(
        "group grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 rounded-lg py-4 text-left transition-colors hover:bg-surface-1 focus-visible:outline-offset-0 sm:px-2 lg:min-w-0 lg:py-3 lg:duration-150 xl:px-3",
        selected && "lg:bg-primary/10 lg:hover:bg-primary/15"
      )}>
      <span className="self-start text-base font-semibold tabular-nums tracking-tight text-primary">{event.year}</span>
      <span className="min-w-0 space-y-1 border-l pl-3">
        <span className="block break-words text-base font-semibold leading-6 group-hover:text-primary">{title}</span>
        {date !== title && <span className="block text-[13px] leading-5 text-muted-foreground">{date}</span>}
        <span className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] tabular-nums text-muted-foreground">
          <span><strong className="font-medium text-foreground">{metrics.affectedEstimated && "≈ "}{formatCompact(metrics.affectedPeople)}</strong> affected</span>
          <span><strong className="font-medium text-foreground">{metrics.housesEstimated && "≈ "}{formatCompact(metrics.housesDamaged)}</strong> houses damaged</span>
        </span>
      </span>
      <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground group-hover:text-primary lg:motion-safe:transition-transform lg:motion-safe:group-hover:translate-x-0.5" />
    </button>
  );
}
