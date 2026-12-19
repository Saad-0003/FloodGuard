"""FloodGuard AI Level 1 model service.

Loads the trained Decision Tree, tehsil boundaries and integrated feature table
once at process start. All shared frames are treated as read-only after startup
so request handlers can safely use the service from multiple threads.

The service prefers importing the shipped ``FloodGuardLevel1Assessor`` when the
configured asset paths match the original shipped layout. When individual
paths are overridden, it re-implements the same loading/lookup/prediction logic
against the configured paths. Behaviour is tested for equality against the
shipped assessor for the golden points.
"""

from __future__ import annotations

import csv
import hashlib
import importlib.util
import json
import logging
import threading
from pathlib import Path
from typing import Any

import geopandas as gpd
import joblib
import numpy as np
import pandas as pd
import sklearn
from pyproj import Transformer
from shapely.geometry import Point, mapping

from config import Config

logger = logging.getLogger("floodguard.service")

BOUNDARY_LAYER = "study_area_tehsils"
PINNED_SKLEARN_VERSION = "1.6.1"
OBSERVATION_PERIOD = "2022–2025"
MODEL_NAME = "Decision Tree"
ASSESSMENT_LEVEL = "tehsil"
EXPECTED_TEHSIL_COUNT = 520
GEOMETRY_SIMPLIFY_TOLERANCE_DEG = 0.002

PREDICTOR_COLUMNS: list[str] = [
    "aspect_sin_mean",
    "aspect_cos_mean",
    "aspect_flat_percentage",
    "curvature_mean",
    "distance_drainage_mean",
    "distance_rivers_mean",
    "distance_roads_mean",
    "elevation_mean",
    "ndvi_mean",
    "rainfall_frequency_10mm_mean",
    "rainfall_frequency_50mm_mean",
    "maximum_rainfall_mean",
    "slope_mean",
    "twi_mean",
]

PREDICTED_CATEGORIES = {
    0: "Lower observed flood frequency",
    1: "Higher observed flood frequency",
}

SCOPE_WARNING = (
    "This assessment represents the entire containing tehsil, not an individual "
    "property or exact GPS point. It uses historical flood-frequency labels and "
    "does not represent current flood conditions."
)

SCORE_INTERPRETATION = (
    "Model-estimated class probability; not a calibrated real-world flood probability."
)

OUTSIDE_COVERAGE_MESSAGE = "The coordinates are outside the FloodGuard AI study area."

COVERED_PROVINCES = ["Punjab", "Sindh", "Khyber Pakhtunkhwa", "Balochistan"]
EXCLUDED_AREAS = [
    "Islamabad Capital Territory",
    "Azad Jammu & Kashmir",
    "Gilgit-Baltistan",
    "Anywhere outside Pakistan",
]

LIMITATIONS = [
    "The result is tehsil-level, not property-level or point-level.",
    "The target is historical VIIRS-detected flood presence from 2022–2025, not a verified long-term physical flood hazard map and not real-time or current flooding.",
    "The returned model score is a Decision Tree class probability, not a calibrated real-world probability of flooding.",
    "The final production model was trained on 442 tehsils. The held-out metrics come from an earlier 364/78 train-test split of the evaluation model, not a new evaluation of the final model.",
    "The evaluation split was a random tehsil-level holdout, not a strict geographic-block split; adjacent tehsils may appear in different partitions.",
    "The dataset has geographic and provincial class imbalance; 313 of 520 tehsils are classified higher and ~43% of tehsils receive a score of exactly 1.0.",
    "aspect_flat_percentage carries roughly 79% of the tree's global feature importance; six predictors are unused by the fitted tree.",
    "The test sample contained only 78 tehsils.",
]

