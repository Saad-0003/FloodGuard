"""Model assessment, golden-point, round-trip and border-determinism tests."""

from __future__ import annotations

import importlib.util
import math
from pathlib import Path

import pytest
from pyproj import Transformer

from tests.conftest import API_PREFIX, ASSESS_URL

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
    "twi_mean",
]

SCOPE_WARNING = (
    "This assessment represents the entire containing tehsil, not an individual "
    "property or exact GPS point. It uses historical flood-frequency labels and "
    "does not represent current flood conditions."
)

SCORE_INTERPRETATION = (
    "Model-estimated class probability; not a calibrated real-world flood probability."
)

COVERED_PROVINCES = ["Punjab", "Sindh", "Khyber Pakhtunkhwa", "Balochistan"]

GOLDEN_SUCCESS_POINTS = [
    pytest.param(27.7052, 68.8574, "Sukkur", "PK72305", 1, 0.659, id="Sukkur"),
    pytest.param(31.5204, 74.3587, "Lahore Cantt", "PK61701", 1, 1.0, id="Lahore"),
    pytest.param(24.8607, 67.0011, "Liyari Town", "PK72102", 0, 0.4915, id="Karachi"),
    pytest.param(34.77, 72.36, "Babuzai", "PK53201", 0, 0.3126, id="Swat"),
]

GOLDEN_OUTSIDE_POINTS = [
    pytest.param(33.6844, 73.0479, id="Islamabad"),
    pytest.param(35.92, 74.31, id="Gilgit"),
    pytest.param(28.6, 77.2, id="Delhi"),
    pytest.param(20, 65, id="Arabian Sea"),
]

ALL_GOLDEN_POINTS = [
    (27.7052, 68.8574),
    (31.5204, 74.3587),
    (24.8607, 67.0011),
    (34.77, 72.36),
    (33.6844, 73.0479),
    (35.92, 74.31),
    (28.6, 77.2),
    (20, 65),
]


# ---------------------------------------------------------------------------
# Golden points via the API
# ---------------------------------------------------------------------------

@pytest.mark.parametrize(
    "lat,lng,tehsil_name,tehsil_code,predicted_class,score",
    GOLDEN_SUCCESS_POINTS,
)
def test_golden_success_points(
    client,
    lat: float,
    lng: float,
    tehsil_name: str,
    tehsil_code: str,
    predicted_class: int,
    score: float,
):
    resp = client.post(ASSESS_URL, json={"latitude": lat, "longitude": lng})
    assert resp.status_code == 200, resp.get_data(as_text=True)
    assert resp.headers.get("Cache-Control") == "no-store"
    assert resp.headers.get("X-Request-Id")
    body = resp.get_json()

    assert body["status"] == "success"
    assert body["assessment_level"] == "tehsil"
    assert body["location"] == {
        "tehsil_code": tehsil_code,
        "tehsil_name": tehsil_name,
        "district": body["location"]["district"],
        "province": body["location"]["province"],
    }
    assert body["location"]["province"] in COVERED_PROVINCES
    assert body["location"]["district"]

    prediction = body["prediction"]
    assert prediction["assessment_level"] == "tehsil"
    assert prediction["predicted_class"] == predicted_class
    assert isinstance(prediction["predicted_class"], int)
    assert prediction["predicted_category"] == (
        "Higher observed flood frequency"
        if predicted_class == 1
        else "Lower observed flood frequency"
    )
    assert prediction["model_score_high_frequency"] == pytest.approx(score, abs=1e-4)
    assert prediction["score_interpretation"] == SCORE_INTERPRETATION

    assert body["scope_warning"] == SCOPE_WARNING
    assert body["query"] == {"latitude": lat, "longitude": lng}

    meta = body["meta"]
    assert meta["model_name"] == "Decision Tree"
    assert meta["observation_period"] == "2022–2025"
    assert meta["request_id"] == resp.headers["X-Request-Id"]
    assert meta["boundary_match"] in {"within", "border"}

    features = body["tehsil_features"]
    assert set(features.keys()) == set(PREDICTOR_COLUMNS)
    assert len(features) == 14
    for feature, value in features.items():
        assert isinstance(value, (int, float)) and not isinstance(value, bool), feature
        assert math.isfinite(value), feature


@pytest.mark.parametrize("lat,lng", GOLDEN_OUTSIDE_POINTS)
def test_golden_outside_points(client, lat: float, lng: float):
    resp = client.post(ASSESS_URL, json={"latitude": lat, "longitude": lng})
    assert resp.status_code == 404
    body = resp.get_json()
    assert body["status"] == "outside_coverage"
    assert body["message"]
    assert body["query"] == {"latitude": lat, "longitude": lng}
    assert body["coverage"] == {
        "provinces": COVERED_PROVINCES,
        "tehsil_count": 520,
    }


