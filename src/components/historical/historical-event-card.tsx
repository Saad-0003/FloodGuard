"use client";

import { ArrowUpRight, MapPin, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  ESTIMATE_NOTE,
  formatEstimatedCompact,
  getHistoricalEventMetrics,
} from "@/lib/historical-estimates";
import { cn, formatCompact } from "@/lib/utils";
import type { HistoricalEvent } from "@/lib/types";

export function HistoricalEventCard({
  event,
  onOpen,
  isArchive = false,
}: {
  event: HistoricalEvent;
  onOpen: () => void;
  isArchive?: boolean;
}) {
  const metrics = getHistoricalEventMetrics(event, isArchive);

  return (
    <Card className="group flex h-full flex-col overflow-hidden transition-colors hover:border-line-strong max-md:h-auto">
      <div className="h-0.5 w-full bg-primary/60 max-md:hidden" />
      <div className="flex flex-1 flex-col p-4 max-md:p-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 max-md:flex max-md:flex-1 max-md:flex-wrap max-md:items-baseline max-md:gap-x-2">
            <p className="text-[20px] font-semibold leading-none tracking-tight tabular text-foreground max-md:order-1 max-md:text-[14px]" data-telemetry>{event.year}</p>
            <p className="mt-2 text-[13px] font-semibold leading-snug text-foreground max-md:order-3 max-md:mt-0.5 max-md:w-full max-md:truncate max-md:text-[13px] max-md:leading-tight">{event.name}</p>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground max-md:order-2 max-md:mt-0 max-md:min-w-0 max-md:flex-1 max-md:truncate">
              <MapPin className="h-3 w-3 shrink-0 max-md:hidden" />
              <span className="truncate">{event.locationLabel ?? event.province}</span>
            </p>
          </div>
          <span
            className={cn(
              "inline-flex shrink-0 items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium",
              isArchive
                ? "border-primary/25 bg-primary/10 text-primary"
                : "border-border bg-surface-3 text-muted-foreground",
            )}
          >
            {isArchive && <ShieldCheck className="h-2.5 w-2.5" />}
            {isArchive ? "Archive" : "Sample"}
          </span>
        </div>
        <p className="mt-3 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground max-md:hidden">{event.description}</p>
        <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border max-md:mt-1.5 max-md:flex max-md:items-center max-md:gap-4 max-md:overflow-visible max-md:rounded-none max-md:border-0 max-md:bg-transparent">
          <div className="bg-surface-2 px-3 py-2 max-md:flex max-md:items-baseline max-md:gap-1 max-md:bg-transparent max-md:p-0">
            <p className="text-[10px] font-medium text-muted-foreground">Affected</p>
            <p
              className="mt-0.5 text-[12px] font-semibold tabular text-foreground max-md:mt-0"
              data-telemetry
              title={metrics.affectedEstimated ? ESTIMATE_NOTE : undefined}
            >
              {metrics.affectedEstimated
                ? formatEstimatedCompact(metrics.affectedPeople)
                : formatCompact(metrics.affectedPeople)}
            </p>
          </div>
          <div className="bg-surface-2 px-3 py-2 max-md:flex max-md:items-baseline max-md:gap-1 max-md:bg-transparent max-md:p-0">
            <p className="text-[10px] font-medium text-muted-foreground">Houses</p>
            <p
              className="mt-0.5 text-[12px] font-semibold tabular text-foreground max-md:mt-0"
              data-telemetry
              title={metrics.housesEstimated ? ESTIMATE_NOTE : undefined}
            >
              {metrics.housesEstimated
                ? formatEstimatedCompact(metrics.housesDamaged)
                : formatCompact(metrics.housesDamaged)}
            </p>
          </div>
        </div>
        <button type="button" onClick={onOpen} className="mt-auto flex items-center gap-1 pt-3 text-[11px] font-medium text-primary hover:underline max-md:mt-1 max-md:min-h-0 max-md:w-full max-md:items-center max-md:justify-between max-md:border-t max-md:border-border max-md:pt-1 max-md:text-[12px]">
          Open record <ArrowUpRight className="h-3 w-3 max-md:h-3.5 max-md:w-3.5" />
        </button>
      </div>
    </Card>
  );
}
