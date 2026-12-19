import type { FloodFrequencyClass } from "@/lib/types";

/**
 * Verified facts about the real Level 1 tehsil-level Decision Tree model.
 * These numbers are the only model statistics shown anywhere in the UI.
 * Do not add invented figures here.
 */

export const MODEL_INFO = {
  name: "Decision Tree",
  level: "Level 1 · tehsil-level · historical",
  trainingTehsils: 442,
  predictorCount: 14,
  holdoutTehsils: 78,
  splitNote: "Earlier 364/78 split of the evaluation model (not the final 442-tehsil retrain); random, not geographic.",
  observationPeriod: "2022–2025",
  coverageTehsils: 520,
  coverageProvinces: ["Punjab", "Sindh", "Khyber Pakhtunkhwa", "Balochistan"],
} as const;

export const MODEL_TEST_METRICS = [
  { metric: "Accuracy", value: 84.62 },
  { metric: "Precision", value: 95.56 },
  { metric: "Recall", value: 81.13 },
  { metric: "F1", value: 87.76 },
  { metric: "ROC-AUC", value: 94.98 },
  { metric: "PR-AUC", value: 97.33 },
] as const;

export const FLOOD_FREQUENCY_CATEGORIES: Record<FloodFrequencyClass, string> = {
  0: "Lower observed flood frequency",
  1: "Higher observed flood frequency",
};

/** Two-state palette shared by the map layer, dashboard and report previews. */
export const FLOOD_CLASS_COLORS: Record<FloodFrequencyClass, string> = {
  0: "#4EAE8C",
  1: "#E8834A",
};

export const FLOOD_CLASS_LABELS: Record<FloodFrequencyClass, string> = {
  0: "Lower observed frequency",
  1: "Higher observed frequency",
};

export const TEHSIL_LAYER_SCOPE_WARNING =
  "This assessment represents the entire containing tehsil, not an individual property or exact GPS point. It uses historical flood-frequency labels and does not represent current flood conditions.";

export interface FeatureImportance {
  feature: string;
  label: string;
  importance: number;
}

/** Global feature importances of the shipped trained tree (all other 7 ≤ 0.016). */
export const FEATURE_IMPORTANCES: FeatureImportance[] = [
  { feature: "aspect_flat_percentage", label: "Flat aspect %", importance: 0.793 },
  { feature: "twi_mean", label: "Mean TWI", importance: 0.043 },
  { feature: "elevation_mean", label: "Mean elevation", importance: 0.035 },
  { feature: "curvature_mean", label: "Mean curvature", importance: 0.034 },
  { feature: "rainfall_frequency_10mm_mean", label: "Rainfall frequency (10 mm)", importance: 0.031 },
  { feature: "distance_drainage_mean", label: "Mean distance to drainage", importance: 0.026 },
  { feature: "distance_roads_mean", label: "Mean distance to roads", importance: 0.02 },
];

export const REMAINING_FEATURES_NOTE = "Other 7 features: slope_mean 0.016; six are exactly 0.000";

export const MODEL_METRICS_NOTE =
  "Held-out metrics are from an earlier 364/78 train-test split of the evaluation model — not a new evaluation of the final production model retrained on 442 tehsils. The split was a random tehsil-level holdout, not a geographic-block split.";

export const MODEL_ATTRIBUTION = {
  floodLabels: {
    title: "Flood labels (VIIRS flood extent, 2022–2025)",
    citation:
      "Umer, A. (2026). A Multi-Resolution Geospatial Dataset of Monsoon Flood Extent and Spatial Clustering for Pakistan (2022–2025), Version 1. Zenodo.",
    doi: "10.5281/zenodo.20100773",
    url: "https://doi.org/10.5281/zenodo.20100773",
  },
  rasterFeatures: {
    title: "Raster terrain and environmental features",
    citation: "Waleed, M. (2026). Pakistan geospatial raster feature dataset. Zenodo.",
    doi: "10.5281/zenodo.20200726",
    url: "https://doi.org/10.5281/zenodo.20200726",
  },
  note: "Refer to the original dataset records for licensing and attribution requirements.",
} as const;

export const MODEL_LIMITATIONS = [
  "Tehsil-level result — not property-level or point-level.",
  "Historical observed flood frequency (2022–2025), not real-time or current flooding.",
  "The model score is a Decision Tree class probability, not a calibrated real-world flood probability.",
  "442 training tehsils are in-sample for the final model; the 78-tehsil held-out metrics come from an earlier 364/78 split.",
  "The evaluation split was random, not geographic-block; adjacent tehsils may appear in different partitions.",
  "~43% of tehsils receive a score of exactly 1.0 and 313/520 are classed higher; the dataset has geographic and provincial class imbalance.",
  "aspect_flat_percentage carries ~79% of the tree's global feature importance; six of the 14 predictors are unused by the fitted tree.",
] as const;

const KNOWN_FEATURE_META: Record<string, { label: string; unit?: string }> = {
  aspect_flat_percentage: { label: "Flat aspect percentage", unit: "%" },
  rainfall_frequency_10mm_mean: { label: "Rainfall frequency (10 mm mean)", unit: "mm" },
  curvature_mean: { label: "Mean curvature", unit: "unitless" },
  distance_roads_mean: { label: "Mean distance to roads", unit: "m" },
  twi_mean: { label: "Mean topographic wetness index", unit: "unitless" },
  elevation_mean: { label: "Mean elevation", unit: "m" },
  ndvi_mean: { label: "Mean NDVI", unit: "unitless" },
};

function humanizeFeatureKey(key: string): string {
  const words = key.replace(/_/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function inferUnit(key: string): string | undefined {
  const lower = key.toLowerCase();
  if (lower.includes("elevation")) return "m";
  if (lower.includes("slope")) return "°";
  if (lower.includes("distance")) return "m";
  if (lower.includes("ndvi")) return "unitless";
  if (lower.includes("rainfall") && lower.includes("max")) return "mm";
  if (lower.includes("rainfall") && lower.includes("freq")) return "mm";
  return undefined;
}

export function getFeatureMeta(key: string): { label: string; unit?: string } {
  return KNOWN_FEATURE_META[key] ?? { label: humanizeFeatureKey(key), unit: inferUnit(key) };
}
