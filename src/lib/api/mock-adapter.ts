import { DEMO_LOCATIONS } from "@/data/locations";
import { FOCUS_AREAS } from "@/data/focusAreas";
import { HISTORICAL_EVENTS } from "@/data/historicalEvents";
import { DEMO_REPORTS } from "@/data/mockReports";
import { MOCK_TEHSILS } from "@/data/mockTehsils";
import {
  FEATURE_IMPORTANCES,
  FLOOD_FREQUENCY_CATEGORIES,
  MODEL_ATTRIBUTION,
  MODEL_INFO,
  MODEL_LIMITATIONS,
  MODEL_METRICS_NOTE,
  MODEL_TEST_METRICS,
} from "@/data/modelInfo";
import type {
  AssessmentOutcome,
  AssessmentRequest,
  BackendHealth,
  FloodAssessment,
  FloodFrequencyClass,
  GeoJSONFeature,
  ModelInfoResult,
  OutsideCoverage,
  PropertyExposure,
  RiskReport,
  TehsilLocation,
  TehsilSummariesResult,
  TehsilSummary,
} from "@/lib/types";
import { ApiError } from "@/lib/types";
import type {
  FloodGuardApi,
  PropertyExposureRequest,
  ReportRequest,
} from "@/lib/api/client";
import { clamp, riskFromScore } from "@/lib/utils";

const delay = (ms = 260) => new Promise((resolve) => setTimeout(resolve, ms));

type CoveredProvince = TehsilLocation["province"];

