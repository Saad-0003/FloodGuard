"use client";

import { Suspense } from "react";
import { PakistanMap } from "@/components/map/pakistan-map";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";

export default function RiskMapPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="map" className="m-3 h-[calc(100vh-7rem)]" />}>
      <PakistanMap variant="full" />
    </Suspense>
  );
}
