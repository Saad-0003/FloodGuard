"use client";

import { Building2, HeartPulse, GraduationCap, ArrowRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { DemoDataBanner } from "@/components/common/demo-data-banner";
import { RiskBadge } from "@/components/common/risk-badge";
import { formatNumber } from "@/lib/utils";
import type { PropertyExposure } from "@/lib/types";

export function ExposureCard({ exposure }: { exposure: PropertyExposure }) {
  return (
    <div className="space-y-4">
      <DemoDataBanner compact message="Exposure figures come from a simple front-end calculation using your inputs — not cadastral, census or field survey data." />

      <Card className="overflow-hidden border-brand-200 dark:border-brand-800">
        <div className="h-1 w-full bg-gradient-to-r from-emerald-500 via-amber-500 to-red-500" />
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Demo exposure classification</p>
              <CardTitle className="mt-1.5 text-xl">{exposure.locationName}</CardTitle>
              <CardDescription className="mt-1 text-xs">{exposure.propertyCategory} · {exposure.buildingType}</CardDescription>
            </div>
            <RiskBadge risk={exposure.classification} />
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Illustrative adjusted score</span>
            <span className="font-semibold">{exposure.susceptibilityScore}/100</span>
          </div>
          <Progress className="mt-2" value={exposure.susceptibilityScore} />
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        <Card>
          <CardContent className="flex items-start gap-3 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-200"><Building2 className="h-4 w-4" /></div>
            <div>
              <p className="text-[11px] text-muted-foreground">Estimated exposed buildings</p>
              <p className="mt-1 text-lg font-semibold">{formatNumber(exposure.estimatedExposedBuildings)}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-start gap-3 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-200"><ArrowRight className="h-4 w-4" /></div>
            <div>
              <p className="text-[11px] text-muted-foreground">Estimated exposed population</p>
              <p className="mt-1 text-lg font-semibold">{formatNumber(exposure.estimatedExposedPopulation)}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">Property information summary</CardTitle></CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs sm:grid-cols-3">
            {[
              ["Floors", String(exposure.floors)],
              ["Construction", exposure.constructionMaterial],
              ["Population density", `${formatNumber(exposure.populationDensity)} /km²`],
              ["Input susceptibility", `${exposure.susceptibilityScore}/100`],
              ["Nearby hospitals", String(exposure.nearbyHospitals)],
              ["Nearby schools", String(exposure.nearbySchools)],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="mt-0.5 font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">Nearby services (demo counts)</CardTitle></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-lg border border-border p-3">
            <HeartPulse className="h-4 w-4 text-rose-600" />
            <div><p className="text-lg font-semibold">{exposure.nearbyHospitals}</p><p className="text-[11px] text-muted-foreground">Hospitals entered by user</p></div>
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-border p-3">
            <GraduationCap className="h-4 w-4 text-sky-600" />
            <div><p className="text-lg font-semibold">{exposure.nearbySchools}</p><p className="text-[11px] text-muted-foreground">Schools entered by user</p></div>
          </div>
          <p className="text-[10px] leading-relaxed text-muted-foreground sm:col-span-2">{exposure.summary}</p>
        </CardContent>
      </Card>
    </div>
  );
}
