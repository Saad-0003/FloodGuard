
import json
from pathlib import Path

import geopandas as gpd
import joblib
import numpy as np
import pandas as pd
from shapely.geometry import Point


# ------------------------------------------------------------
# PROJECT PATHS
# ------------------------------------------------------------

PROJECT_DIR = Path(__file__).resolve().parents[2]

MODEL_DIR = Path(__file__).resolve().parent

MODEL_PATH = MODEL_DIR / "floodguard_level1_decision_tree.joblib"

METADATA_PATH = MODEL_DIR / "model_metadata.json"

BOUNDARY_PATH = (
    PROJECT_DIR
    / "data"
    / "boundaries"
    / "study_area_tehsil_boundaries.gpkg"
)

FEATURE_PATH = (
    PROJECT_DIR
    / "processed"
    / "integrated_tehsil_features.csv"
)

BOUNDARY_LAYER = "study_area_tehsils"


# ------------------------------------------------------------
# MODEL PREDICTOR SCHEMA
# ------------------------------------------------------------

PREDICTOR_COLUMNS = [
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
    "twi_mean"
]


# ------------------------------------------------------------
# ASSESSMENT CLASS
# ------------------------------------------------------------

class FloodGuardLevel1Assessor:

    def __init__(self):

        required_files = [
            MODEL_PATH,
            METADATA_PATH,
            BOUNDARY_PATH,
            FEATURE_PATH
        ]

        for file_path in required_files:
            if not file_path.exists():
                raise FileNotFoundError(
                    f"Required FloodGuard file not found: {file_path}"
                )

        self.model = joblib.load(MODEL_PATH)

        with open(METADATA_PATH, "r", encoding="utf-8") as file:
            self.metadata = json.load(file)

        boundaries = gpd.read_file(
            BOUNDARY_PATH,
            layer=BOUNDARY_LAYER
        )

        features = pd.read_csv(FEATURE_PATH)

        boundary_columns = [
            "tehsil_code",
            "tehsil_name",
            "district_name",
            "province_name",
            "geometry"
        ]

        self.tehsil_data = boundaries[boundary_columns].merge(
            features,
            on="tehsil_code",
            how="inner",
            validate="one_to_one"
        )

        if len(self.tehsil_data) != 520:
            raise ValueError(
                "Expected 520 matched tehsils. "
                f"Found {len(self.tehsil_data)}."
            )

        if not self.tehsil_data["tehsil_code"].is_unique:
            raise ValueError("Duplicate tehsil codes detected.")

        if self.tehsil_data.crs is None:
            raise ValueError("Tehsil boundary CRS is missing.")

        missing_features = [
            column
            for column in PREDICTOR_COLUMNS
            if column not in self.tehsil_data.columns
        ]

        if missing_features:
            raise ValueError(
                f"Missing model predictors: {missing_features}"
            )

        self.tehsil_data = self.tehsil_data[
            boundary_columns + PREDICTOR_COLUMNS
        ]

    # --------------------------------------------------------
    # COORDINATE LOOKUP
    # --------------------------------------------------------

    def lookup_tehsil(self, latitude, longitude):

        latitude = float(latitude)
        longitude = float(longitude)

        if not np.isfinite(latitude) or not -90 <= latitude <= 90:
            raise ValueError(
                "Latitude must be between -90 and 90."
            )

        if not np.isfinite(longitude) or not -180 <= longitude <= 180:
            raise ValueError(
                "Longitude must be between -180 and 180."
            )

        gps_point = gpd.GeoDataFrame(
            {"request_id": [1]},
            geometry=[Point(longitude, latitude)],
            crs="EPSG:4326"
        )

        projected_point = gps_point.to_crs(
            self.tehsil_data.crs
        )

        match = gpd.sjoin(
            projected_point,
            self.tehsil_data,
            how="left",
            predicate="within"
        )

        if match.empty or pd.isna(match.iloc[0]["tehsil_code"]):
            return None

        if len(match) > 1:
            raise ValueError(
                "The coordinate matched multiple tehsil boundaries."
            )

        row = match.iloc[0]

        features = {}

        for column in PREDICTOR_COLUMNS:
            value = float(row[column])

            if not np.isfinite(value):
                raise ValueError(
                    f"Invalid predictor value: {column}"
                )

            features[column] = value

        return {
            "tehsil_code": str(row["tehsil_code"]),
            "tehsil_name": str(row["tehsil_name"]),
            "district_name": str(row["district_name"]),
            "province_name": str(row["province_name"]),
            "features": features
        }

    # --------------------------------------------------------
    # MODEL PREDICTION
    # --------------------------------------------------------

    def predict_tehsil(self, features):

        missing_features = [
            column
            for column in PREDICTOR_COLUMNS
            if column not in features
        ]

        if missing_features:
            raise ValueError(
                f"Missing predictors: {missing_features}"
            )

        input_data = {}

        for column in PREDICTOR_COLUMNS:
            value = float(features[column])

            if not np.isfinite(value):
                raise ValueError(
                    f"Invalid numeric value for {column}."
                )

            input_data[column] = value

        input_frame = pd.DataFrame(
            [input_data],
            columns=PREDICTOR_COLUMNS
        )

        predicted_class = int(
            self.model.predict(input_frame)[0]
        )

        probabilities = self.model.predict_proba(input_frame)[0]

        classes = list(self.model.classes_)

        if 1 not in classes:
            raise ValueError(
                "The trained model does not contain class 1."
            )

        high_frequency_index = classes.index(1)

        high_frequency_score = float(
            probabilities[high_frequency_index]
        )

        if predicted_class == 1:
            category = "Higher observed flood frequency"
        else:
            category = "Lower observed flood frequency"

        return {
            "assessment_level": "tehsil",
            "predicted_class": predicted_class,
            "predicted_category": category,
            "model_score_high_frequency": round(
                high_frequency_score, 4
            ),
            "score_interpretation": (
                "Model-estimated class probability; "
                "not a calibrated real-world flood probability."
            )
        }

    # --------------------------------------------------------
    # COMPLETE COORDINATE ASSESSMENT
    # --------------------------------------------------------

    def assess_coordinates(self, latitude, longitude):

        location = self.lookup_tehsil(
            latitude,
            longitude
        )

        if location is None:
            return {
                "status": "outside_coverage",
                "message": (
                    "The coordinates are outside the "
                    "FloodGuard AI study area."
                )
            }

        prediction = self.predict_tehsil(
            location["features"]
        )

        return {
            "status": "success",
            "assessment_level": "tehsil",
            "location": {
                "tehsil_code": location["tehsil_code"],
                "tehsil_name": location["tehsil_name"],
                "district": location["district_name"],
                "province": location["province_name"]
            },
            "prediction": prediction,
            "scope_warning": (
                "This assessment represents the entire containing "
                "tehsil, not an individual property or exact GPS point. "
                "It uses historical flood-frequency labels and does "
                "not represent current flood conditions."
            )
        }
