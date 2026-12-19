"use client";

import { MapPinOff, MapPinned, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MODEL_INFO } from "@/data/modelInfo";
import { formatCoordinatePair } from "@/lib/utils";
import type { OutsideCoverage } from "@/lib/types";

interface OutsideCoverageCardProps {
  outcome: OutsideCoverage;
  onPickAnother: () => void;
  onTrySample: () => void;
}

export function OutsideCoverageCard({ outcome, onPickAnother, onTrySample }: OutsideCoverageCardProps) {
  const { query } = outcome;

  return (
    <Card className="overflow-hidden">
      <div className="flex items-start gap-3 p-5 max-md:p-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-3 text-muted-foreground">
          <MapPinOff className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="fg-label">Outside coverage</p>
          <h2 className="mt-1 text-[16px] font-semibold tracking-tight text-foreground">
            This location is outside FloodGuard AI&apos;s current coverage.
          </h2>
          <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">{outcome.message}</p>
          {outcome.hint && (
            <p className="mt-2 text-[11px] font-medium text-signal-amber">{outcome.hint}</p>
          )}
          <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
            Coverage is {MODEL_INFO.coverageTehsils} tehsils across Punjab, Sindh, Khyber Pakhtunkhwa and
            Balochistan. Islamabad Capital Territory, Azad Jammu &amp; Kashmir and Gilgit-Baltistan are not yet
            covered, and neither is anywhere outside Pakistan.
          </p>

          <div className="mt-4 rounded-lg border border-border bg-surface-3 px-3 py-2">
            <p className="fg-label">Queried point</p>
            <p className="mt-0.5 font-mono text-[12px] text-foreground" data-telemetry>
              {formatCoordinatePair(query.latitude, query.longitude)}
            </p>
          </div>

          <div className="mt-4 flex flex-wrap gap-2 max-md:grid max-md:grid-cols-1">
            <Button variant="outline" size="sm" onClick={onPickAnother} className="max-md:w-full">
              <MapPinned className="h-3.5 w-3.5" /> Pick another location
            </Button>
            <Button variant="outline" size="sm" onClick={onTrySample} className="max-md:w-full">
              <Sparkles className="h-3.5 w-3.5" /> Try a sample location
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
