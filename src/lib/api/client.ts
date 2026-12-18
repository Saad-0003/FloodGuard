import type {
  AssessmentOutcome,
  AssessmentRequest,
  FocusArea,
  HistoricalEvent,
  Location,
  PropertyExposure,
  RiskReport,
} from "@/lib/types";

/** Public contract shared by the mock adapter and the future Flask API adapter. */
export interface FloodGuardApi {
  listLocations(): Promise<Location[]>;
  listFocusAreas(): Promise<FocusArea[]>;
  listHistoricalEvents(): Promise<HistoricalEvent[]>;
  listReports(): Promise<RiskReport[]>;
  assess(req: AssessmentRequest): Promise<AssessmentOutcome>;
  assessExposure(input: PropertyExposureRequest): Promise<PropertyExposure>;
  generateReport(input: ReportRequest): Promise<RiskReport>;
}

export interface PropertyExposureRequest {
  locationId: string;
  propertyCategory: string;
  buildingType: string;
  floors: number;
  constructionMaterial: string;
  populationDensity: number;
  susceptibilityScore: number;
  nearbyHospitals: number;
  nearbySchools: number;
}

export interface ReportRequest {
  province: string;
  district: string;
  locationName: string;
  sections: string[];
}

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.trim() || "http://localhost:8000";

export const IS_DEMO_MODE =
  (process.env.NEXT_PUBLIC_DEMO_MODE ?? "true").trim().toLowerCase() !== "false";

/** Low-level fetch helper for the future Flask API backend. Never called in demo mode. */
export async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL.replace(/\/$/, "")}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!response.ok) {
    throw new Error(`Backend request failed (${response.status})`);
  }
  return (await response.json()) as T;
}
