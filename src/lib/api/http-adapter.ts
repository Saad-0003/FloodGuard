import { z } from "zod";
import type {
  AssessmentOutcome,
  AssessmentRequest,
  BackendHealth,
  FloodAssessment,
  FloodAssessmentExplanation,
  GeoJSONFeature,
  GeoJSONGeometry,
  ModelAttributionEntry,
  ModelInfoResult,
  ModelTestMetrics,
  OutsideCoverage,
  TehsilSummariesResult,
  TehsilSummary,
} from "@/lib/types";
import { ApiError } from "@/lib/types";
import type { FloodGuardApi } from "@/lib/api/client";
import { fetchJson } from "@/lib/api/client";

const API_PREFIX = "/api/v1/floodguard";

const finiteNumber = z.number().finite();

const querySchema = z.object({
  latitude: finiteNumber.min(-90).max(90),
  longitude: finiteNumber.min(-180).max(180),
});

const coveredProvinceSchema = z.enum([
  "Punjab",
  "Sindh",
  "Khyber Pakhtunkhwa",
  "Balochistan",
]);

const floodClassSchema = z.union([z.literal(0), z.literal(1)]);

const positionSchema = z.tuple([finiteNumber, finiteNumber]);
const polygonGeometrySchema = z.object({
  type: z.literal("Polygon"),
  coordinates: z.array(z.array(positionSchema)),
});
const multiPolygonGeometrySchema = z.object({
  type: z.literal("MultiPolygon"),
  coordinates: z.array(z.array(z.array(positionSchema))),
});
const geometrySchema = z.union([polygonGeometrySchema, multiPolygonGeometrySchema]);

const backendAssessmentSuccessSchema = z.object({
  status: z.literal("success"),
  assessment_level: z.literal("tehsil"),
  location: z.object({
    tehsil_code: z.string().min(1),
    tehsil_name: z.string().min(1),
    district: z.string().min(1),
    province: coveredProvinceSchema,
  }),
  prediction: z.object({
    assessment_level: z.literal("tehsil"),
    predicted_class: floodClassSchema,
    predicted_category: z.string().min(1),
    model_score_high_frequency: finiteNumber.min(0).max(1),
    score_interpretation: z.string().min(1),
  }),
  tehsil_features: z.record(z.string(), finiteNumber).optional(),
  scope_warning: z.string().min(1),
  query: querySchema,
  meta: z.object({
    model_name: z.string().min(1),
    observation_period: z.string().min(1),
    request_id: z.string().min(1).optional(),
    boundary_match: z.enum(["within", "border"]).optional(),
  }),
  explanation: z
    .object({
      path: z.array(
        z.object({
          feature: z.string().min(1),
          operator: z.enum(["<=", ">"]),
          threshold: finiteNumber,
          value: finiteNumber,
        }),
      ),
      leaf_node_id: z.number().int(),
      leaf_class_distribution: z.record(z.string(), finiteNumber.min(0).max(1)),
      note: z.string(),
    })
    .optional(),
});

const backendOutsideCoverageSchema = z.object({
  status: z.literal("outside_coverage"),
  message: z.string().min(1),
  query: querySchema,
  hint: z.string().optional(),
  coverage: z
    .object({
      provinces: z.array(z.string()),
      tehsil_count: z.number().int().nonnegative(),
    })
    .optional(),
});

const backendHealthSchema = z.object({
  status: z.literal("ok"),
  model_loaded: z.literal(true),
  tehsil_count: z.number().int().nonnegative(),
  sklearn_version: z.string(),
  model_sha256_prefix: z.string(),
});

const attributionEntrySchema: z.ZodType<ModelAttributionEntry> = z.object({
  title: z.string(),
  citation: z.string(),
  doi: z.string(),
  url: z.string(),
});

const backendModelInfoSchema = z.object({
  status: z.literal("ok"),
  model_name: z.string().min(1),
  assessment_level: z.string().min(1),
  assessment_level_label: z.string().optional(),
  observation_period: z.string().min(1),
  training_records: z.number().int().nonnegative(),
  test_records: z.number().int().nonnegative(),
  predictor_count: z.number().int().nonnegative(),
  predictors: z.array(z.string()),
  feature_importance: z.array(
    z.object({ feature: z.string(), importance: finiteNumber }),
  ),
  test_metrics: z.object({
    accuracy: finiteNumber.optional(),
    precision: finiteNumber.optional(),
    recall: finiteNumber.optional(),
    f1: finiteNumber.optional(),
    roc_auc: finiteNumber.optional(),
    pr_auc: finiteNumber.optional(),
  }),
  test_metrics_note: z.string().optional(),
  coverage: z.object({
    provinces: z.array(
      z.object({ name: z.string(), tehsil_count: z.number().int().nonnegative() }),
    ),
    tehsil_count: z.number().int().nonnegative(),
    excluded_areas: z.array(z.string()).optional(),
  }),
  attribution: z
    .object({
      flood_labels: attributionEntrySchema.optional(),
      raster_features: attributionEntrySchema.optional(),
      note: z.string().optional(),
    })
    .optional(),
  limitations: z.array(z.string()),
  sklearn_version: z.string().optional(),
  model_sha256_prefix: z.string().optional(),
});

