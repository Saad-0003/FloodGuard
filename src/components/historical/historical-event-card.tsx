"use client";

import { ArrowUpRight, MapPin } from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatCompact } from "@/lib/utils";
import type { HistoricalEvent } from "@/lib/types";

export function HistoricalEventCard({ event, onOpen }: { event: HistoricalEvent; onOpen: () => void }) {
  return (
    <Card className="group flex h-full flex-col overflow-hidden transition-colors hover:border-signal-green/40">
      <div className="h-0.5 w-full" style={{ backgroundColor: event.color }} />
      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-mono text-lg font-medium leading-none text-foreground" data-telemetry>{event.year}</p>
            <p className="mt-1.5 text-[11px] font-semibold leading-snug text-foreground group-hover:text-signal-green">{event.name}</p>
            <p className="mt-1 flex items-center gap-1 font-mono text-[9px] uppercase text-muted-foreground"><MapPin className="h-2.5 w-2.5" /> {event.province}</p>
          </div>
          <span className="font-mono text-[8px] uppercase tracking-tech text-muted-foreground">SAMPLE</span>
        </div>
        <p className="mt-2.5 line-clamp-2 text-[10px] leading-relaxed text-muted-foreground">{event.description}</p>
        <div className="mt-3 grid grid-cols-2 gap-px bg-border">
          <div className="bg-card p-2">
            <p className="font-mono text-[8px] uppercase tracking-tech text-muted-foreground">Affected</p>
            <p className="mt-0.5 font-mono text-[11px] text-foreground" data-telemetry>{formatCompact(event.estimatedAffectedPeople)}</p>
          </div>
          <div className="bg-card p-2">
            <p className="font-mono text-[8px] uppercase tracking-tech text-muted-foreground">Houses</p>
            <p className="mt-0.5 font-mono text-[11px] text-foreground" data-telemetry>{formatCompact(event.estimatedHousesDamaged)}</p>
          </div>
        </div>
        <button type="button" onClick={onOpen} className="mt-3 flex items-center gap-1 font-mono text-[9px] uppercase tracking-tech text-signal-green hover:underline">
          Open record <ArrowUpRight className="h-3 w-3" />
        </button>
      </div>
    </Card>
  );
}
