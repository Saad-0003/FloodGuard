"use client";

import { useEffect, useMemo } from "react";
import type { GeoJsonObject } from "geojson";
import L from "leaflet";
import { CircleMarker, GeoJSON, MapContainer, Popup, TileLayer, useMap } from "react-leaflet";
import { resolveTileProvider } from "@/lib/map-config";
import type { GeoJSONGeometry } from "@/lib/types";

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
}

/** Small Leaflet preview highlighting the assessed tehsil polygon and query point. */
export function TehsilPreviewMap({
  geometry,
  latitude,
  longitude,
  tehsilName,
}: TehsilPreviewMapProps) {
  const provider = useMemo(
    () => resolveTileProvider("standard", { cartoApiKey: "" }),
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
    <div className="relative h-[220px] w-full overflow-hidden rounded-lg border border-border">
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
      </MapContainer>
      <div className="pointer-events-none absolute left-2 top-2 z-[500] max-w-[calc(100%-1rem)] truncate rounded-md border border-border bg-surface-2/90 px-2 py-1 text-[10px] font-medium text-muted-foreground backdrop-blur-sm">
        Tehsil boundary (assessment area) · {tehsilName}
      </div>
    </div>
  );
}