const tehsilSummarySchema = z.object({
  tehsil_code: z.string().min(1),
  tehsil_name: z.string().min(1),
  district: z.string().min(1),
  province: coveredProvinceSchema,
  centroid: z.object({
    latitude: finiteNumber.min(-90).max(90),
    longitude: finiteNumber.min(-180).max(180),
  }),
  predicted_class: floodClassSchema,
  predicted_category: z.string().min(1),
  model_score_high_frequency: finiteNumber.min(0).max(1),
  geometry: geometrySchema.optional(),
});

const backendTehsilsSchema = z.object({
  status: z.literal("ok"),
  count: z.number().int().nonnegative(),
  assessment_level: z.literal("tehsil"),
  model_name: z.string().min(1),
  observation_period: z.string().min(1),
  included_geometry: z.boolean().optional(),
  tehsils: z.array(tehsilSummarySchema),
});

const backendGeometryFeatureSchema = z.object({
  type: z.literal("Feature"),
  id: z.union([z.string(), z.number()]).optional(),
  properties: z.record(z.union([z.string(), finiteNumber, z.boolean(), z.null()])),
  geometry: geometrySchema,
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseOrBadResponse<T>(schema: z.ZodType<T>, raw: unknown, label: string): T {
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new ApiError("BAD_RESPONSE", `Backend returned a malformed ${label} response.`);
  }
  return result.data;
}

function normaliseExplanation(
  raw: NonNullable<z.infer<typeof backendAssessmentSuccessSchema>["explanation"]>,
): FloodAssessmentExplanation {
  return {
    path: raw.path.map((step) => ({
      feature: step.feature,
      operator: step.operator,
      threshold: step.threshold,
      value: step.value,
    })),
    leafNodeId: raw.leaf_node_id,
    leafClassDistribution: raw.leaf_class_distribution,
    note: raw.note,
  };
}

function normaliseSuccess(raw: z.infer<typeof backendAssessmentSuccessSchema>): FloodAssessment {
  return {
    status: "success",
    assessmentLevel: "tehsil",
    location: {
      tehsilCode: raw.location.tehsil_code,
      tehsilName: raw.location.tehsil_name,
      district: raw.location.district,
      province: raw.location.province,
    },
    prediction: {
      predictedClass: raw.prediction.predicted_class,
      predictedCategory: raw.prediction.predicted_category,
      modelScoreHighFrequency: raw.prediction.model_score_high_frequency,
      scoreInterpretation: raw.prediction.score_interpretation,
    },
    tehsilFeatures: raw.tehsil_features,
    scopeWarning: raw.scope_warning,
    query: {
      latitude: raw.query.latitude,
      longitude: raw.query.longitude,
    },
    meta: {
      observationPeriod: raw.meta.observation_period,
      modelName: raw.meta.model_name,
      isMock: false,
      requestId: raw.meta.request_id,
      boundaryMatch: raw.meta.boundary_match,
    },
    explanation: raw.explanation ? normaliseExplanation(raw.explanation) : undefined,
  };
}

function normaliseOutside(raw: z.infer<typeof backendOutsideCoverageSchema>): OutsideCoverage {
  return {
    status: "outside_coverage",
    message: raw.message,
    query: {
      latitude: raw.query.latitude,
      longitude: raw.query.longitude,
    },
    hint: raw.hint,
    coverage: raw.coverage
      ? {
          provinces: raw.coverage.provinces,
          tehsilCount: raw.coverage.tehsil_count,
        }
      : undefined,
  };
}

/** Normalise a raw backend assessment payload into the frontend contract. */
export function normaliseAssessmentResponse(raw: unknown): AssessmentOutcome {
  if (isRecord(raw)) {
    if (raw.status === "success") {
      return normaliseSuccess(
        parseOrBadResponse(backendAssessmentSuccessSchema, raw, "assessment"),
      );
    }
    if (raw.status === "outside_coverage") {
      return normaliseOutside(
        parseOrBadResponse(backendOutsideCoverageSchema, raw, "outside-coverage"),
      );
    }
  }
  throw new ApiError("BAD_RESPONSE", "Backend returned an unrecognised assessment response.");
}

function normaliseModelInfo(raw: z.infer<typeof backendModelInfoSchema>): ModelInfoResult {
  const metrics: ModelTestMetrics = {
    accuracy: raw.test_metrics.accuracy,
    precision: raw.test_metrics.precision,
    recall: raw.test_metrics.recall,
    f1: raw.test_metrics.f1,
    rocAuc: raw.test_metrics.roc_auc,
    prAuc: raw.test_metrics.pr_auc,
  };
  return {
    isMock: false,
    modelName: raw.model_name,
    assessmentLevel: raw.assessment_level,
    assessmentLevelLabel: raw.assessment_level_label,
    observationPeriod: raw.observation_period,
    trainingRecords: raw.training_records,
    testRecords: raw.test_records,
    predictorCount: raw.predictor_count,
    predictors: raw.predictors,
    featureImportance: raw.feature_importance.map((entry) => ({
      feature: entry.feature,
      importance: entry.importance,
    })),
    testMetrics: metrics,
    testMetricsNote: raw.test_metrics_note,
    coverage: {
      provinces: raw.coverage.provinces.map((entry) => ({
        name: entry.name,
        tehsilCount: entry.tehsil_count,
      })),
      tehsilCount: raw.coverage.tehsil_count,
      excludedAreas: raw.coverage.excluded_areas,
    },
    attribution: raw.attribution
      ? {
          floodLabels: raw.attribution.flood_labels,
          rasterFeatures: raw.attribution.raster_features,
          note: raw.attribution.note,
        }
      : undefined,
    limitations: raw.limitations,
    sklearnVersion: raw.sklearn_version,
    modelSha256Prefix: raw.model_sha256_prefix,
  };
}

function normaliseTehsilSummaries(
  raw: z.infer<typeof backendTehsilsSchema>,
): TehsilSummariesResult {
  const tehsils: TehsilSummary[] = raw.tehsils.map((entry) => ({
    tehsilCode: entry.tehsil_code,
    tehsilName: entry.tehsil_name,
    district: entry.district,
    province: entry.province,
    latitude: entry.centroid.latitude,
    longitude: entry.centroid.longitude,
    predictedClass: entry.predicted_class,
    predictedCategory: entry.predicted_category,
    modelScoreHighFrequency: entry.model_score_high_frequency,
    geometry: entry.geometry as GeoJSONGeometry | undefined,
  }));
  return {
    tehsils,
    count: raw.count,
    isMock: false,
    observationPeriod: raw.observation_period,
    modelName: raw.model_name,
    assessmentLevel: raw.assessment_level,
    includedGeometry: Boolean(raw.included_geometry),
  };
}

export type HttpFloodGuardApi = Pick<
  FloodGuardApi,
  "assess" | "getHealth" | "getModelInfo" | "getTehsilSummaries" | "getTehsilGeometry"
>;

/**
 * Flask API adapter. Only the endpoints that actually exist on the backend are
 * implemented here; demo-only methods remain on the mock adapter and are
 * composed in src/lib/api/index.ts.
 */
export const httpApi: HttpFloodGuardApi = {
  async assess(req: AssessmentRequest): Promise<AssessmentOutcome> {
    const raw = await fetchJson<unknown>(`${API_PREFIX}/assess${req.includeExplanation ? "?include_explanation=true" : ""}`, {
      method: "POST",
      body: JSON.stringify({ latitude: req.latitude, longitude: req.longitude }),
    });
    return normaliseAssessmentResponse(raw);
  },

  async getHealth(): Promise<BackendHealth> {
    const raw = await fetchJson<unknown>(`${API_PREFIX}/health`);
    const parsed = parseOrBadResponse(backendHealthSchema, raw, "health");
    return {
      status: parsed.status,
      modelLoaded: parsed.model_loaded,
      tehsilCount: parsed.tehsil_count,
      sklearnVersion: parsed.sklearn_version,
      modelSha256Prefix: parsed.model_sha256_prefix,
      isMock: false,
    };
  },

  async getModelInfo(): Promise<ModelInfoResult> {
    const raw = await fetchJson<unknown>(`${API_PREFIX}/model-info`);
    return normaliseModelInfo(parseOrBadResponse(backendModelInfoSchema, raw, "model-info"));
  },

  async getTehsilSummaries(): Promise<TehsilSummariesResult> {
    const raw = await fetchJson<unknown>(`${API_PREFIX}/tehsils`);
    return normaliseTehsilSummaries(
      parseOrBadResponse(backendTehsilsSchema, raw, "tehsils"),
    );
  },

  async getTehsilGeometry(tehsilCode: string): Promise<GeoJSONFeature> {
    const raw = await fetchJson<unknown>(
      `${API_PREFIX}/tehsils/${encodeURIComponent(tehsilCode)}/geometry`,
    );
    const parsed = parseOrBadResponse(backendGeometryFeatureSchema, raw, "tehsil geometry");
    return {
      type: "Feature",
      id: parsed.id !== undefined ? String(parsed.id) : undefined,
      properties: parsed.properties,
      geometry: parsed.geometry as GeoJSONGeometry,
    };
  },
};
