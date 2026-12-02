import { Suspense } from "react";
import { ExposureWorkspace } from "@/components/exposure/exposure-workspace";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";

export default function PropertyExposurePage() {
  return (
    <Suspense fallback={<div className="fg-page"><LoadingSkeleton variant="card" className="h-96" /></div>}>
      <ExposureWorkspace />
    </Suspense>
  );
}
