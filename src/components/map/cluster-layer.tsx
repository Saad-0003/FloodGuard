"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import { useMap } from "react-leaflet";
import { RISK_COLORS } from "@/lib/utils";
import type { FocusArea, Location } from "@/lib/types";

interface ClusterLayerProps {
  desktop: boolean;
  items: Array<Location | FocusArea>;
  selectedId: string | null;
  onSelect: (item: Location | FocusArea) => void;
}

/** Optional marker clustering for dense demo point sets. Cleans up listeners on unmount. */
export function ClusterLayer({ desktop, items, selectedId, onSelect }: ClusterLayerProps) {
  const map = useMap();
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;

  useEffect(() => {
    let cancelled = false;
    let group: L.MarkerClusterGroup | null = null;

    void import("leaflet.markercluster").then(() => {
      if (cancelled) return;
      group = L.markerClusterGroup({
        showCoverageOnHover: false,
        spiderfyOnMaxZoom: true,
        maxClusterRadius: 48,
        disableClusteringAtZoom: 9,
        // Neutral counts must not imply a risk band for mixed groups.
        ...(desktop && {
          animate: !matchMedia("(prefers-reduced-motion: reduce)").matches,
          iconCreateFunction(cluster: L.MarkerCluster) {
            const count = cluster.getChildCount();
            return L.divIcon({
              className: "",
              iconSize: [34, 34],
              html: `<span role="img" aria-label="${count} demo locations" class="grid size-full place-items-center rounded-lg border-2 border-primary bg-card text-sm font-semibold text-foreground shadow-sm">${count}</span>`,
            });
          },
        }),
      });

      items.forEach((item) => {
        const icon = L.divIcon({
          className: "",
          html: `<div class="fg-marker fg-marker--focus${selectedId === item.id ? " fg-marker--selected" : ""}" style="background:${RISK_COLORS[item.demoRisk]}">${item.demoSusceptibility}</div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });
        const marker = L.marker([item.latitude, item.longitude], {
          icon,
          ...(desktop && { title: item.name + " (demo)" }),
        });
        marker.bindPopup(
          `<div style="padding:10px 12px;font-family:inherit"><strong style="font-size:13px">${item.name}</strong><br/><span style="font-size:11px;color:#A4B4BC">${item.province}</span><br/><span style="font-size:11px;margin-top:6px;display:inline-block">Demo score ${item.demoSusceptibility}/100 · ${item.demoRisk}</span></div>`,
        );
        marker.on("click", () => selectRef.current(item));
        group?.addLayer(marker);
      });

      map.addLayer(group);
    });

    return () => {
      cancelled = true;
      if (group) {
        map.removeLayer(group);
        group.clearLayers();
      }
    };
  }, [map, items, selectedId, desktop]);

  return null;
}
