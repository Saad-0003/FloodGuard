import type { MapStyle } from "@/lib/types";

export const PAKISTAN_CENTER: [number, number] = [30.3753, 69.3451];
export const DEFAULT_MAP_ZOOM = 5;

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
const CARTO_ATTRIBUTION = `${OSM_ATTRIBUTION} &copy; <a href="https://carto.com/attributions" target="_blank" rel="noreferrer">CARTO</a>`;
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
  dark: {
    id: "carto-dark",
    label: "Dark (CARTO Dark Matter)",
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png",
    attribution: CARTO_ATTRIBUTION,
    maxZoom: 20,
    subdomains: "abcd",
    demoProvider: true,
  },
};

/**
 * Resolve the effective tile provider. Environment variables allow a project
 * owner to point the demo at another provider (for example CARTO with a key).
 */
export function resolveTileProvider(
  style: MapStyle,
  options: { cartoApiKey?: string } = {},
): TileProvider {
  const customUrl = process.env.NEXT_PUBLIC_MAP_TILE_URL?.trim();
  const customAttribution = process.env.NEXT_PUBLIC_MAP_ATTRIBUTION?.trim();
  const key = options.cartoApiKey?.trim() || process.env.NEXT_PUBLIC_CARTO_API_KEY?.trim();

  const provider = { ...TILE_PROVIDERS[style] };

  if (style !== "standard" && key && provider.url.includes("cartocdn.com")) {
    provider.url = `${provider.url}?api_key=${encodeURIComponent(key)}`;
  }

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
  dark: "Dark",
};
