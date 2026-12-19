"use client";

import { Suspense } from "react";
import { PakistanMap } from "@/components/map/pakistan-map";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";

export default function RiskMapPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="map" className="m-3 h-[calc(100vh-7rem)] max-md:m-3 max-md:h-[56svh] max-md:min-h-[340px]" />}>
      <PakistanMap variant="full" />
    </Suspense>
  );
}
