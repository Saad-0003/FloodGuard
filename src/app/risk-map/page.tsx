"use client";

import { Suspense } from "react";
import { PakistanMap } from "@/components/map/pakistan-map";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";

export default function RiskMapPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="map" className="m-3 h-[calc(100vh-7rem)] max-sm:m-2 max-sm:h-[calc(100dvh-6.5rem)]" />}>
      <PakistanMap variant="full" />
    </Suspense>
  );
}
