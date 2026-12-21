"use client";

import { Building2, GraduationCap, HeartPulse } from "lucide-react";
import { Card } from "@/components/ui/card";
import { RiskBadge } from "@/components/common/risk-badge";
import { RISK_COLORS, formatNumber } from "@/lib/utils";
import type { PropertyExposure } from "@/lib/types";

export function ExposureCard({ exposure }: { exposure: PropertyExposure }) {
  return (
    <div className="space-y-4 lg:motion-safe:animate-soft-in lg:[&_.fg-label]:text-sm">
      <Card className="overflow-hidden">
        <div className="h-0.5 w-full" style={{ backgroundColor: RISK_COLORS[exposure.classification] }} />
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 max-md:flex-col max-md:gap-2 max-md:px-4 max-md:py-3.5">
          <div className="min-w-0">
            <p className="fg-label">Exposure classification</p>
            <p className="mt-1 truncate text-[15px] font-semibold tracking-tight text-foreground max-md:whitespace-normal max-md:break-words max-md:overflow-visible max-md:text-[16px]">
              {exposure.propertyCategory} · {exposure.buildingType}
            </p>
          </div>
          <RiskBadge risk={exposure.classification} className="lg:px-3 lg:py-1.5 lg:text-base lg:font-semibold" />
        </div>
        <div className="grid gap-px border-t border-border bg-border sm:grid-cols-3 lg:max-xl:grid-cols-2 lg:max-xl:[&>div:first-child]:col-span-2 max-md:grid-cols-2">
          <div className="bg-card px-5 py-4 max-md:col-span-2 max-md:px-4 max-md:py-3">
            <p className="fg-label">Location</p>
            <p className="mt-1 truncate text-[12px] lg:whitespace-normal lg:text-sm font-medium text-foreground max-md:whitespace-normal max-md:break-words max-md:overflow-visible max-md:text-[13px]">{exposure.locationName}</p>
          </div>
          <div className="bg-card px-5 py-4 max-md:px-4 max-md:py-3">
            <p className="fg-label"><span className="lg:hidden">Adjusted score</span><span className="hidden lg:inline">Input score</span></p>
            <p className="mt-1 text-[15px] lg:text-lg font-semibold tabular text-foreground max-md:text-[17px]" data-telemetry>{exposure.susceptibilityScore}/100</p>
          </div>
          <div className="bg-card px-5 py-4 max-md:px-4 max-md:py-3">
            <p className="fg-label">Input density</p>
            <p className="mt-1 text-[15px] lg:text-lg font-semibold tabular text-foreground max-md:text-[17px]" data-telemetry>{formatNumber(exposure.populationDensity)}/km²</p>
          </div>
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 max-md:grid-cols-2 max-md:gap-2">
        <Card className="p-4 max-md:min-w-0 max-md:p-3">
          <div className="flex items-center gap-2">
            <Building2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <p className="fg-label">Exposed buildings</p>
          </div>
          <p className="mt-2.5 text-[26px] lg:text-3xl font-semibold leading-none tracking-tight tabular text-foreground max-md:mt-2 max-md:text-[21px]" data-telemetry>{formatNumber(exposure.estimatedExposedBuildings)}</p>
          <p className="mt-2 text-[10px] lg:text-xs font-medium text-muted-foreground max-md:mt-1.5 max-md:text-[12px]">Illustrative estimate</p>
        </Card>
        <Card className="p-4 max-md:min-w-0 max-md:p-3">
          <div className="flex items-center gap-2">
            <HeartPulse className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <p className="fg-label">Exposed population</p>
          </div>
          <p className="mt-2.5 text-[26px] lg:text-3xl font-semibold leading-none tracking-tight tabular text-foreground max-md:mt-2 max-md:text-[21px]" data-telemetry>{formatNumber(exposure.estimatedExposedPopulation)}</p>
          <p className="mt-2 text-[10px] lg:text-xs font-medium text-muted-foreground max-md:mt-1.5 max-md:text-[12px]">Illustrative estimate</p>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="fg-panel-head"><p className="fg-label">Property information</p></div>
        <div className="grid grid-cols-2 gap-px bg-border sm:grid-cols-3 lg:max-xl:grid-cols-2">
          {[
            ["Floors", String(exposure.floors)],
            ["Construction", exposure.constructionMaterial],
            ["Nearby hospitals", String(exposure.nearbyHospitals)],
            ["Nearby schools", String(exposure.nearbySchools)],
            ["Building type", exposure.buildingType],
            ["Category", exposure.propertyCategory],
          ].map(([label, value]) => (
            <div key={label} className="bg-card px-4 py-3 max-md:px-3 max-md:py-2.5">
              <p className="text-[10px] lg:text-xs font-medium text-muted-foreground max-md:text-[12px]">{label}</p>
              <p className="mt-1 truncate text-[12px] lg:whitespace-normal lg:text-sm font-medium text-foreground max-md:whitespace-normal max-md:break-words max-md:overflow-visible max-md:text-[13px]" data-telemetry={label === "Floors" ? true : undefined}>{value}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="fg-panel-head">
          <p className="fg-label flex items-center gap-1.5"><GraduationCap className="h-3.5 w-3.5 text-muted-foreground" /> Critical services (demo counts)</p>
        </div>
        <div className="divide-y divide-border">
          <div className="flex items-center justify-between gap-3 px-5 py-3 max-md:px-4">
            <span className="text-[12px] text-muted-foreground max-md:text-[13px]">Hospitals within assessment area</span>
            <span className="text-[12px] font-medium tabular text-foreground max-md:text-[14px]" data-telemetry>{exposure.nearbyHospitals}</span>
          </div>
          <div className="flex items-center justify-between gap-3 px-5 py-3 max-md:px-4">
            <span className="text-[12px] text-muted-foreground max-md:text-[13px]">Schools within assessment area</span>
            <span className="text-[12px] font-medium tabular text-foreground max-md:text-[14px]" data-telemetry>{exposure.nearbySchools}</span>
          </div>
        </div>
        <p className="border-t border-border px-5 py-3 text-[11px] lg:text-[13px] leading-relaxed text-muted-foreground max-md:px-4 max-md:text-[12px]">
          {exposure.summary}
        </p>
      </Card>
    </div>
  );
}
