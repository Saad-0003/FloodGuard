"use client";

import { Building2, GraduationCap, HeartPulse } from "lucide-react";
import { Card } from "@/components/ui/card";
import { RiskBadge } from "@/components/common/risk-badge";
import { formatNumber } from "@/lib/utils";
import type { PropertyExposure } from "@/lib/types";

export function ExposureCard({ exposure }: { exposure: PropertyExposure }) {
  return (
    <div className="space-y-3">
      <Card className="overflow-hidden">
        <div className="h-0.5 w-full bg-signal-green" />
        <div className="fg-panel-head">
          <div className="min-w-0">
            <p className="fg-label">Exposure classification</p>
            <p className="mt-1 truncate text-[11px] font-medium text-foreground">{exposure.propertyCategory} · {exposure.buildingType}</p>
          </div>
          <RiskBadge risk={exposure.classification} />
        </div>
        <div className="grid gap-px bg-border sm:grid-cols-3">
          <div className="bg-card p-3">
            <p className="fg-label">Location</p>
            <p className="mt-1 truncate text-[11px] font-medium text-foreground">{exposure.locationName}</p>
          </div>
          <div className="bg-card p-3">
            <p className="fg-label">Adjusted score</p>
            <p className="mt-1 font-mono text-sm text-foreground" data-telemetry>{exposure.susceptibilityScore}/100</p>
          </div>
          <div className="bg-card p-3">
            <p className="fg-label">Input density</p>
            <p className="mt-1 font-mono text-sm text-foreground" data-telemetry>{formatNumber(exposure.populationDensity)}/km²</p>
          </div>
        </div>
      </Card>

      <div className="grid gap-px border border-border bg-border sm:grid-cols-2">
        <div className="bg-card p-3">
          <div className="flex items-center gap-2">
            <Building2 className="h-3.5 w-3.5 text-signal-amber" />
            <p className="fg-label">Exposed buildings</p>
          </div>
          <p className="mt-2 font-mono text-xl leading-none text-foreground" data-telemetry>{formatNumber(exposure.estimatedExposedBuildings)}</p>
          <p className="mt-1.5 font-mono text-[8px] uppercase text-muted-foreground">ILLUSTRATIVE ESTIMATE</p>
        </div>
        <div className="bg-card p-3">
          <div className="flex items-center gap-2">
            <HeartPulse className="h-3.5 w-3.5 text-signal-red" />
            <p className="fg-label">Exposed population</p>
          </div>
          <p className="mt-2 font-mono text-xl leading-none text-foreground" data-telemetry>{formatNumber(exposure.estimatedExposedPopulation)}</p>
          <p className="mt-1.5 font-mono text-[8px] uppercase text-muted-foreground">ILLUSTRATIVE ESTIMATE</p>
        </div>
      </div>

      <Card>
        <div className="fg-panel-head"><p className="fg-label">Property information</p></div>
        <div className="grid grid-cols-2 gap-px bg-border sm:grid-cols-3">
          {[
            ["Floors", String(exposure.floors)],
            ["Construction", exposure.constructionMaterial],
            ["Nearby hospitals", String(exposure.nearbyHospitals)],
            ["Nearby schools", String(exposure.nearbySchools)],
            ["Building type", exposure.buildingType],
            ["Category", exposure.propertyCategory],
          ].map(([label, value]) => (
            <div key={label} className="bg-card p-2.5">
              <p className="font-mono text-[8px] uppercase tracking-tech text-muted-foreground">{label}</p>
              <p className="mt-1 truncate text-[10px] font-medium text-foreground" data-telemetry={label === "Floors" ? true : undefined}>{value}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <div className="fg-panel-head">
          <p className="fg-label flex items-center gap-1.5"><GraduationCap className="h-3 w-3 text-signal-blue" /> Critical services (demo counts)</p>
        </div>
        <div className="divide-y divide-border">
          <div className="flex items-center justify-between px-3 py-2">
            <span className="text-[10px] text-muted-foreground">Hospitals within assessment area</span>
            <span className="font-mono text-[11px] text-foreground" data-telemetry>{exposure.nearbyHospitals}</span>
          </div>
          <div className="flex items-center justify-between px-3 py-2">
            <span className="text-[10px] text-muted-foreground">Schools within assessment area</span>
            <span className="font-mono text-[11px] text-foreground" data-telemetry>{exposure.nearbySchools}</span>
          </div>
        </div>
        <p className="border-t border-border px-3 py-2 font-mono text-[8px] uppercase leading-relaxed text-muted-foreground">
          {exposure.summary}
        </p>
      </Card>
    </div>
  );
}