ATTRIBUTION: dict[str, Any] = {
    "flood_labels": {
        "title": "Flood labels (VIIRS flood extent, 2022–2025)",
        "citation": (
            "Umer, A. (2026). A Multi-Resolution Geospatial Dataset of Monsoon Flood Extent "
            "and Spatial Clustering for Pakistan (2022–2025), Version 1. Zenodo."
        ),
        "doi": "10.5281/zenodo.20100773",
        "url": "https://doi.org/10.5281/zenodo.20100773",
    },
    "raster_features": {
        "title": "Raster terrain and environmental features",
        "citation": "Waleed, M. (2026). Pakistan geospatial raster feature dataset. Zenodo.",
        "doi": "10.5281/zenodo.20200726",
        "url": "https://doi.org/10.5281/zenodo.20200726",
    },
    "note": "Refer to the original dataset records for licensing and attribution requirements.",
}

METRIC_FIELD_MAP = {
    "Accuracy": "accuracy",
    "Precision": "precision",
    "Recall": "recall",
    "F1": "f1",
    "ROC_AUC": "roc_auc",
    "PR_AUC": "pr_auc",
}


class ServiceLoadError(Exception):
    """Raised when the model package cannot be loaded or fails validation."""


def _sha256_prefix(path: Path, length: int = 12) -> str:
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    return digest[:length]


def _load_shipped_assessor(config: Config):
    """Import and instantiate the shipped FloodGuardLevel1Assessor."""
    assessor_path = config.shipped_assessor_path.resolve()
    if not assessor_path.is_file():
        raise ServiceLoadError(
            "Shipped coordinate_assessment.py was not found in the model folder."
        )
    module_name = "floodguard_shipped_coordinate_assessment"
    spec = importlib.util.spec_from_file_location(module_name, assessor_path)
    if spec is None or spec.loader is None:
        raise ServiceLoadError("Could not create import spec for coordinate_assessment.py.")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    assessor_cls = getattr(module, "FloodGuardLevel1Assessor", None)
    if assessor_cls is None:
        raise ServiceLoadError("coordinate_assessment.py does not define FloodGuardLevel1Assessor.")
    return assessor_cls()


