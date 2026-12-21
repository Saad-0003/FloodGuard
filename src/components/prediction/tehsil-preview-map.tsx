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
      if (!bounds.isValid()) return;
      bounds.extend(point);
      const fit = () => {
        map.invalidateSize({ animate: false });
        map.fitBounds(bounds, { padding: [18, 18], maxZoom: 11, animate: false });
      };
      fit();
      const observer = new ResizeObserver(fit);
      observer.observe(map.getContainer());
      return () => observer.disconnect();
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
}

/** Small Leaflet preview highlighting the assessed tehsil polygon and query point. */
export function TehsilPreviewMap({
  geometry,
  latitude,
  longitude,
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
    <div className="fg-map-frame min-h-[220px] flex-1 overflow-hidden rounded-lg border">
      <MapContainer
        center={point}
        zoom={9}
        minZoom={3}
        maxZoom={18}
        scrollWheelZoom={false}
        zoomSnap={0.25}
        className="!absolute inset-0"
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
    </div>
  );
}
