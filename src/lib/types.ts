export type RiskLevel = "Very Low" | "Low" | "Moderate" | "High" | "Very High";

export type Province =
  | "Sindh"
  | "Punjab"
  | "Khyber Pakhtunkhwa"
  | "Balochistan"
  | "Islamabad Capital Territory"
  | "Azad Jammu & Kashmir"
  | "Gilgit-Baltistan";

export interface Location {
  id: string;
  name: string;
  province: Province;
  district?: string;
  latitude: number;
  longitude: number;
  /** Demo-only value. Never an observed measurement. */
  demoSusceptibility: number;
  demoRisk: RiskLevel;
  population: number;
  buildings: number;
  description?: string;
}

export interface FocusArea extends Location {
  focusReason: string;
  priority: "Primary" | "Secondary" | "Watch";
}

export type MarkerCategory =
  | "Focus area"
  | "City"
  | "Infrastructure"
  | "Selected location"
  | "User annotation";

export interface MapMarker {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  category: MarkerCategory;
  province: Province;
  notes: string;
  demoRisk: RiskLevel;
  createdAt: string;
  isCustom: boolean;
  isSelected?: boolean;
}

export type GeoJSONGeometry =
  | { type: "Point"; coordinates: [number, number] }
  | { type: "LineString"; coordinates: [number, number][] }
  | { type: "Polygon"; coordinates: [number, number][][] }
  | { type: "MultiPolygon"; coordinates: [number, number][][][] };

export interface GeoJSONFeature {
  type: "Feature";
  id?: string;
  properties: Record<string, string | number | boolean | null>;
  geometry: GeoJSONGeometry;
}

export interface GeoJSONLayer {
  id: string;
  name: string;
  description: string;
  visible: boolean;
  color: string;
  fillOpacity: number;
  features: GeoJSONFeature[];
  kind: "polygon" | "line" | "point";
  isDemo: true;
}

export type MapLayerId =
  | "tehsilAssessment"
  | "susceptibility"
  | "historicalExtent"
  | "rivers"
  | "focusAreas"
  | "customMarkers"
  | "population"
  | "buildings"
  | "infrastructure";

export type MapStyle = "standard" | "terrain";

export interface MapSettings {
  mapStyle: MapStyle;
  defaultCenter: [number, number];
  defaultZoom: number;
  layerVisibility: Record<MapLayerId, boolean>;
}

export interface ModelPrediction {
  model: "Decision Tree" | "Logistic Regression";
  predictedClass: RiskLevel;
  confidence: number;
  demoNote: string;
}

export interface FeatureContribution {
  feature: string;
  contribution: number;
  detail: string;
}

export interface RiskPrediction {
  id: string;
  locationName: string;
  latitude: number;
  longitude: number;
  predictedClass: RiskLevel;
  susceptibilityScore: number;
  models: ModelPrediction[];
  featureContributions: FeatureContribution[];
  decisionRule: string;
  environmentalSummary: string;
  isDemo: true;
  createdAt: string;
}

export interface ModelComparison {
  metric: string;
  decisionTree: number;
  logisticRegression: number;
}

export interface PredictionInputs {
  latitude: number;
  longitude: number;
  elevation: number;
  slope: number;
  rainfall3d: number;
  rainfall7d: number;
  distanceFromRiver: number;
  flowAccumulation: number;
  landCover: string;
  populationDensity: number;
}

export interface PropertyExposure {
  id: string;
  locationName: string;
  propertyCategory: string;
  buildingType: string;
  floors: number;
  constructionMaterial: string;
  populationDensity: number;
  susceptibilityScore: number;
  nearbyHospitals: number;
  nearbySchools: number;
  estimatedExposedBuildings: number;
  estimatedExposedPopulation: number;
  classification: RiskLevel;
  summary: string;
  isDemo: true;
}

export type HistoricalDataSource = "sample" | "archive";

export interface HistoricalEvent {
  id: string;
  year: number;
  name: string;
  province: Province | "Nationwide";
  affectedDistricts: string[];
  estimatedAffectedPeople: number;
  estimatedHousesDamaged: number;
  peakRiverLevelNote: string;
  description: string;
  sourceNote: string;
  color: string;
  beforeImageLabel: string;
  afterImageLabel: string;
  /** Bundled demo records omit this and are treated as sample data. */
  source?: HistoricalDataSource;
  latitude?: number;
  longitude?: number;
  locationLabel?: string;
  glideNumber?: string;
  sourceUrl?: string;
  /** True when the archive reports a non-zero affected-population figure. */
  affectedPeopleReported?: boolean;
  /** True when the archive reports house damage. */
  housesDamagedReported?: boolean;
  /** Human-readable event date or range supplied by the archive. */
  eventDateLabel?: string;
  durationDays?: number;
}

export type ReportSection =
  | "mapSnapshot"
  | "mlPrediction"
  | "exposure"
  | "riskFactors"
  | "recommendations";

export interface RiskReport {
  id: string;
  title: string;
  province: Province | "All provinces";
  district: string;
  locationName: string;
  generatedAt: string;
  status: "Ready" | "Generating" | "Draft";
  sections: ReportSection[];
  demoPrediction: RiskLevel;
  demoScore: number;
  /** Real Level 1 assessment embedded when generated for a covered location. */
  assessment?: FloodAssessment;
  /** Note shown when no real assessment could be embedded (e.g. backend offline). */
  assessmentNote?: string;
  /** Selected/picked report point, used to frame the captured map snapshot. */
  latitude?: number;
  longitude?: number;
  tehsil?: string;
  tehsilCode?: string;
}

