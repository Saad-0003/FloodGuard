import type { GeoJSONFeature, GeoJSONLayer } from "@/lib/types";
import { FOCUS_AREAS } from "@/data/focusAreas";

/** Build a small schematic hexagon around a centre point (demo overlay only). */
function zone(
  id: string,
  name: string,
  lon: number,
  lat: number,
  radius: number,
  properties: Record<string, string | number | boolean | null>,
): GeoJSONFeature {
  const ring: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i;
    ring.push([
      Number((lon + Math.cos(angle) * radius).toFixed(4)),
      Number((lat + Math.sin(angle) * radius * 0.72).toFixed(4)),
    ]);
  }
  ring.push([...ring[0]] as [number, number]);
  return {
    type: "Feature",
    id,
    properties: { name, ...properties },
    geometry: { type: "Polygon", coordinates: [ring] },
  };
}

export const SCHEMATIC_PROVINCE_BOUNDARIES: GeoJSONLayer = {
  id: "province-boundaries",
  name: "Schematic province boundaries",
  description: "Hand-drawn illustrative outlines for orientation only — not authoritative boundaries.",
  visible: true,
  color: "#334155",
  fillOpacity: 0.02,
  kind: "polygon",
  isDemo: true,
  features: [
    {
      type: "Feature",
      id: "province-punjab",
      properties: { name: "Punjab (schematic)" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [69.5, 30.2], [70.5, 29.6], [71.6, 29.4], [72.6, 29.7], [73.6, 30.1],
          [74.6, 30.5], [75.5, 31.1], [75.3, 32.6], [74.8, 33.7], [74.0, 34.4],
          [72.9, 34.5], [71.6, 34.2], [70.6, 33.8], [69.6, 33.1], [69.4, 31.9],
          [69.7, 31.0], [69.5, 30.2],
        ]],
      },
    },
    {
      type: "Feature",
      id: "province-sindh",
      properties: { name: "Sindh (schematic)" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [66.9, 24.1], [68.4, 23.9], [70.0, 24.6], [71.1, 25.6], [71.6, 27.0],
          [70.6, 28.1], [69.5, 28.5], [68.4, 28.3], [67.4, 27.4], [67.0, 26.4],
          [66.9, 24.1],
        ]],
      },
    },
    {
      type: "Feature",
      id: "province-kp",
      properties: { name: "Khyber Pakhtunkhwa (schematic)" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [69.4, 31.6], [70.5, 31.1], [71.6, 31.3], [72.6, 31.1], [73.5, 31.6],
          [74.0, 33.1], [73.4, 34.6], [72.0, 35.1], [70.5, 35.5], [69.5, 35.0],
          [69.3, 33.4], [69.4, 31.6],
        ]],
      },
    },
    {
      type: "Feature",
      id: "province-balochistan",
      properties: { name: "Balochistan (schematic)" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [61.4, 25.1], [62.1, 26.6], [63.6, 28.1], [65.1, 29.6], [66.6, 30.6],
          [68.5, 30.5], [69.6, 30.0], [70.1, 29.0], [70.5, 28.0], [69.4, 27.4],
          [67.5, 26.0], [66.0, 25.3], [64.0, 25.0], [61.4, 25.1],
        ]],
      },
    },
    {
      type: "Feature",
      id: "province-ict",
      properties: { name: "Islamabad Capital Territory (schematic)" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [72.95, 33.58], [73.25, 33.58], [73.25, 33.88], [72.95, 33.88], [72.95, 33.58],
        ]],
      },
    },
  ],
};

/** Hand-authored, schematic major-river lines for orientation. Not hydrological data. */
export const DEMO_RIVER_LAYER: GeoJSONLayer = {
  id: "rivers",
  name: "River network (DEMO)",
  description: "Schematic lines showing major river corridors — not surveyed river geometry.",
  visible: false,
  color: "#0ea5e9",
  fillOpacity: 0,
  kind: "line",
  isDemo: true,
  features: [
    {
      type: "Feature",
      id: "river-indus",
      properties: { name: "Indus corridor (schematic)" },
      geometry: {
        type: "LineString",
        coordinates: [
          [74.4, 35.6], [73.6, 34.3], [72.7, 33.6], [71.9, 32.8], [71.6, 31.7],
          [71.1, 30.6], [70.9, 29.9], [70.7, 29.1], [70.5, 28.4], [69.9, 27.8],
          [68.9, 27.7], [68.4, 27.5], [68.3, 26.8], [68.5, 26.0], [68.9, 25.4],
          [68.5, 24.8], [68.2, 24.3],
        ],
      },
    },
    {
      type: "Feature",
      id: "river-kabul",
      properties: { name: "Kabul river corridor (schematic)" },
      geometry: {
        type: "LineString",
        coordinates: [[71.2, 34.6], [71.5, 34.3], [71.98, 34.02], [72.4, 33.9], [72.9, 33.9]],
      },
    },
    {
      type: "Feature",
      id: "river-jhelum",
      properties: { name: "Jhelum corridor (schematic)" },
      geometry: {
        type: "LineString",
        coordinates: [[74.1, 34.3], [73.8, 33.5], [73.5, 32.8], [73.2, 32.0], [72.8, 31.5], [72.5, 31.0]],
      },
    },
    {
      type: "Feature",
      id: "river-chenab",
      properties: { name: "Chenab corridor (schematic)" },
      geometry: {
        type: "LineString",
        coordinates: [[75.6, 33.1], [75.0, 32.5], [74.3, 32.0], [73.8, 31.5], [73.2, 31.0], [72.5, 30.5], [71.6, 30.2]],
      },
    },
    {
      type: "Feature",
      id: "river-ravi",
      properties: { name: "Ravi corridor (schematic)" },
      geometry: {
        type: "LineString",
        coordinates: [[75.6, 32.6], [75.0, 32.0], [74.5, 31.7], [74.0, 31.5], [73.5, 31.3]],
      },
    },
    {
      type: "Feature",
      id: "river-sutlej",
      properties: { name: "Sutlej corridor (schematic)" },
      geometry: {
        type: "LineString",
        coordinates: [[76.1, 31.1], [75.5, 30.5], [74.8, 30.2], [74.0, 30.0]],
      },
    },
  ],
};

