import { Suspense } from "react";
import { PredictionWorkspace } from "@/components/prediction/prediction-workspace";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";

export default function AiPredictionPage() {
  return (
    <Suspense fallback={<div className="fg-page"><LoadingSkeleton variant="card" className="h-96" /></div>}>
      <PredictionWorkspace />
    </Suspense>
  );
}
