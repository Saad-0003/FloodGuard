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
  splitNote: "Evaluated on 78 held-out tehsils; random (not geographic) split.",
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

export interface FeatureImportance {
  feature: string;
  label: string;
  importance: number;
}

/** Global feature importances of the final trained tree (all other 7 ≈ 0). */
export const FEATURE_IMPORTANCES: FeatureImportance[] = [
  { feature: "aspect_flat_percentage", label: "Flat aspect %", importance: 0.769 },
  { feature: "rainfall_frequency_10mm_mean", label: "Rainfall frequency (10 mm)", importance: 0.059 },
  { feature: "curvature_mean", label: "Mean curvature", importance: 0.044 },
  { feature: "distance_roads_mean", label: "Mean distance to roads", importance: 0.044 },
  { feature: "twi_mean", label: "Mean TWI", importance: 0.032 },
  { feature: "elevation_mean", label: "Mean elevation", importance: 0.031 },
  { feature: "ndvi_mean", label: "Mean NDVI", importance: 0.021 },
];

export const REMAINING_FEATURES_NOTE = "All other 7 features ≈ 0";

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
