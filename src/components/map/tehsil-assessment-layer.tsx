"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleMarker, Popup } from "react-leaflet";
import { toast } from "sonner";
import { FLOOD_CLASS_COLORS, FLOOD_CLASS_LABELS, TEHSIL_LAYER_SCOPE_WARNING } from "@/data/modelInfo";
import { api } from "@/lib/api";
import type { TehsilSummariesResult, TehsilSummary } from "@/lib/types";

/**
 * Real Level 1 tehsil-assessment layer.
 * Colours one centroid per tehsil by the Decision Tree's predicted historical
 * flood-frequency class. Popups state the whole-tehsil scope warning.
 * In demo mode the mock adapter supplies clearly-mock tehsils.
 */
export function TehsilAssessmentLayer() {
  const router = useRouter();
  const [result, setResult] = useState<TehsilSummariesResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .getTehsilSummaries()
      .then((data) => {
        if (!cancelled) setResult(data);
      })
      .catch(() => {
        if (cancelled) return;
        setResult(null);
        toast.error("Level 1 tehsil layer unavailable", {
          description: "The backend is unreachable or still waking up. Map layers stay usable.",
        });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!result) return null;

  return (
    <>
      {result.tehsils.map((tehsil: TehsilSummary) => {
        const color = FLOOD_CLASS_COLORS[tehsil.predictedClass];
        const lat = tehsil.latitude;
        const lng = tehsil.longitude;
        return (
          <CircleMarker
            key={tehsil.tehsilCode}
            center={[lat, lng]}
            radius={5}
            pathOptions={{
              color: "#0d151b",
              weight: 1,
              fillColor: color,
              fillOpacity: 0.88,
            }}
          >
            <Popup>
              <div className="w-64 p-1 text-xs max-md:w-full max-md:p-0">
                <p className="font-semibold text-foreground max-md:break-words max-md:pr-10">{tehsil.tehsilName}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground max-md:break-words">
                  {tehsil.district} · {tehsil.province} · {tehsil.tehsilCode}
                </p>
                <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-foreground">
                  <span
                    className="inline-block h-2 w-2 shrink-0 rounded-sm"
                    style={{ backgroundColor: color }}
                    aria-hidden
                  />
                  {FLOOD_CLASS_LABELS[tehsil.predictedClass]}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Model score: <span className="tabular text-foreground">{tehsil.modelScoreHighFrequency.toFixed(4)}</span>
                </p>
                <p className="mt-1 text-[10px] text-muted-foreground">
                  {result.observationPeriod} · {result.modelName}
                  {result.isMock ? " · demo mock" : ""}
                </p>
                <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
                  {TEHSIL_LAYER_SCOPE_WARNING}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      `/ai-prediction?lat=${lat}&lng=${lng}&name=${encodeURIComponent(tehsil.tehsilName)}`,
                    )
                  }
                  className="mt-2 rounded-md bg-primary px-2 py-1 text-[11px] font-medium text-primary-foreground max-md:inline-flex max-md:min-h-11 max-md:w-full max-md:items-center max-md:justify-center max-md:px-3 max-md:text-[12px]"
                >
                  Assess this point
                </button>
              </div>
            </Popup>
          </CircleMarker>
        );
      })}
    </>
  );
}
