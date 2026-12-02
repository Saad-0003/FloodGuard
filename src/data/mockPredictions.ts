import type {
  FeatureContribution,
  ModelComparison,
  PredictionInputs,
  RiskPrediction,
} from "@/lib/types";
import { clamp, riskFromScore } from "@/lib/utils";

/**
 * DEMO PREDICTION ENGINE — a deterministic, hand-written heuristic used ONLY
 * to populate the interface. This is NOT a trained model, NOT a Decision Tree
 * and NOT Logistic Regression. No real predictions are made here.
 */
export function buildDemoPrediction(inputs: PredictionInputs): RiskPrediction {
  const rainFactor = clamp(inputs.rainfall3d * 0.9 + inputs.rainfall7d * 0.35, 0, 38);
  const riverFactor = clamp(34 - inputs.distanceFromRiver * 2.1, 0, 30);
  const terrainFactor = clamp(30 - inputs.elevation * 0.035 + inputs.slope * 0.8, 0, 22);
  const flowFactor = clamp(inputs.flowAccumulation * 0.06, 0, 14);
  const densityFactor = clamp(inputs.populationDensity / 900, 0, 10);
  const coverBonus: Record<string, number> = {
    Urban: 6,
    Agriculture: 4,
    "Barren land": 1,
    Forest: 0,
    Water: 8,
  };

  const raw =
    rainFactor +
    riverFactor +
    terrainFactor +
    flowFactor +
    densityFactor +
    (coverBonus[inputs.landCover] ?? 2);

  const score = Math.round(clamp(raw, 5, 96));
  const predictedClass = riskFromScore(score);
  const dtClass = riskFromScore(clamp(score + 4, 5, 96));
  const lrClass = riskFromScore(clamp(score - 3, 5, 96));

  const contributions: FeatureContribution[] = [
    { feature: "3-day rainfall", contribution: Number(rainFactor.toFixed(1)), detail: "Demo weighting — short-duration rainfall" },
    { feature: "Distance from river", contribution: Number(riverFactor.toFixed(1)), detail: "Demo weighting — proximity to corridor" },
    { feature: "Elevation & slope", contribution: Number(terrainFactor.toFixed(1)), detail: "Demo weighting — terrain proxy" },
    { feature: "Flow accumulation", contribution: Number(flowFactor.toFixed(1)), detail: "Demo weighting — drainage proxy" },
    { feature: "Population density", contribution: Number(densityFactor.toFixed(1)), detail: "Demo weighting — exposure proxy" },
  ].sort((a, b) => b.contribution - a.contribution);

  return {
    id: `demo-pred-${Date.now()}`,
    locationName: `Demo analysis @ ${inputs.latitude.toFixed(3)}, ${inputs.longitude.toFixed(3)}`,
    latitude: inputs.latitude,
    longitude: inputs.longitude,
    predictedClass,
    susceptibilityScore: score,
    models: [
      {
        model: "Decision Tree",
        predictedClass: dtClass,
        confidence: Number(clamp(0.64 + score / 400, 0.6, 0.92).toFixed(2)),
        demoNote: "Illustrative placeholder — no trained tree model is connected.",
      },
      {
        model: "Logistic Regression",
        predictedClass: lrClass,
        confidence: Number(clamp(0.58 + score / 420, 0.6, 0.9).toFixed(2)),
        demoNote: "Illustrative placeholder — no trained regression model is connected.",
      },
    ],
    featureContributions: contributions,
    decisionRule:
      "DEMO RULE: IF 3-day rainfall is high AND distance from river is low AND elevation is low, THEN assign a higher demo susceptibility band.",
    environmentalSummary: `Demo inputs describe a ${inputs.landCover.toLowerCase()} setting at ${inputs.elevation} m elevation with ${inputs.rainfall7d} mm of 7-day rainfall. These values were supplied in the form; they are not live sensor readings.`,
    isDemo: true,
    createdAt: new Date().toISOString(),
  };
}

export const DEMO_MODEL_COMPARISON: ModelComparison[] = [
  { metric: "Demo score", decisionTree: 72, logisticRegression: 68 },
  { metric: "Rainfall weight", decisionTree: 82, logisticRegression: 74 },
  { metric: "River proximity", decisionTree: 66, logisticRegression: 79 },
  { metric: "Terrain weight", decisionTree: 58, logisticRegression: 63 },
];

export const SAMPLE_PREDICTION_INPUTS: PredictionInputs = {
  latitude: 27.7052,
  longitude: 68.8574,
  elevation: 45,
  slope: 2.4,
  rainfall3d: 92,
  rainfall7d: 188,
  distanceFromRiver: 1.2,
  flowAccumulation: 420,
  landCover: "Agriculture",
  populationDensity: 5400,
};

/** Pre-computed demo results used on the dashboard's recent analyses list. */
export const RECENT_DEMO_PREDICTIONS = [
  { id: "p-1", name: "Sukkur corridor", score: 86, risk: "Very High" as const, time: "2026-12-02T08:14:00Z" },
  { id: "p-2", name: "Nowshera confluence", score: 77, risk: "High" as const, time: "2026-12-01T16:42:00Z" },
  { id: "p-3", name: "Dera Ghazi Khan", score: 83, risk: "Very High" as const, time: "2026-11-30T11:05:00Z" },
  { id: "p-4", name: "Hyderabad", score: 81, risk: "High" as const, time: "2026-11-29T09:27:00Z" },
  { id: "p-5", name: "Quetta basin", score: 21, risk: "Low" as const, time: "2026-11-28T14:50:00Z" },
];
