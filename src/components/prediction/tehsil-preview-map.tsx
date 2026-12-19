"use client";

import { useEffect, useMemo } from "react";
import type { GeoJsonObject } from "geojson";
import L from "leaflet";
import { CircleMarker, GeoJSON, MapContainer, Popup, TileLayer, useMap } from "react-leaflet";
import { resolveTileProvider } from "@/lib/map-config";
import type { GeoJSONGeometry } from "@/lib/types";
import { cn } from "@/lib/utils";

function InvalidateSizeOnResize({ isExpanded }: { isExpanded: boolean }) {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    const observer = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    observer.observe(container);
    const raf = window.requestAnimationFrame(() => map.invalidateSize({ animate: false }));
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(raf);
    };
  }, [map]);

  useEffect(() => {
    // Re-measure once the 200ms height transition settles so tiles and overlays fill the new box.
    const timeout = window.setTimeout(() => map.invalidateSize({ animate: false }), 220);
    const raf = window.requestAnimationFrame(() => map.invalidateSize({ animate: false }));
    return () => {
      window.clearTimeout(timeout);
      window.cancelAnimationFrame(raf);
    };
  }, [map, isExpanded]);

  return null;
}

function FitToGeometry({
  data,
  point,
}: {
  data: GeoJsonObject;
  point: [number, number];
}) {
  const map = useMap();

  useEffect(() => {
    try {
      const bounds = L.geoJSON(data).getBounds();
      if (bounds.isValid()) {
        bounds.extend(point);
        map.fitBounds(bounds, { padding: [18, 18], maxZoom: 11 });
      }
    } catch {
      // Geometry preview is best-effort only.
    }
  }, [map, data, point]);

  return null;
}

interface TehsilPreviewMapProps {
  geometry: GeoJSONGeometry;
  latitude: number;
  longitude: number;
  tehsilName: string;
  isExpanded?: boolean;
}

/** Small Leaflet preview highlighting the assessed tehsil polygon and query point. */
export function TehsilPreviewMap({
  geometry,
  latitude,
  longitude,
  tehsilName,
  isExpanded = false,
}: TehsilPreviewMapProps) {
  const provider = useMemo(
    () => resolveTileProvider("standard"),
    [],
  );
  const data = useMemo(
    () =>
      ({
        type: "Feature",
        properties: {},
        geometry,
      }) as unknown as GeoJsonObject,
    [geometry],
  );
  const point = useMemo<[number, number]>(() => [latitude, longitude], [latitude, longitude]);

  return (
    <div
      className={cn(
        "fg-map-frame relative w-full overflow-hidden rounded-lg border border-border transition-[height] duration-200 ease-out",
        isExpanded ? "h-[440px] max-h-[70vh] max-md:h-[min(440px,60dvh)] max-md:max-h-[70dvh] max-md:min-h-[260px]" : "h-[220px]",
      )}
    >
      <MapContainer
        center={point}
        zoom={9}
        minZoom={3}
        maxZoom={18}
        scrollWheelZoom={false}
        className="h-full w-full"
      >
        <TileLayer
          url={provider.url}
          attribution={provider.attribution}
          maxZoom={provider.maxZoom}
          subdomains={provider.subdomains ?? "abc"}
          detectRetina={false}
        />
        <GeoJSON
          data={data}
          style={() => ({
            color: "#6FA9C9",
            weight: 2,
            fillColor: "#6FA9C9",
            fillOpacity: 0.18,
          })}
        />
        <CircleMarker
          center={point}
          radius={5}
          pathOptions={{ color: "#ffffff", weight: 2, fillColor: "#E8834A", fillOpacity: 1 }}
        >
          <Popup>Queried point</Popup>
        </CircleMarker>
        <FitToGeometry data={data} point={point} />
        <InvalidateSizeOnResize isExpanded={isExpanded} />
      </MapContainer>
      <div className="pointer-events-none absolute left-2 top-2 z-[500] max-w-[calc(100%-1rem)] truncate rounded-md border border-border bg-surface-2/90 px-2 py-1 text-[10px] font-medium text-muted-foreground backdrop-blur-sm max-md:right-2 max-md:w-auto">
        Tehsil boundary (assessment area) · {tehsilName}
      </div>
    </div>
  );
}
