"use client";

import { Suspense } from "react";
import { PakistanMap } from "@/components/map/pakistan-map";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";

export default function RiskMapPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="map" className="fg-risk-map-fill m-3 h-[calc(100vh-7rem)] max-md:m-0 max-md:h-auto max-md:rounded-none" />}>
      <PakistanMap variant="full" />
    </Suspense>
  );
}
