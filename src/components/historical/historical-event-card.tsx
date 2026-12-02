"use client";

import { ArrowUpRight, CalendarDays, MapPin, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCompact } from "@/lib/utils";
import type { HistoricalEvent } from "@/lib/types";

export function HistoricalEventCard({ event, onOpen }: { event: HistoricalEvent; onOpen: () => void }) {
  return (
    <Card className="group flex h-full flex-col overflow-hidden transition-shadow hover:shadow-float">
      <div className="h-1.5 w-full" style={{ backgroundColor: event.color }} />
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-semibold tracking-tight" style={{ color: event.color }}>{event.year}</span>
              <Badge variant="outline" className="text-[10px]">SAMPLE</Badge>
            </div>
            <CardTitle className="mt-2 text-sm leading-snug">{event.name}</CardTitle>
            <CardDescription className="mt-1 flex items-center gap-1.5 text-[11px]"><MapPin className="h-3 w-3" /> {event.province}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">{event.description}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-lg bg-muted/50 p-2.5">
            <p className="flex items-center gap-1 text-[10px] text-muted-foreground"><Users className="h-3 w-3" /> Affected people</p>
            <p className="mt-1 text-sm font-semibold">{formatCompact(event.estimatedAffectedPeople)}</p>
          </div>
          <div className="rounded-lg bg-muted/50 p-2.5">
            <p className="flex items-center gap-1 text-[10px] text-muted-foreground"><CalendarDays className="h-3 w-3" /> Houses damaged</p>
            <p className="mt-1 text-sm font-semibold">{formatCompact(event.estimatedHousesDamaged)}</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" className="mt-auto justify-start px-0 pt-4 text-xs text-brand-700 hover:bg-transparent hover:text-brand-800 dark:text-brand-300" onClick={onOpen}>
          View event details <ArrowUpRight className="h-3.5 w-3.5" />
        </Button>
      </CardContent>
    </Card>
  );
}