/** Illustrative susceptibility zones around demo focus areas. Not model output. */
export const DEMO_SUSCEPTIBILITY_ZONES: GeoJSONLayer = {
  id: "susceptibility",
  name: "Flood susceptibility heatmap (DEMO)",
  description: "Schematic zones around demo focus areas — illustrative, not a trained model output.",
  visible: false,
  color: "#f97316",
  fillOpacity: 0.18,
  kind: "polygon",
  isDemo: true,
  features: FOCUS_AREAS.filter((f) => f.demoSusceptibility >= 60).map((f) =>
    zone(
      `zone-${f.id}`,
      `${f.name} — demo susceptibility zone`,
      f.longitude,
      f.latitude,
      0.35 + f.demoSusceptibility / 400,
      { demoScore: f.demoSusceptibility, label: "DEMO zone" },
    ),
  ),
};

/** Illustrative historical extent shapes — authored, not observed satellite extents. */
export const DEMO_HISTORICAL_EXTENTS: GeoJSONLayer = {
  id: "historicalExtent",
  name: "Historical flood extent (DEMO)",
  description: "Hand-drawn illustrative corridor shapes, not measured historical flood footprints.",
  visible: false,
  color: "#7c3aed",
  fillOpacity: 0.14,
  kind: "polygon",
  isDemo: true,
  features: [
    {
      type: "Feature",
      id: "extent-2022-demo",
      properties: { name: "2022 event corridor (DEMO)", year: 2022, label: "Illustrative" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [70.4, 30.6], [71.6, 30.2], [72.4, 29.7], [71.9, 28.9], [71.1, 28.3],
          [70.6, 27.8], [69.8, 27.9], [68.9, 27.9], [68.6, 27.3], [68.8, 26.5],
          [68.5, 26.0], [67.9, 25.7], [68.6, 25.3], [69.3, 25.8], [70.2, 26.9],
          [70.9, 28.1], [71.4, 29.2], [70.4, 30.6],
        ]],
      },
    },
    {
      type: "Feature",
      id: "extent-2010-demo",
      properties: { name: "2010 event corridor (DEMO)", year: 2010, label: "Illustrative" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [70.9, 31.0], [71.4, 30.4], [71.0, 29.7], [70.8, 29.0], [70.4, 28.4],
          [69.6, 28.0], [68.7, 28.0], [68.3, 27.5], [68.5, 26.8], [68.2, 26.2],
          [67.7, 25.7], [68.4, 25.2], [69.1, 25.8], [69.9, 27.0], [70.3, 28.3],
          [70.7, 29.5], [70.5, 30.4], [70.9, 31.0],
        ]],
      },
    },
    {
      type: "Feature",
      id: "extent-2014-demo",
      properties: { name: "2014 event corridor (DEMO)", year: 2014, label: "Illustrative" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [73.7, 34.2], [74.2, 33.8], [73.8, 33.0], [73.4, 32.4], [72.9, 31.9],
          [72.4, 31.3], [71.8, 30.9], [71.4, 30.3], [71.0, 30.4], [71.5, 31.2],
          [72.1, 32.0], [72.8, 32.8], [73.2, 33.6], [73.7, 34.2],
        ]],
      },
    },
  ],
};

/** Point layers for exposure and buildings (illustrative values). */
export const DEMO_POPULATION_LAYER: GeoJSONLayer = {
  id: "population",
  name: "Population exposure (DEMO)",
  description: "Schematic circles sized by invented demo population figures.",
  visible: false,
  color: "#db2777",
  fillOpacity: 0.2,
  kind: "point",
  isDemo: true,
  features: FOCUS_AREAS.map((f) => ({
    type: "Feature" as const,
    id: `pop-${f.id}`,
    properties: {
      name: f.name,
      demoPopulation: f.population,
      label: "DEMO population estimate",
    },
    geometry: { type: "Point" as const, coordinates: [f.longitude, f.latitude] as [number, number] },
  })),
};

export const DEMO_BUILDINGS_LAYER: GeoJSONLayer = {
  id: "buildings",
  name: "Buildings (DEMO)",
  description: "Schematic markers sized by invented demo building counts.",
  visible: false,
  color: "#ca8a04",
  fillOpacity: 0.25,
  kind: "point",
  isDemo: true,
  features: FOCUS_AREAS.map((f) => ({
    type: "Feature" as const,
    id: `bld-${f.id}`,
    properties: {
      name: f.name,
      demoBuildings: f.buildings,
      label: "DEMO building count",
    },
    geometry: { type: "Point" as const, coordinates: [f.longitude + 0.08, f.latitude - 0.06] as [number, number] },
  })),
};

export const ALL_DEMO_LAYERS: GeoJSONLayer[] = [
  DEMO_SUSCEPTIBILITY_ZONES,
  DEMO_HISTORICAL_EXTENTS,
  DEMO_RIVER_LAYER,
  DEMO_POPULATION_LAYER,
  DEMO_BUILDINGS_LAYER,
];
