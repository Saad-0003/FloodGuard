import type { MapStyle } from "@/lib/types";
import { CUSTOM_MAP_ATTRIBUTION, CUSTOM_MAP_TILE_URL } from "@/lib/env";

export const PAKISTAN_CENTER: [number, number] = [30.3753, 69.3451];
export const DEFAULT_MAP_ZOOM = 5;
export const DEFAULT_MAP_STYLE: MapStyle = "standard";

export interface TileProvider {
  id: string;
  label: string;
  url: string;
  attribution: string;
  maxZoom: number;
  subdomains?: string | string[];
  demoProvider: boolean;
}

/** Shared basemap tiles and attribution strings used across map views. */
export const OSM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const OSM_ATTRIBUTION_HTML =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';
export const ESRI_SATELLITE_TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
export const ESRI_ATTRIBUTION_HTML =
  'Tiles &copy; <a href="https://www.esri.com/" target="_blank" rel="noopener noreferrer">Esri</a> &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community';

const OSM_ATTRIBUTION = OSM_ATTRIBUTION_HTML;
const TOPO_ATTRIBUTION = `${OSM_ATTRIBUTION} &copy; <a href="https://opentopomap.org" target="_blank" rel="noopener noreferrer">OpenTopoMap</a>`;

/**
 * Low-volume demo basemaps. No tile prefetching or bulk downloading is used —
 * Leaflet requests only the tiles currently visible in the viewport.
 */
export const TILE_PROVIDERS: Record<MapStyle, TileProvider> = {
  standard: {
    id: "osm-standard",
    label: "Standard (OpenStreetMap)",
    url: OSM_TILE_URL,
    attribution: OSM_ATTRIBUTION,
    maxZoom: 19,
    demoProvider: true,
  },
  terrain: {
    id: "opentopomap",
    label: "Terrain (OpenTopoMap)",
    url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    attribution: TOPO_ATTRIBUTION,
    maxZoom: 17,
    subdomains: "abc",
    demoProvider: true,
  },
};

export const MAP_STYLES = Object.keys(TILE_PROVIDERS) as MapStyle[];

/** Coerce unknown or retired saved styles back to the default basemap. */
export function normalizeMapStyle(style: unknown): MapStyle {
  return style === "standard" || style === "terrain" ? style : DEFAULT_MAP_STYLE;
}

/**
 * Resolve the effective tile provider. Environment variables allow a project
 * owner to point the demo at another provider.
 */
export function resolveTileProvider(style: MapStyle): TileProvider {
  const provider = { ...TILE_PROVIDERS[normalizeMapStyle(style)] };

  if (CUSTOM_MAP_TILE_URL) {
    provider.url = CUSTOM_MAP_TILE_URL;
    provider.attribution = CUSTOM_MAP_ATTRIBUTION || OSM_ATTRIBUTION;
    provider.subdomains = undefined;
  }

  return provider;
}

export const MAP_STYLE_LABELS: Record<MapStyle, string> = {
  standard: "Standard",
  terrain: "Terrain",
};