interface BoundingBox {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

const inBox = (lat: number, lng: number, box: BoundingBox) =>
  lat >= box.minLat && lat <= box.maxLat && lng >= box.minLng && lng <= box.maxLng;

const PAKISTAN_BOUNDS: BoundingBox = { minLat: 23, maxLat: 37.5, minLng: 60, maxLng: 77.5 };

/** Areas inside Pakistan that are not covered by the Level 1 model. */
const ICT_BOX: BoundingBox = { minLat: 33.45, maxLat: 33.95, minLng: 72.75, maxLng: 73.4 };
const AJK_BOX: BoundingBox = { minLat: 33.0, maxLat: 34.8, minLng: 73.4, maxLng: 75.3 };
const GB_BOX: BoundingBox = { minLat: 34.8, maxLat: 37.5, minLng: 72.5, maxLng: 77.5 };

/** Coarse demo coverage boxes for the four covered provinces. */
const PROVINCE_BOXES: Array<{ province: CoveredProvince; box: BoundingBox }> = [
  { province: "Sindh", box: { minLat: 23.5, maxLat: 28.5, minLng: 66.5, maxLng: 71.3 } },
  { province: "Punjab", box: { minLat: 27.5, maxLat: 34.1, minLng: 69.4, maxLng: 75.3 } },
  { province: "Khyber Pakhtunkhwa", box: { minLat: 31.0, maxLat: 35.5, minLng: 69.2, maxLng: 74.5 } },
  { province: "Balochistan", box: { minLat: 24.8, maxLat: 32.5, minLng: 60.0, maxLng: 70.5 } },
];

function detectCoveredProvince(lat: number, lng: number): CoveredProvince | null {
  if (!inBox(lat, lng, PAKISTAN_BOUNDS)) return null;
  if (inBox(lat, lng, ICT_BOX) || inBox(lat, lng, AJK_BOX) || inBox(lat, lng, GB_BOX)) return null;
  return PROVINCE_BOXES.find((entry) => inBox(lat, lng, entry.box))?.province ?? null;
}

function outsideCoverageMessage(lat: number, lng: number): string {
  if (!inBox(lat, lng, PAKISTAN_BOUNDS)) {
    return "This point is outside Pakistan and is not covered by the current model.";
  }
  if (inBox(lat, lng, ICT_BOX)) {
    return "This point is in Islamabad Capital Territory, which is not covered by the current model.";
  }
  if (inBox(lat, lng, AJK_BOX)) {
    return "This point is in Azad Jammu & Kashmir, which is not covered by the current model.";
  }
  if (inBox(lat, lng, GB_BOX)) {
    return "This point is in Gilgit-Baltistan, which is not covered by the current model.";
  }
  return "This point is outside the covered provinces (Punjab, Sindh, Khyber Pakhtunkhwa and Balochistan).";
}

/** Stable pseudo-random value in [0, 1) derived from the queried point. */
function deterministicUnit(lat: number, lng: number): number {
  const raw = Math.sin(lat * 12.9898 + lng * 78.233) * 43758.5453;
  return raw - Math.floor(raw);
}

function buildMockAssessment(req: AssessmentRequest): FloodAssessment {
  const province = detectCoveredProvince(req.latitude, req.longitude) as CoveredProvince;
  const candidates = MOCK_TEHSILS.filter((tehsil) => tehsil.province === province);
  const pool = candidates.length > 0 ? candidates : MOCK_TEHSILS;
  const nearest = pool.reduce((best, tehsil) => {
    const distance =
      (tehsil.latitude - req.latitude) ** 2 + (tehsil.longitude - req.longitude) ** 2;
    const bestDistance =
      (best.latitude - req.latitude) ** 2 + (best.longitude - req.longitude) ** 2;
    return distance < bestDistance ? tehsil : best;
  });

  const modelScore =
    Math.round(clamp(nearest.baseScore + (deterministicUnit(req.latitude, req.longitude) - 0.5) * 0.16, 0.03, 0.97) * 100) / 100;
  const predictedClass: FloodFrequencyClass = modelScore >= 0.5 ? 1 : 0;

  return {
    status: "success",
    assessmentLevel: "tehsil",
    location: {
      tehsilCode: nearest.tehsilCode,
      tehsilName: nearest.tehsilName,
      district: nearest.district,
      province: nearest.province,
    },
    prediction: {
      predictedClass,
      predictedCategory: FLOOD_FREQUENCY_CATEGORIES[predictedClass],
      modelScoreHighFrequency: modelScore,
      scoreInterpretation:
        predictedClass === 1
          ? "The model score is on the high-frequency side of 0.5, so the Decision Tree classifies this tehsil as higher observed flood frequency."
          : "The model score is on the low-frequency side of 0.5, so the Decision Tree classifies this tehsil as lower observed flood frequency.",
    },
    scopeWarning:
      "This result describes the entire tehsil, not a property or exact point. It reflects historical observed flood frequency (2022–2025), not real-time or current flooding.",
    query: { latitude: req.latitude, longitude: req.longitude },
    meta: {
      observationPeriod: MODEL_INFO.observationPeriod,
      modelName: "Decision Tree (Level 1 · tehsil-level historical)",
      isMock: true,
      requestId: `mock-assess-${Date.now()}`,
    },
  };
}

/**
 * Frontend-only demo adapter. Every result is explicitly flagged as demo data.
 * Replace this adapter with the Flask API adapter when the backend is available.
 */
export const mockApi: FloodGuardApi = {
  async listLocations() {
    await delay(120);
    return DEMO_LOCATIONS;
  },
  async listFocusAreas() {
    await delay(120);
    return FOCUS_AREAS;
  },
  async listHistoricalEvents() {
    await delay(120);
    return HISTORICAL_EVENTS;
  },
  async listReports() {
    await delay(120);
    return DEMO_REPORTS;
  },
  async assess(req: AssessmentRequest): Promise<AssessmentOutcome> {
    await delay(700);
    if (detectCoveredProvince(req.latitude, req.longitude) === null) {
      const outside: OutsideCoverage = {
        status: "outside_coverage",
        message: outsideCoverageMessage(req.latitude, req.longitude),
        query: { latitude: req.latitude, longitude: req.longitude },
      };
      return outside;
    }
    return buildMockAssessment(req);
  },
  async assessExposure(input: PropertyExposureRequest): Promise<PropertyExposure> {
    await delay(450);
    const location = DEMO_LOCATIONS.find((l) => l.id === input.locationId);
    const materialFactor: Record<string, number> = {
      "Reinforced concrete": 0.78,
      "Brick / masonry": 1,
      Timber: 1.22,
      "Mud / katcha": 1.38,
    };
    const typeFactor: Record<string, number> = {
      Residential: 1,
      Commercial: 0.86,
      Industrial: 0.7,
      "Public building": 1.1,
    };
    const score = clamp(
      Math.round(
        input.susceptibilityScore *
          (materialFactor[input.constructionMaterial] ?? 1) *
          (typeFactor[input.propertyCategory] ?? 1) +
          input.floors * 1.5,
      ),
      3,
      98,
    );
    const baseBuildings = location?.buildings ?? 24000;
    const exposedBuildings = Math.round(baseBuildings * (score / 100) * 0.18);
    const exposedPopulation = Math.round(
      (location?.population ?? 320000) * (score / 100) * 0.12 + input.populationDensity * 0.4,
    );
    return {
      id: `demo-exposure-${Date.now()}`,
      locationName: location?.name ?? "Custom demo location",
      propertyCategory: input.propertyCategory,
      buildingType: input.buildingType,
      floors: input.floors,
      constructionMaterial: input.constructionMaterial,
      populationDensity: input.populationDensity,
      susceptibilityScore: input.susceptibilityScore,
      nearbyHospitals: input.nearbyHospitals,
      nearbySchools: input.nearbySchools,
      estimatedExposedBuildings: exposedBuildings,
      estimatedExposedPopulation: exposedPopulation,
      classification: riskFromScore(score),
      summary:
        "Illustrative demo calculation from user-provided inputs. No cadastral, census or sensor data was used.",
      isDemo: true,
    };
  },
  async generateReport(input: ReportRequest) {
    await delay(600);
    return {
      id: `rpt-demo-${Date.now()}`,
      title: `${input.locationName} — generated demo brief`,
      province: input.province as RiskReport["province"],
      district: input.district,
      locationName: input.locationName,
      generatedAt: new Date().toISOString(),
      status: "Ready",
      sections: input.sections as RiskReport["sections"],
      demoPrediction: "High",
      demoScore: 72,
    };
  },
  async getHealth(): Promise<BackendHealth> {
    await delay(60);
    return {
      status: "ok",
      modelLoaded: true,
      tehsilCount: 0,
      isMock: true,
    };
  },
  async getModelInfo(): Promise<ModelInfoResult> {
    await delay(80);
    const metric = (name: string) =>
      (MODEL_TEST_METRICS.find((entry) => entry.metric === name)?.value ?? 0) / 100;
    const provinceCounts = new Map<CoveredProvince, number>();
    for (const tehsil of MOCK_TEHSILS) {
      provinceCounts.set(tehsil.province, (provinceCounts.get(tehsil.province) ?? 0) + 1);
    }
    return {
      isMock: true,
      modelName: `${MODEL_INFO.name} (Level 1 demo mock)`,
      assessmentLevel: "tehsil",
      assessmentLevelLabel: "Tehsil-level",
      observationPeriod: MODEL_INFO.observationPeriod,
      trainingRecords: MODEL_INFO.trainingTehsils,
      testRecords: MODEL_INFO.holdoutTehsils,
      predictorCount: MODEL_INFO.predictorCount,
      predictors: [],
      featureImportance: FEATURE_IMPORTANCES.map((entry) => ({
        feature: entry.feature,
        importance: entry.importance,
      })),
      testMetrics: {
        accuracy: metric("Accuracy"),
        precision: metric("Precision"),
        recall: metric("Recall"),
        f1: metric("F1"),
        rocAuc: metric("ROC-AUC"),
        prAuc: metric("PR-AUC"),
      },
      testMetricsNote: MODEL_METRICS_NOTE,
      coverage: {
        provinces: (Object.keys(provinceCounts) as CoveredProvince[]).map((province) => ({
          name: province,
          tehsilCount: provinceCounts.get(province) ?? 0,
        })),
        tehsilCount: MOCK_TEHSILS.length,
        excludedAreas: [
          "Islamabad Capital Territory",
          "Azad Jammu & Kashmir",
          "Gilgit-Baltistan",
          "Anywhere outside Pakistan",
        ],
      },
      attribution: {
        floodLabels: { ...MODEL_ATTRIBUTION.floodLabels },
        rasterFeatures: { ...MODEL_ATTRIBUTION.rasterFeatures },
        note: MODEL_ATTRIBUTION.note,
      },
      limitations: [...MODEL_LIMITATIONS],
    };
  },
  async getTehsilSummaries(): Promise<TehsilSummariesResult> {
    await delay(120);
    const tehsils: TehsilSummary[] = MOCK_TEHSILS.map((tehsil) => {
      const predictedClass: FloodFrequencyClass = tehsil.baseScore >= 0.5 ? 1 : 0;
      return {
        tehsilCode: tehsil.tehsilCode,
        tehsilName: tehsil.tehsilName,
        district: tehsil.district,
        province: tehsil.province,
        latitude: tehsil.latitude,
        longitude: tehsil.longitude,
        predictedClass,
        predictedCategory: FLOOD_FREQUENCY_CATEGORIES[predictedClass],
        modelScoreHighFrequency: tehsil.baseScore,
      };
    });
    return {
      tehsils,
      count: tehsils.length,
      isMock: true,
      observationPeriod: MODEL_INFO.observationPeriod,
      modelName: `${MODEL_INFO.name} (Level 1 demo mock)`,
      assessmentLevel: "tehsil",
      includedGeometry: false,
    };
  },
  async getTehsilGeometry(tehsilCode: string): Promise<GeoJSONFeature> {
    await delay(80);
    const tehsil = MOCK_TEHSILS.find((entry) => entry.tehsilCode === tehsilCode);
    if (!tehsil) {
      throw new ApiError("NOT_FOUND", "Mock tehsil code not found.", 404);
    }
    const delta = 0.12;
    const west = tehsil.longitude - delta;
    const east = tehsil.longitude + delta;
    const south = tehsil.latitude - delta;
    const north = tehsil.latitude + delta;
    return {
      type: "Feature",
      id: tehsil.tehsilCode,
      properties: {
        tehsil_code: tehsil.tehsilCode,
        tehsil_name: tehsil.tehsilName,
        district: tehsil.district,
        province: tehsil.province,
        assessment_level: "tehsil",
        is_mock: true,
        note: "Clearly-mock demo square — not a real tehsil boundary.",
      },
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [west, south],
            [east, south],
            [east, north],
            [west, north],
            [west, south],
          ],
        ],
      },
    };
  },
};
