import { Suspense } from "react";
import { HistoricalWorkspace } from "@/components/historical/historical-workspace";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";

export default function HistoricalFloodsPage() {
  return (
    <Suspense fallback={<div className="fg-page"><LoadingSkeleton variant="card" className="h-96" /></div>}>
      <HistoricalWorkspace />
    </Suspense>
  );
}
