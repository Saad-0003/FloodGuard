"use client";

import { Building2, GraduationCap, HeartPulse } from "lucide-react";
import { Card } from "@/components/ui/card";
import { RiskBadge } from "@/components/common/risk-badge";
import { RISK_COLORS, formatNumber } from "@/lib/utils";
import type { PropertyExposure } from "@/lib/types";

export function ExposureCard({ exposure }: { exposure: PropertyExposure }) {
  return (
    <div className="space-y-4">
      <Card className="overflow-hidden">
        <div className="h-0.5 w-full" style={{ backgroundColor: RISK_COLORS[exposure.classification] }} />
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 max-sm:px-4 max-sm:py-3.5">
          <div className="min-w-0">
            <p className="fg-label">Exposure classification</p>
            <p className="mt-1 truncate text-[15px] font-semibold tracking-tight text-foreground max-sm:whitespace-normal max-sm:break-words max-sm:overflow-visible">
              {exposure.propertyCategory} · {exposure.buildingType}
            </p>
          </div>
          <RiskBadge risk={exposure.classification} />
        </div>
        <div className="grid gap-px border-t border-border bg-border sm:grid-cols-3">
          <div className="bg-card px-5 py-4 max-sm:px-4 max-sm:py-3.5">
            <p className="fg-label">Location</p>
            <p className="mt-1 truncate text-[12px] font-medium text-foreground max-sm:whitespace-normal max-sm:break-words max-sm:overflow-visible">{exposure.locationName}</p>
          </div>
          <div className="bg-card px-5 py-4 max-sm:px-4 max-sm:py-3.5">
            <p className="fg-label">Adjusted score</p>
            <p className="mt-1 text-[15px] font-semibold tabular text-foreground" data-telemetry>{exposure.susceptibilityScore}/100</p>
          </div>
          <div className="bg-card px-5 py-4 max-sm:px-4 max-sm:py-3.5">
            <p className="fg-label">Input density</p>
            <p className="mt-1 text-[15px] font-semibold tabular text-foreground" data-telemetry>{formatNumber(exposure.populationDensity)}/km²</p>
          </div>
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        <Card className="p-4">
          <div className="flex items-center gap-2">
            <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
            <p className="fg-label">Exposed buildings</p>
          </div>
          <p className="mt-2.5 text-[26px] font-semibold leading-none tracking-tight tabular text-foreground" data-telemetry>{formatNumber(exposure.estimatedExposedBuildings)}</p>
          <p className="mt-2 text-[10px] font-medium text-muted-foreground">Illustrative estimate</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2">
            <HeartPulse className="h-3.5 w-3.5 text-muted-foreground" />
            <p className="fg-label">Exposed population</p>
          </div>
          <p className="mt-2.5 text-[26px] font-semibold leading-none tracking-tight tabular text-foreground" data-telemetry>{formatNumber(exposure.estimatedExposedPopulation)}</p>
          <p className="mt-2 text-[10px] font-medium text-muted-foreground">Illustrative estimate</p>
        </Card>
      </div>

      <Card className="overflow-hidden">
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
            <div key={label} className="bg-card px-4 py-3 max-sm:px-3">
              <p className="text-[10px] font-medium text-muted-foreground">{label}</p>
              <p className="mt-1 truncate text-[12px] font-medium text-foreground max-sm:whitespace-normal max-sm:break-words max-sm:overflow-visible" data-telemetry={label === "Floors" ? true : undefined}>{value}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="fg-panel-head">
          <p className="fg-label flex items-center gap-1.5"><GraduationCap className="h-3.5 w-3.5 text-muted-foreground" /> Critical services (demo counts)</p>
        </div>
        <div className="divide-y divide-border">
          <div className="flex items-center justify-between gap-3 px-5 py-3 max-sm:px-4">
            <span className="text-[12px] text-muted-foreground">Hospitals within assessment area</span>
            <span className="text-[12px] font-medium tabular text-foreground" data-telemetry>{exposure.nearbyHospitals}</span>
          </div>
          <div className="flex items-center justify-between gap-3 px-5 py-3 max-sm:px-4">
            <span className="text-[12px] text-muted-foreground">Schools within assessment area</span>
            <span className="text-[12px] font-medium tabular text-foreground" data-telemetry>{exposure.nearbySchools}</span>
          </div>
        </div>
        <p className="border-t border-border px-5 py-3 text-[11px] leading-relaxed text-muted-foreground max-sm:px-4">
          {exposure.summary}
        </p>
      </Card>
    </div>
  );
}