def test_scope_warning_and_score_interpretation_are_exact_golden_text(client):
    resp = client.post(ASSESS_URL, json={"latitude": 27.7052, "longitude": 68.8574})
    assert resp.status_code == 200
    body = resp.get_json()
    assert body["scope_warning"] == (
        "This assessment represents the entire containing tehsil, not an individual "
        "property or exact GPS point. It uses historical flood-frequency labels and "
        "does not represent current flood conditions."
    )
    assert body["prediction"]["score_interpretation"] == (
        "Model-estimated class probability; not a calibrated real-world flood probability."
    )


# ---------------------------------------------------------------------------
# Equality with the shipped assessor
# ---------------------------------------------------------------------------

def _load_shipped_assessor(base_config):
    path = base_config.shipped_assessor_path.resolve()
    assert path.is_file()
    spec = importlib.util.spec_from_file_location("shipped_assessor_for_tests", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.FloodGuardLevel1Assessor()


@pytest.mark.parametrize("lat,lng", ALL_GOLDEN_POINTS)
def test_service_matches_shipped_assessor(base_config, service, lat: float, lng: float):
    shipped = _load_shipped_assessor(base_config)
    expected = shipped.assess_coordinates(lat, lng)
    actual = service.assess_coordinates(lat, lng)

    if expected["status"] == "outside_coverage":
        assert actual["status"] == "outside_coverage"
        assert actual["message"] == expected["message"]
        return

    assert actual["status"] == "success"
    assert actual["assessment_level"] == expected["assessment_level"]
    assert actual["location"] == expected["location"]
    assert actual["scope_warning"] == expected["scope_warning"]
    assert actual["prediction"]["assessment_level"] == expected["prediction"]["assessment_level"]
    assert actual["prediction"]["predicted_class"] == expected["prediction"]["predicted_class"]
    assert (
        actual["prediction"]["predicted_category"]
        == expected["prediction"]["predicted_category"]
    )
    assert actual["prediction"]["score_interpretation"] == expected["prediction"]["score_interpretation"]
    assert actual["prediction"]["model_score_high_frequency"] == pytest.approx(
        expected["prediction"]["model_score_high_frequency"], abs=1e-12
    )
    # The shipped assessor omits the tehsil_features dict from its return value;
    # verify the service's features against the stored predictor row it uses.
    features = actual["tehsil_features"]
    assert set(features.keys()) == set(PREDICTOR_COLUMNS)
    code = expected["location"]["tehsil_code"]
    row = service.tehsil_data.loc[service.tehsil_data["tehsil_code"] == code].iloc[0]
    for key in PREDICTOR_COLUMNS:
        assert features[key] == pytest.approx(float(row[key]), abs=1e-12)
    assert list(service.model.feature_names_in_) == PREDICTOR_COLUMNS
    assert service.metadata["predictors"] == PREDICTOR_COLUMNS


# ---------------------------------------------------------------------------
# All 520 tehsils round-trip
# ---------------------------------------------------------------------------

def test_all_520_tehsils_round_trip(client, service):
    frame = service.tehsil_data
    assert len(frame) == 520
    transformer = Transformer.from_crs(frame.crs, "EPSG:4326", always_xy=True)

    failures: list[dict] = []
    seen_codes: set[str] = set()
    for code, geometry in zip(frame["tehsil_code"].astype(str).tolist(), frame.geometry.tolist()):
        rep = geometry.representative_point()  # interior point in boundary CRS
        lng, lat = transformer.transform(rep.x, rep.y)
        resp = client.post(ASSESS_URL, json={"latitude": lat, "longitude": lng})
        if resp.status_code != 200:
            failures.append(
                {
                    "code": code,
                    "status": resp.status_code,
                    "body": resp.get_data(as_text=True)[:300],
                }
            )
            continue
        body = resp.get_json()
        if body.get("status") != "success":
            failures.append({"code": code, "body_status": body.get("status")})
            continue
        returned_code = body["location"]["tehsil_code"]
        if returned_code != code:
            failures.append({"code": code, "returned": returned_code})
            continue
        seen_codes.add(returned_code)

    assert not failures, f"{len(failures)} round-trip failures: {failures[:5]}"
    assert len(seen_codes) == 520


# ---------------------------------------------------------------------------
# Outside coverage: ICT, Gilgit-Baltistan, AJK, foreign
# ---------------------------------------------------------------------------

@pytest.mark.parametrize(
    "label,lat,lng",
    [
        ("Islamabad ICT", 33.6844, 73.0479),
        ("Rawalpindi-adjacent ICT", 33.72, 73.08),
        ("Gilgit", 35.92, 74.31),
        ("Skardu Gilgit-Baltistan", 35.30, 75.63),
        ("Muzaffarabad AJK", 34.37, 73.47),
        ("Mirpur AJK", 33.15, 73.75),
        ("Delhi India", 28.6, 77.2),
        ("Kathmandu Nepal", 27.7172, 85.324),
        ("London UK", 51.5074, -0.1278),
        ("New York USA", 40.7128, -74.006),
        ("Arabian Sea", 20, 65),
        ("Indian Ocean", 10, 70),
    ],
)
def test_outside_coverage_regions(client, label: str, lat: float, lng: float):
    resp = client.post(ASSESS_URL, json={"latitude": lat, "longitude": lng})
    assert resp.status_code == 404, f"{label}: {resp.status_code} {resp.get_data(as_text=True)[:200]}"
    body = resp.get_json()
    assert body["status"] == "outside_coverage", label
    assert body["coverage"]["tehsil_count"] == 520
    assert body["coverage"]["provinces"] == COVERED_PROVINCES


# ---------------------------------------------------------------------------
# Border point determinism
# ---------------------------------------------------------------------------

BORDER_LAT = 26.53024235412264
BORDER_LNG = 65.15048730000001


def test_border_point_is_deterministic_and_uses_lowest_code(client, service):
    point = service._project_point(BORDER_LAT, BORDER_LNG)
    candidate_indices = [int(index) for index in service._sindex.query(point, predicate="intersects")]
    candidate_codes = sorted(service._codes[index] for index in candidate_indices)
    assert len(candidate_codes) >= 2, f"expected shared border candidates, got {candidate_codes}"
    assert "PK20101" in candidate_codes
    expected_code = min(candidate_codes)
    assert expected_code == "PK20101"

    payloads = []
    for _ in range(4):
        resp = client.post(ASSESS_URL, json={"latitude": BORDER_LAT, "longitude": BORDER_LNG})
        assert resp.status_code == 200, resp.get_data(as_text=True)
        body = resp.get_json()
        assert body["status"] == "success"
        assert body["location"]["tehsil_code"] == expected_code
        assert body["meta"]["boundary_match"] == "border"
        request_id = body["meta"]["request_id"]
        assert request_id == resp.headers["X-Request-Id"]
        stripped = {k: v for k, v in body.items() if k != "meta"}
        stripped["meta"] = {k: v for k, v in body["meta"].items() if k != "request_id"}
        payloads.append(stripped)

    for payload in payloads[1:]:
        assert payload == payloads[0]

    lookup = service.lookup_tehsil(BORDER_LAT, BORDER_LNG)
    assert lookup is not None
    assert lookup["tehsil_code"] == expected_code
    assert lookup["boundary_match"] == "border"


# ---------------------------------------------------------------------------
# Optional decision-path explanation
# ---------------------------------------------------------------------------

def test_explanation_is_off_by_default(client):
    resp = client.post(ASSESS_URL, json={"latitude": 27.7052, "longitude": 68.8574})
    assert resp.status_code == 200
    assert "explanation" not in resp.get_json()

    resp_false = client.post(
        f"{ASSESS_URL}?include_explanation=false",
        json={"latitude": 27.7052, "longitude": 68.8574},
    )
    assert resp_false.status_code == 200
    assert "explanation" not in resp_false.get_json()


def test_explanation_decision_path_when_requested(client):
    resp = client.post(
        f"{ASSESS_URL}?include_explanation=true",
        json={"latitude": 27.7052, "longitude": 68.8574},
    )
    assert resp.status_code == 200, resp.get_data(as_text=True)
    body = resp.get_json()
    explanation = body.get("explanation")
    assert isinstance(explanation, dict)
    steps = explanation["path"]
    assert isinstance(steps, list) and len(steps) >= 1
    for step in steps:
        assert step["feature"] in PREDICTOR_COLUMNS
        assert step["operator"] in {"<=", ">"}
        assert isinstance(step["threshold"], (int, float))
        assert math.isfinite(step["threshold"])
        assert isinstance(step["value"], (int, float))
        assert math.isfinite(step["value"])
    assert isinstance(explanation["leaf_node_id"], int)
    distribution = explanation["leaf_class_distribution"]
    assert set(distribution.keys()) == {"0", "1"}
    for value in distribution.values():
        assert 0 <= value <= 1
    assert sum(distribution.values()) == pytest.approx(1.0, abs=1e-9)
    assert "Decision Tree" in explanation["note"]


@pytest.mark.parametrize("lat,lng", [(31.5204, 74.3587), (24.8607, 67.0011), (34.77, 72.36)])
def test_explanation_matches_predicted_class_for_other_goldens(client, lat: float, lng: float):
    resp = client.post(
        f"{ASSESS_URL}?include_explanation=true",
        json={"latitude": lat, "longitude": lng},
    )
    assert resp.status_code == 200
    body = resp.get_json()
    predicted = str(body["prediction"]["predicted_class"])
    distribution = body["explanation"]["leaf_class_distribution"]
    assert distribution[predicted] >= max(distribution.values())