class FloodGuardService:
    """Thread-safe, read-only Level 1 assessment service."""

    def __init__(self, config: Config) -> None:
        self.config = config
        self.sklearn_version = sklearn.__version__
        if self.sklearn_version != PINNED_SKLEARN_VERSION:
            logger.warning(
                "scikit-learn version mismatch: runtime %s, model pickled with %s. "
                "Pin scikit-learn==%s for supported inference.",
                self.sklearn_version,
                PINNED_SKLEARN_VERSION,
                PINNED_SKLEARN_VERSION,
            )

        missing = config.missing_asset_files()
        if missing:
            raise ServiceLoadError(
                "Missing required FloodGuard asset file(s): "
                + ", ".join(str(path) for path in missing)
            )

        if config.uses_shipped_layout and config.shipped_assessor_path.is_file():
            try:
                assessor = _load_shipped_assessor(config)
            except ServiceLoadError:
                raise
            except Exception as exc:  # pragma: no cover - defensive
                raise ServiceLoadError(f"Failed to load shipped assessor: {exc}") from exc
            model = assessor.model
            metadata = assessor.metadata
            tehsil_data = assessor.tehsil_data
        else:
            model, metadata, tehsil_data = self._load_directly(config)

        self._validate_and_store(model, metadata, tehsil_data, config)

        self.model_sha256_prefix = _sha256_prefix(config.model_path)
        self._build_caches()
        logger.info(
            "FloodGuard model loaded: %d tehsils, sklearn %s, model sha256 %s",
            len(self._tehsil_data),
            self.sklearn_version,
            self.model_sha256_prefix,
        )

    # ------------------------------------------------------------------
    # Loading and validation
    # ------------------------------------------------------------------

    @staticmethod
    def _load_directly(config: Config):
        try:
            model = joblib.load(config.model_path)
        except Exception as exc:
            raise ServiceLoadError(f"Could not load model file: {exc}") from exc

        try:
            with open(config.metadata_path, "r", encoding="utf-8") as handle:
                metadata = json.load(handle)
        except Exception as exc:
            raise ServiceLoadError(f"Could not read model metadata: {exc}") from exc

        try:
            boundaries = gpd.read_file(config.boundary_path, layer=BOUNDARY_LAYER)
        except Exception as exc:
            raise ServiceLoadError(f"Could not read tehsil boundaries: {exc}") from exc

        try:
            features = pd.read_csv(config.features_path)
        except Exception as exc:
            raise ServiceLoadError(f"Could not read tehsil features: {exc}") from exc

        boundary_columns = [
            "tehsil_code",
            "tehsil_name",
            "district_name",
            "province_name",
            "geometry",
        ]
        missing_boundary_columns = [
            column for column in boundary_columns if column not in boundaries.columns
        ]
        if missing_boundary_columns:
            raise ServiceLoadError(
                "Boundary file is missing columns: " + ", ".join(missing_boundary_columns)
            )
        if "tehsil_code" not in features.columns:
            raise ServiceLoadError("Feature file is missing tehsil_code.")
        if not boundaries.crs:
            raise ServiceLoadError("Tehsil boundary CRS is missing.")

        try:
            tehsil_data = boundaries[boundary_columns].merge(
                features,
                on="tehsil_code",
                how="inner",
                validate="one_to_one",
            )
        except Exception as exc:
            raise ServiceLoadError(f"Could not merge tehsils with features: {exc}") from exc

        return model, metadata, tehsil_data

    def _validate_and_store(self, model, metadata, tehsil_data, config: Config) -> None:
        if not isinstance(metadata, dict):
            raise ServiceLoadError("Model metadata must be a JSON object.")

        metadata_predictors = metadata.get("predictors")
        if list(metadata_predictors or []) != PREDICTOR_COLUMNS:
            raise ServiceLoadError(
                "metadata predictors do not match the declared 14-predictor schema and order."
            )

        model_predictors = getattr(model, "feature_names_in_", None)
        if model_predictors is None:
            raise ServiceLoadError("Model is missing feature_names_in_.")
        if [str(name) for name in list(model_predictors)] != PREDICTOR_COLUMNS:
            raise ServiceLoadError(
                "Model feature_names_in_ does not match the declared 14-predictor order."
            )

        classes = [int(value) for value in list(getattr(model, "classes_", []))]
        if set(classes) != {0, 1}:
            raise ServiceLoadError(f"Model classes must be [0, 1], got {classes}.")
        self._class1_index = classes.index(1)

        required_columns = [
            "tehsil_code",
            "tehsil_name",
            "district_name",
            "province_name",
            "geometry",
            *PREDICTOR_COLUMNS,
        ]
        missing_columns = [column for column in required_columns if column not in tehsil_data.columns]
        if missing_columns:
            raise ServiceLoadError(
                "Merged tehsil table is missing columns: " + ", ".join(missing_columns)
            )

        if len(tehsil_data) != EXPECTED_TEHSIL_COUNT:
            raise ServiceLoadError(
                f"Expected {EXPECTED_TEHSIL_COUNT} matched tehsils, found {len(tehsil_data)}."
            )
        if "tehsil_code" in tehsil_data.columns and not tehsil_data["tehsil_code"].is_unique:
            raise ServiceLoadError("Duplicate tehsil codes detected.")
        if tehsil_data.crs is None:
            raise ServiceLoadError("Tehsil boundary CRS is missing.")

        feature_frame = tehsil_data[PREDICTOR_COLUMNS].apply(pd.to_numeric, errors="coerce")
        nan_columns = [column for column in PREDICTOR_COLUMNS if feature_frame[column].isna().any()]
        if nan_columns:
            raise ServiceLoadError(
                "Non-numeric or missing values in predictors: " + ", ".join(nan_columns)
            )
        finite_values = np.isfinite(feature_frame.to_numpy(dtype=float)).all()
        if not finite_values:
            raise ServiceLoadError("Non-finite values found in predictors.")

        # Copy into a clean read-only frame (never mutated after startup).
        frame = tehsil_data[required_columns].copy(deep=True)
        frame = frame.reset_index(drop=True)
        frame["tehsil_code"] = frame["tehsil_code"].astype(str)
        for column in PREDICTOR_COLUMNS:
            frame[column] = frame[column].astype(float)
        frame = frame.set_crs(tehsil_data.crs, allow_override=True)

        self.model = model
        self.metadata = dict(metadata)
        self._tehsil_data = frame
        self._crs = frame.crs
        self._codes = tuple(str(code) for code in frame["tehsil_code"].tolist())
        self._code_to_index = {code: index for index, code in enumerate(self._codes)}
        self._geometries = tuple(frame.geometry)
        # Build the spatial index once at startup.
        self._sindex = frame.sindex
        self._transformer = Transformer.from_crs("EPSG:4326", self._crs, always_xy=True)
        self._geometry_cache: dict[str, dict[str, Any]] = {}
        self._geometry_lock = threading.Lock()

    def _build_caches(self) -> None:
        frame = self._tehsil_data
        matrix = frame[PREDICTOR_COLUMNS].to_numpy(dtype=float)
        predicted = self.model.predict(pd.DataFrame(matrix, columns=PREDICTOR_COLUMNS))
        probabilities = self.model.predict_proba(pd.DataFrame(matrix, columns=PREDICTOR_COLUMNS))
        scores = probabilities[:, self._class1_index]

        centroids = frame.geometry.centroid.to_crs("EPSG:4326")
        centroid_lat = centroids.y.to_numpy(dtype=float)
        centroid_lng = centroids.x.to_numpy(dtype=float)

        summaries: list[dict[str, Any]] = []
        for idx in range(len(frame)):
            row = frame.iloc[idx]
            predicted_class = int(predicted[idx])
            summaries.append(
                {
                    "tehsil_code": str(row["tehsil_code"]),
                    "tehsil_name": str(row["tehsil_name"]),
                    "district": str(row["district_name"]),
                    "province": str(row["province_name"]),
                    "centroid": {
                        "latitude": round(float(centroid_lat[idx]), 6),
                        "longitude": round(float(centroid_lng[idx]), 6),
                    },
                    "predicted_class": predicted_class,
                    "predicted_category": PREDICTED_CATEGORIES[predicted_class],
                    "model_score_high_frequency": round(float(scores[idx]), 4),
                }
            )
        summaries.sort(key=lambda item: item["tehsil_code"])
        self._summaries = tuple(summaries)
        self._summary_by_code = {item["tehsil_code"]: item for item in summaries}

        province_counts = frame["province_name"].astype(str).value_counts().to_dict()
        self._coverage_provinces = [
            {"name": province, "tehsil_count": int(province_counts.get(province, 0))}
            for province in COVERED_PROVINCES
        ]
        self._province_counts = province_counts

        self._feature_importance = self._read_feature_importance()
        self._test_metrics = self._read_test_metrics()

        self._model_info = self._build_model_info()

    def _read_feature_importance(self) -> list[dict[str, Any]]:
        values = getattr(self.model, "feature_importances_", None)
        if values is not None and len(values) == len(PREDICTOR_COLUMNS):
            return [
                {"feature": name, "importance": float(value)}
                for name, value in zip(PREDICTOR_COLUMNS, values)
            ]
        path = self.config.importance_csv_path
        if not path.is_file():
            logger.warning("Feature importance CSV not found; model-info will omit it.")
            return []
        rows: list[dict[str, Any]] = []
        with open(path, "r", encoding="utf-8", newline="") as handle:
            for row in csv.DictReader(handle):
                feature = (row.get("Feature") or "").strip()
                raw = (row.get("Importance") or "").strip()
                if not feature or not raw:
                    continue
                try:
                    importance = float(raw)
                except ValueError:
                    continue
                rows.append({"feature": feature, "importance": importance})
        return rows

    def _read_test_metrics(self) -> dict[str, float]:
        metadata = self.metadata
        metrics: dict[str, float] = {}
        metadata_keys = {
            "test_accuracy": "accuracy",
            "test_f1": "f1",
            "test_roc_auc": "roc_auc",
        }
        for source_key, target_key in metadata_keys.items():
            value = metadata.get(source_key)
            if isinstance(value, (int, float)) and np.isfinite(value):
                metrics[target_key] = float(value)

        path = self.config.metrics_csv_path
        if path.is_file():
            with open(path, "r", encoding="utf-8", newline="") as handle:
                reader = csv.DictReader(handle)
                first_row = next(reader, None)
                if first_row:
                    for csv_key, target_key in METRIC_FIELD_MAP.items():
                        raw = first_row.get(csv_key)
                        if raw is None:
                            continue
                        try:
                            value = float(raw)
                        except ValueError:
                            continue
                        if np.isfinite(value):
                            metrics[target_key] = value
        else:
            logger.warning("Test metrics CSV not found; using metadata test metrics only.")
        return metrics

    def _build_model_info(self) -> dict[str, Any]:
        metadata = self.metadata
        return {
            "status": "ok",
            "project": metadata.get("project", "FloodGuard AI"),
            "model_name": metadata.get("model_name", MODEL_NAME),
            "assessment_level": ASSESSMENT_LEVEL,
            "assessment_level_label": "Tehsil-level",
            "target": metadata.get("target", "high_frequency_flood"),
            "target_classes": metadata.get("target_classes", {}),
            "observation_period": OBSERVATION_PERIOD,
            "training_records": int(metadata.get("training_records", 442)),
            "test_records": int(metadata.get("test_records", 78)),
            "predictor_count": len(PREDICTOR_COLUMNS),
            "predictors": list(PREDICTOR_COLUMNS),
            "feature_importance": list(self._feature_importance),
            "test_metrics": dict(self._test_metrics),
            "test_metrics_note": (
                "Held-out metrics are from an earlier 364/78 train-test split of the "
                "evaluation model, not a new evaluation of the final production model "
                "retrained on 442 tehsils. The split was a random tehsil-level holdout, "
                "not a strict geographic-block split."
            ),
            "coverage": {
                "provinces": list(self._coverage_provinces),
                "tehsil_count": len(self._tehsil_data),
                "excluded_areas": list(EXCLUDED_AREAS),
            },
            "attribution": ATTRIBUTION,
            "limitations": list(LIMITATIONS),
            "sklearn_version": self.sklearn_version,
            "model_sha256_prefix": self.model_sha256_prefix,
            "metadata": metadata,
        }

    # ------------------------------------------------------------------
    # Properties / metadata helpers
    # ------------------------------------------------------------------

    @property
    def tehsil_data(self) -> gpd.GeoDataFrame:
        """Read-only view of the merged tehsil table (do not mutate)."""
        return self._tehsil_data

    def covered_provinces(self) -> list[str]:
        return list(COVERED_PROVINCES)

    def coverage_payload(self) -> dict[str, Any]:
        return {
            "provinces": list(COVERED_PROVINCES),
            "tehsil_count": len(self._tehsil_data),
        }

    def health_payload(self) -> dict[str, Any]:
        return {
            "status": "ok",
            "model_loaded": True,
            "tehsil_count": len(self._tehsil_data),
            "sklearn_version": self.sklearn_version,
            "model_sha256_prefix": self.model_sha256_prefix,
        }

    def model_info(self) -> dict[str, Any]:
        # Shallow copies are enough: values are immutable / read-only JSON data.
        info = dict(self._model_info)
        info["feature_importance"] = [dict(item) for item in self._feature_importance]
        info["test_metrics"] = dict(self._test_metrics)
        info["coverage"] = {
            "provinces": [dict(item) for item in self._coverage_provinces],
            "tehsil_count": len(self._tehsil_data),
            "excluded_areas": list(EXCLUDED_AREAS),
        }
        info["limitations"] = list(LIMITATIONS)
        return info

    def tehsil_summaries(self, include_geometry: bool = False) -> list[dict[str, Any]]:
        if not include_geometry:
            return [dict(item) for item in self._summaries]
        summaries: list[dict[str, Any]] = []
        for item in self._summaries:
            entry = dict(item)
            entry["geometry"] = self.get_geometry(item["tehsil_code"])["geometry"]
            summaries.append(entry)
        return summaries

    # ------------------------------------------------------------------
    # Coordinate lookup
    # ------------------------------------------------------------------

    def _project_point(self, latitude: float, longitude: float) -> Point:
        x, y = self._transformer.transform(longitude, latitude)
        return Point(float(x), float(y))

    def lookup_tehsil(self, latitude: float, longitude: float) -> dict[str, Any] | None:
        """Find the containing tehsil, including deterministic border handling."""
        point = self._project_point(latitude, longitude)
        candidate_positions = self._sindex.query(point, predicate="intersects")
        candidates = [int(index) for index in np.asarray(candidate_positions).tolist()]
        if not candidates:
            return None

        within = [index for index in candidates if point.within(self._geometries[index])]
        if within:
            # Exactly one within match is the normal case. If overlapping data
            # ever produced several, choose deterministically (lowest code).
            chosen = min(within, key=lambda index: self._codes[index])
            boundary_match = "within" if len(within) == 1 else "border"
        else:
            # Point lies exactly on a shared border (or on the outer boundary).
            chosen = min(candidates, key=lambda index: self._codes[index])
            boundary_match = "border"

        row = self._tehsil_data.iloc[chosen]
        features: dict[str, float] = {}
        for column in PREDICTOR_COLUMNS:
            value = float(row[column])
            if not np.isfinite(value):
                raise ValueError(f"Invalid predictor value: {column}")
            features[column] = value

        return {
            "tehsil_code": str(row["tehsil_code"]),
            "tehsil_name": str(row["tehsil_name"]),
            "district": str(row["district_name"]),
            "province": str(row["province_name"]),
            "features": features,
            "boundary_match": boundary_match,
        }

    # ------------------------------------------------------------------
    # Prediction
    # ------------------------------------------------------------------

    def _build_input_frame(self, features: dict[str, Any]) -> pd.DataFrame:
        missing = [column for column in PREDICTOR_COLUMNS if column not in features]
        if missing:
            raise ValueError(f"Missing predictors: {missing}")
        values: list[float] = []
        for column in PREDICTOR_COLUMNS:
            raw = features[column]
            if isinstance(raw, bool):
                raise ValueError(f"Invalid boolean value for {column}.")
            value = float(raw)
            if not np.isfinite(value):
                raise ValueError(f"Invalid numeric value for {column}.")
            values.append(value)
        return pd.DataFrame([values], columns=PREDICTOR_COLUMNS)

    def predict_tehsil(self, features: dict[str, Any]) -> dict[str, Any]:
        input_frame = self._build_input_frame(features)
        predicted_class = int(self.model.predict(input_frame)[0])
        probabilities = self.model.predict_proba(input_frame)[0]
        score = float(probabilities[self._class1_index])
        if predicted_class not in PREDICTED_CATEGORIES:
            raise ValueError(f"Unexpected predicted class: {predicted_class}")
        return {
            "assessment_level": ASSESSMENT_LEVEL,
            "predicted_class": predicted_class,
            "predicted_category": PREDICTED_CATEGORIES[predicted_class],
            "model_score_high_frequency": round(score, 4),
            "score_interpretation": SCORE_INTERPRETATION,
        }

    def explain(self, features: dict[str, Any]) -> dict[str, Any]:
        """Return the root-to-leaf decision path and leaf class distribution."""
        input_frame = self._build_input_frame(features)
        values = input_frame.iloc[0]
        tree = self.model.tree_
        classes = [int(value) for value in list(self.model.classes_)]
        node = 0
        path: list[dict[str, Any]] = []
        while True:
            feature_index = int(tree.feature[node])
            if feature_index < 0:
                break
            feature_name = PREDICTOR_COLUMNS[feature_index]
            threshold = float(tree.threshold[node])
            value = float(values.iloc[feature_index])
            left = value <= threshold
            path.append(
                {
                    "feature": feature_name,
                    "operator": "<=" if left else ">",
                    "threshold": threshold,
                    "value": value,
                }
            )
            node = int(tree.children_left[node] if left else tree.children_right[node])

        raw_distribution = np.asarray(tree.value[node], dtype=float).reshape(-1)
        total = float(raw_distribution.sum())
        if total > 0:
            normalised = raw_distribution / total
        else:
            normalised = raw_distribution
        leaf_distribution = {
            str(cls): float(prob) for cls, prob in zip(classes, normalised.tolist())
        }
        return {
            "path": path,
            "leaf_node_id": int(node),
            "leaf_class_distribution": leaf_distribution,
            "note": (
                "Decision path for the single Decision Tree classifier. Thresholds are "
                "internal tree splits, not calibrated flood probabilities."
            ),
        }

    def assess_coordinates(
        self,
        latitude: float,
        longitude: float,
        include_explanation: bool = False,
    ) -> dict[str, Any]:
        latitude = float(latitude)
        longitude = float(longitude)
        if not np.isfinite(latitude) or not -90 <= latitude <= 90:
            raise ValueError("Latitude must be between -90 and 90.")
        if not np.isfinite(longitude) or not -180 <= longitude <= 180:
            raise ValueError("Longitude must be between -180 and 180.")

        location = self.lookup_tehsil(latitude, longitude)
        if location is None:
            return {
                "status": "outside_coverage",
                "message": OUTSIDE_COVERAGE_MESSAGE,
            }

        prediction = self.predict_tehsil(location["features"])
        result: dict[str, Any] = {
            "status": "success",
            "assessment_level": ASSESSMENT_LEVEL,
            "location": {
                "tehsil_code": location["tehsil_code"],
                "tehsil_name": location["tehsil_name"],
                "district": location["district"],
                "province": location["province"],
            },
            "prediction": prediction,
            "tehsil_features": dict(location["features"]),
            "scope_warning": SCOPE_WARNING,
            "boundary_match": location["boundary_match"],
        }
        if include_explanation:
            result["explanation"] = self.explain(location["features"])
        return result

    # ------------------------------------------------------------------
    # Geometry
    # ------------------------------------------------------------------

    def get_geometry(self, tehsil_code: str) -> dict[str, Any]:
        code = str(tehsil_code)
        index = self._code_to_index.get(code)
        if index is None:
            raise KeyError(code)

        with self._geometry_lock:
            cached = self._geometry_cache.get(code)
        if cached is not None:
            return cached

        projected = gpd.GeoSeries([self._geometries[index]], crs=self._crs).to_crs("EPSG:4326").iloc[0]
        simplified_4326 = projected.simplify(
            GEOMETRY_SIMPLIFY_TOLERANCE_DEG, preserve_topology=True
        )
        row = self._tehsil_data.iloc[index]
        feature = {
            "type": "Feature",
            "id": code,
            "properties": {
                "tehsil_code": code,
                "tehsil_name": str(row["tehsil_name"]),
                "district": str(row["district_name"]),
                "province": str(row["province_name"]),
                "assessment_level": ASSESSMENT_LEVEL,
            },
            "geometry": dict(mapping(simplified_4326)),
        }
        with self._geometry_lock:
            self._geometry_cache[code] = feature
        return feature


def create_service(config: Config) -> FloodGuardService:
    """Create and validate the service, wrapping failures in ServiceLoadError."""
    config.validate()
    try:
        return FloodGuardService(config)
    except ServiceLoadError:
        raise
    except Exception as exc:
        raise ServiceLoadError(str(exc)) from exc
