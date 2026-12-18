import type {
  AssessmentOutcome,
  AssessmentRequest,
  BackendHealth,
  FocusArea,
  GeoJSONFeature,
  HistoricalEvent,
  Location,
  ModelInfoResult,
  PropertyExposure,
  RiskReport,
  TehsilSummariesResult,
} from "@/lib/types";
import { ApiError } from "@/lib/types";

/** Public contract shared by the mock adapter and the Flask API adapter. */
export interface FloodGuardApi {
  listLocations(): Promise<Location[]>;
  listFocusAreas(): Promise<FocusArea[]>;
  listHistoricalEvents(): Promise<HistoricalEvent[]>;
  listReports(): Promise<RiskReport[]>;
  assess(req: AssessmentRequest): Promise<AssessmentOutcome>;
  assessExposure(input: PropertyExposureRequest): Promise<PropertyExposure>;
  generateReport(input: ReportRequest): Promise<RiskReport>;
  getHealth(): Promise<BackendHealth>;
  getModelInfo(): Promise<ModelInfoResult>;
  getTehsilSummaries(): Promise<TehsilSummariesResult>;
  getTehsilGeometry(tehsilCode: string): Promise<GeoJSONFeature>;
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

export const DEFAULT_REQUEST_TIMEOUT_MS = 15_000;

export interface FetchJsonOptions {
  timeoutMs?: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOutsideCoverageBody(value: unknown): boolean {
  return isRecord(value) && value.status === "outside_coverage";
}

/**
 * Low-level JSON fetch helper for the Flask API backend.
 *
 * - Applies a default 15 s timeout with AbortController while honouring a
 *   caller-supplied AbortSignal.
 * - Parses JSON error bodies into ApiError(code, message, httpStatus, field).
 * - Returns an HTTP 404 `status: "outside_coverage"` body as a normal result.
 * - Never throws a bare Error: network, timeout and malformed responses become
 *   typed ApiError instances with stable codes.
 */
export async function fetchJson<T>(
  path: string,
  init?: RequestInit,
  options?: FetchJsonOptions,
): Promise<T> {
  const timeoutMs = options?.timeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
  const url = `${API_BASE_URL.replace(/\/$/, "")}${path}`;
  const controller = new AbortController();
  const externalSignal = init?.signal ?? undefined;
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener("abort", onExternalAbort, { once: true });
  }
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  let response: Response;
  let raw = "";
  try {
    response = await fetch(url, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
      signal: controller.signal,
    });
    raw = await response.text();
  } catch {
    if (timedOut) {
      throw new ApiError(
        "TIMEOUT",
        `The backend did not respond within ${Math.round(timeoutMs / 1000)} seconds.`,
      );
    }
    if (externalSignal?.aborted) {
      throw new ApiError("ABORTED", "The request was cancelled.");
    }
    throw new ApiError("NETWORK_ERROR", "Could not reach the FloodGuard backend.");
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener("abort", onExternalAbort);
  }

  let parsed: unknown;
  let hasJson = false;
  if (raw.trim() !== "") {
    try {
      parsed = JSON.parse(raw);
      hasJson = true;
    } catch {
      hasJson = false;
    }
  }

  if (!response.ok) {
    // Special case: outside-coverage is a valid domain outcome, not an error.
    if (response.status === 404 && hasJson && isOutsideCoverageBody(parsed)) {
      return parsed as T;
    }

    if (hasJson && isRecord(parsed)) {
      const errorObject = isRecord(parsed.error) ? parsed.error : undefined;
      const code =
        typeof errorObject?.code === "string"
          ? errorObject.code
          : `HTTP_${response.status}`;
      const message =
        typeof errorObject?.message === "string"
          ? errorObject.message
          : typeof parsed.message === "string"
            ? parsed.message
            : `Backend request failed (${response.status}).`;
      const field =
        typeof errorObject?.field === "string" ? errorObject.field : undefined;
      throw new ApiError(code, message, response.status, field);
    }

    if (raw.trim() === "" && response.status !== 204) {
      throw new ApiError(
        "BAD_RESPONSE",
        `Backend returned an empty response (${response.status}).`,
        response.status,
      );
    }
    if (!hasJson) {
      throw new ApiError(
        "BAD_RESPONSE",
        `Backend returned a non-JSON response (${response.status}).`,
        response.status,
      );
    }
    throw new ApiError(
      `HTTP_${response.status}`,
      `Backend request failed (${response.status}).`,
      response.status,
    );
  }

  if (response.status === 204 || raw.trim() === "") {
    throw new ApiError("BAD_RESPONSE", "Backend returned an empty response.", response.status);
  }
  if (!hasJson) {
    throw new ApiError("BAD_RESPONSE", "Backend returned a non-JSON response.", response.status);
  }
  return parsed as T;
}
