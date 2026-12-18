import type {
  AssessmentOutcome,
  AssessmentRequest,
  FocusArea,
  HistoricalEvent,
  Location,
  PropertyExposure,
  RiskReport,
} from "@/lib/types";
import type {
  FloodGuardApi,
  PropertyExposureRequest,
  ReportRequest,
} from "@/lib/api/client";
import { fetchJson } from "@/lib/api/client";

/**
 * Placeholder Flask API adapter. It is intentionally unused while demo mode is
 * active. Wire real endpoint paths here when the backend is ready.
 */
export const httpApi: FloodGuardApi = {
  listLocations: () => fetchJson<Location[]>("/api/locations"),
  listFocusAreas: () => fetchJson<FocusArea[]>("/api/focus-areas"),
  listHistoricalEvents: () => fetchJson<HistoricalEvent[]>("/api/historical-events"),
  listReports: () => fetchJson<RiskReport[]>("/api/reports"),
  assess: (req: AssessmentRequest) =>
    fetchJson<AssessmentOutcome>("/api/v1/floodguard/assess", {
      method: "POST",
      body: JSON.stringify(req),
    }),
  assessExposure: (input: PropertyExposureRequest) =>
    fetchJson<PropertyExposure>("/api/exposure", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  generateReport: (input: ReportRequest) =>
    fetchJson<RiskReport>("/api/reports", {
      method: "POST",
      body: JSON.stringify(input),
    }),
};