export interface ReportMapSnapshot {
  dataUrl: string;
  width: number;
  height: number;
  basemap: "satellite" | "street" | "vector-fallback";
  attribution: string;
  riverNames: string[];
  locationName: string;
}

export interface ActiveSelection {
  id: string;
  name: string;
  province: Province;
  latitude: number;
  longitude: number;
  demoRisk: RiskLevel;
  demoScore: number;
  notes?: string;
  unassessed?: boolean;
  source: "focus" | "city" | "custom" | "search" | "infrastructure";
}

export interface SearchResult {
  id: string;
  name: string;
  province: Province;
  district?: string;
  latitude: number;
  longitude: number;
  source: "local" | "nominatim";
  demoRisk?: RiskLevel;
  demoSusceptibility?: number;
}

export interface FloodObservation {
  id: string;
  locationName: string;
  province: Province;
  date: string;
  demoRisk: RiskLevel;
  score: number;
  status: "Completed" | "Queued";
}

export interface AppNotification {
  id: string;
  title: string;
  description: string;
  time: string;
  type: "info" | "success" | "warning";
  read: boolean;
}

export interface ProvinceSummary {
  province: string;
  veryLow: number;
  low: number;
  moderate: number;
  high: number;
  veryHigh: number;
  total: number;
}

/* ------------------------------------------------------------------ */
/* Level 1 tehsil-level flood-frequency assessment contract            */
/* ------------------------------------------------------------------ */

export type FloodFrequencyClass = 0 | 1;

export interface TehsilLocation {
  tehsilCode: string;
  tehsilName: string;
  district: string;
  province: "Punjab" | "Sindh" | "Khyber Pakhtunkhwa" | "Balochistan";
}

export interface AssessmentRequest {
  includeExplanation?: boolean;
  latitude: number;
  longitude: number;
}

export interface FloodAssessment {
  status: "success";
  assessmentLevel: "tehsil";
  location: TehsilLocation;
  prediction: {
    predictedClass: FloodFrequencyClass;
    /** "Higher observed flood frequency" | "Lower observed flood frequency" */
    predictedCategory: string;
    /** 0..1 Decision Tree class probability. Not a calibrated flood probability. */
    modelScoreHighFrequency: number;
    scoreInterpretation: string;
  };
  /** The 14 real predictor values (may be absent in mock responses). */
  tehsilFeatures?: Record<string, number>;
  scopeWarning: string;
  query: { latitude: number; longitude: number };
  meta: {
    observationPeriod: string;
    modelName: string;
    isMock: boolean;
    requestId?: string;
    boundaryMatch?: "within" | "border";
  };
  explanation?: FloodAssessmentExplanation;
}

export interface FloodAssessmentExplanation {
  path: Array<{
    feature: string;
    operator: "<=" | ">";
    threshold: number;
    value: number;
  }>;
  leafNodeId: number;
  leafClassDistribution: Record<string, number>;
  note: string;
}

export interface OutsideCoverage {
  status: "outside_coverage";
  message: string;
  query: { latitude: number; longitude: number };
  hint?: string;
  coverage?: { provinces: string[]; tehsilCount: number };
}

export type AssessmentOutcome = FloodAssessment | OutsideCoverage;

export interface TehsilSummary {
  tehsilCode: string;
  tehsilName: string;
  district: string;
  province: TehsilLocation["province"];
  latitude: number;
  longitude: number;
  predictedClass: FloodFrequencyClass;
  predictedCategory: string;
  modelScoreHighFrequency: number;
  geometry?: GeoJSONGeometry;
}

export interface TehsilSummariesResult {
  tehsils: TehsilSummary[];
  count: number;
  isMock: boolean;
  observationPeriod: string;
  modelName: string;
  assessmentLevel: "tehsil";
  includedGeometry: boolean;
}

export interface ModelFeatureImportance {
  feature: string;
  importance: number;
}

export interface ModelTestMetrics {
  accuracy?: number;
  precision?: number;
  recall?: number;
  f1?: number;
  rocAuc?: number;
  prAuc?: number;
}

export interface ModelAttributionEntry {
  title: string;
  citation: string;
  doi: string;
  url: string;
}

export interface ModelInfoResult {
  isMock: boolean;
  modelName: string;
  assessmentLevel: string;
  assessmentLevelLabel?: string;
  observationPeriod: string;
  trainingRecords: number;
  testRecords: number;
  predictorCount: number;
  predictors: string[];
  featureImportance: ModelFeatureImportance[];
  testMetrics: ModelTestMetrics;
  testMetricsNote?: string;
  coverage: {
    provinces: Array<{ name: string; tehsilCount: number }>;
    tehsilCount: number;
    excludedAreas?: string[];
  };
  attribution?: {
    floodLabels?: ModelAttributionEntry;
    rasterFeatures?: ModelAttributionEntry;
    note?: string;
  };
  limitations: string[];
  sklearnVersion?: string;
  modelSha256Prefix?: string;
}

export interface BackendHealth {
  status: "ok" | "unavailable";
  modelLoaded: boolean;
  tehsilCount: number;
  sklearnVersion?: string;
  modelSha256Prefix?: string;
  isMock?: boolean;
}

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public httpStatus?: number,
    public field?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}
