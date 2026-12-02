import { DEMO_LOCATIONS } from "@/data/locations";
import { FOCUS_AREAS } from "@/data/focusAreas";
import { HISTORICAL_EVENTS } from "@/data/historicalEvents";
import { DEMO_REPORTS } from "@/data/mockReports";
import { buildDemoPrediction } from "@/data/mockPredictions";
import type { PropertyExposure, RiskReport } from "@/lib/types";
import type {
  FloodGuardApi,
  PropertyExposureRequest,
  ReportRequest,
} from "@/lib/api/client";
import { clamp, riskFromScore } from "@/lib/utils";

const delay = (ms = 260) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Frontend-only demo adapter. Every result is explicitly flagged as demo data.
 * Replace this adapter with the FastAPI adapter when the backend is available.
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
  async predict(inputs) {
    await delay(900);
    return buildDemoPrediction(inputs);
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
};
