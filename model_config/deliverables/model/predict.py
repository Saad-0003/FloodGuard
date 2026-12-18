
from pathlib import Path
import json
import joblib
import numpy as np
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = BASE_DIR / "floodguard_level1_decision_tree.joblib"
METADATA_PATH = BASE_DIR / "model_metadata.json"

# Load model and metadata
model = joblib.load(MODEL_PATH)

with open(METADATA_PATH, "r") as file:
    metadata = json.load(file)

FEATURES = metadata["predictors"]

def predict_tehsil(tehsil_features):
    """
    Predict historical flood-frequency category for one tehsil.

    Parameters
    ----------
    tehsil_features : dict
        Dictionary containing all 14 model predictors.

    Returns
    -------
    dict
        Tehsil-level classification and model score.
    """

    if not isinstance(tehsil_features, dict):
        raise TypeError("tehsil_features must be a dictionary.")

    missing_features = [
        feature for feature in FEATURES
        if feature not in tehsil_features
    ]

    if missing_features:
        raise ValueError(
            "Missing required features: "
            + ", ".join(missing_features)
        )

    values = []

    for feature in FEATURES:
        value = tehsil_features[feature]

        if isinstance(value, bool):
            raise ValueError(
                f"Feature {feature} must be numeric, not boolean."
            )

        try:
            numeric_value = float(value)
        except (TypeError, ValueError):
            raise ValueError(
                f"Feature {feature} must be numeric."
            )

        if not np.isfinite(numeric_value):
            raise ValueError(
                f"Feature {feature} must be finite."
            )

        values.append(numeric_value)

    input_data = pd.DataFrame(
        [values],
        columns=FEATURES
    )

    prediction = int(model.predict(input_data)[0])
    probability = float(
        model.predict_proba(input_data)[0][1]
    )

    if prediction == 1:
        category = "Higher observed flood frequency"
    else:
        category = "Lower observed flood frequency"

    return {
        "assessment_level": "tehsil",
        "predicted_class": prediction,
        "predicted_category": category,
        "model_score_high_frequency": round(probability, 4),
        "score_interpretation": (
            "Model-estimated class probability; "
            "not a calibrated real-world flood probability."
        ),
        "scope_warning": (
            "This result represents the entire containing tehsil, "
            "not an individual property or exact GPS point. "
            "It is based on historical flood-frequency labels "
            "and does not represent current flood conditions."
        )
    }


if __name__ == "__main__":
    print("FloodGuard AI Level 1 inference module loaded.")
    print("Required predictors:", len(FEATURES))
