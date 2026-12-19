import type { MapStyle } from "@/lib/types";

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

const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors';
const TOPO_ATTRIBUTION = `${OSM_ATTRIBUTION} &copy; <a href="https://opentopomap.org" target="_blank" rel="noreferrer">OpenTopoMap</a>`;

/**
 * Low-volume demo basemaps. No tile prefetching or bulk downloading is used —
 * Leaflet requests only the tiles currently visible in the viewport.
 */
export const TILE_PROVIDERS: Record<MapStyle, TileProvider> = {
  standard: {
    id: "osm-standard",
    label: "Standard (OpenStreetMap)",
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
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
  const customUrl = process.env.NEXT_PUBLIC_MAP_TILE_URL?.trim();
  const customAttribution = process.env.NEXT_PUBLIC_MAP_ATTRIBUTION?.trim();

  const provider = { ...TILE_PROVIDERS[normalizeMapStyle(style)] };

  if (customUrl) {
    provider.url = customUrl;
    provider.attribution = customAttribution || OSM_ATTRIBUTION;
    provider.subdomains = undefined;
  }

  return provider;
}

export const MAP_STYLE_LABELS: Record<MapStyle, string> = {
  standard: "Standard",
  terrain: "Terrain",
};
