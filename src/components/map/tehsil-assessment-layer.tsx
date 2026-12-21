"use client";

import { useEffect, useState } from "react";
import L from "leaflet";
import { GeoJSON, useMap } from "react-leaflet";
import type { GeoJsonObject } from "geojson";
import { toast } from "sonner";
import { FLOOD_CLASS_COLORS as colors, FLOOD_CLASS_LABELS } from "@/data/modelInfo";
import { api } from "@/lib/api";
import type { TehsilSummariesResult, TehsilSummary } from "@/lib/types";

export type MapAssessment = { point: TehsilSummary; period: string; mock: boolean };

export function TehsilAssessmentLayer({ selected, onSelect, summaries, desktop, visible }: {
  desktop: boolean;
  visible: boolean;
  summaries?: TehsilSummariesResult | null;
  selected?: TehsilSummary;
  onSelect: (value: MapAssessment) => void;
}) {
  const map = useMap();
  const [shape, setShape] = useState<GeoJsonObject>();
  const [fetched, setResult] = useState<TehsilSummariesResult | null>(null);

  const result = summaries === undefined ? fetched : summaries;
  useEffect(() => {
    if (summaries !== undefined) return;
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
  }, [summaries]);


  useEffect(() => {
    if (!result || !visible) return;
    let cancelled = false;
    let group: L.MarkerClusterGroup | undefined;
    void import("leaflet.markercluster").then(() => {
      if (cancelled) return;
      const higher = new Set<L.Marker>();
      group = L.markerClusterGroup({
        animate: !matchMedia("(prefers-reduced-motion: reduce)").matches,
        showCoverageOnHover: false,
        // Give the larger national aggregates enough room at fractional zoom.
        maxClusterRadius: desktop ? zoom => zoom <= 5 ? 94 : zoom === 6 ? 78 : 58 : 54,
        disableClusteringAtZoom: 9,
        iconCreateFunction(cluster) {
          const members = cluster.getAllChildMarkers();
          const count = members.length;
          const high = members.filter(m => higher.has(m)).length;
          const size = desktop ? Math.min(44, 31 + Math.sqrt(count)) : Math.min(48, 28 + Math.sqrt(count) * 2);
          const label = (desktop ? count + " tehsils, " : "") + high + " higher, " + (count - high) + " lower";
          return L.divIcon({
            className: "atlas-cluster",
            iconSize: [size, size],
            html: `<span ${desktop ? 'role="img"' : ''} title="${label}" aria-label="${label}" style="background:conic-gradient(${colors[1]} ${100 * high / count}%,${colors[0]} 0)"><b>${count}</b></span>`,
          });
        },
      });
      const markers = result.tehsils.map(point => {
        const color = colors[point.predictedClass];
        const marker = L.marker([point.latitude, point.longitude], {
          title: point.tehsilName + " · " + FLOOD_CLASS_LABELS[point.predictedClass],
          icon: L.divIcon({ className: "atlas-point", iconSize: [24, 24], html: `<span style="background:${color}"></span>` }),
        });
        if (point.predictedClass === 1) higher.add(marker);
        marker.on("click", () => {
          onSelect({point, period: result.observationPeriod, mock: Boolean(result.isMock)});
          map.panTo(marker.getLatLng(), {animate: !matchMedia("(prefers-reduced-motion: reduce)").matches});
        });
        return marker;
      });
      group.addLayers(markers);
      map.addLayer(group);
    });
    return () => {
      cancelled = true;
      if (group) map.removeLayer(group);
    };
  }, [map, result, onSelect, desktop, visible]);

  useEffect(() => {
    setShape(undefined);
    if (!selected) return;
    let active = true;
    void api.getTehsilGeometry(selected.tehsilCode).then(feature => {
      if (active) setShape(feature as unknown as GeoJsonObject);
    }).catch(() => { if (active) toast.info("Boundary unavailable for this tehsil."); });
    return () => { active = false; };
  }, [selected]);

  return selected && shape ? <GeoJSON key={selected.tehsilCode} data={shape} interactive={false}
    style={{color: colors[selected.predictedClass], weight: 3, fillOpacity: 0.25}} /> : null;
}
