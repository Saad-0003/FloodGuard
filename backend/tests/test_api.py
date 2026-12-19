"""Endpoint, contract, CORS, rate-limit, startup-failure and concurrency tests."""

from __future__ import annotations

import concurrent.futures
import logging
import math
import os
import subprocess
import sys
from dataclasses import replace
from pathlib import Path

import pytest

from app import StartupError, create_app
from tests.conftest import API_PREFIX, ASSESS_URL, BACKEND_DIR

HEALTH_URL = f"{API_PREFIX}/health"
MODEL_INFO_URL = f"{API_PREFIX}/model-info"
TEHSILS_URL = f"{API_PREFIX}/tehsils"
GEOMETRY_URL = f"{API_PREFIX}/tehsils/PK72305/geometry"

COVERED_PROVINCES = ["Punjab", "Sindh", "Khyber Pakhtunkhwa", "Balochistan"]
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


# ---------------------------------------------------------------------------
# /health
# ---------------------------------------------------------------------------

def test_health(client):
    resp = client.get(HEALTH_URL)
    assert resp.status_code == 200
    assert resp.headers.get("X-Request-Id")
    assert resp.mimetype == "application/json"
    body = resp.get_json()
    assert body["status"] == "ok"
    assert body["model_loaded"] is True
    assert body["tehsil_count"] == 520
    assert body["sklearn_version"] == "1.6.1"
    assert isinstance(body["model_sha256_prefix"], str)
    assert len(body["model_sha256_prefix"]) == 12
    assert all(c in "0123456789abcdef" for c in body["model_sha256_prefix"])


def test_root_health_alias(client):
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.get_json() == client.get(HEALTH_URL).get_json()


# ---------------------------------------------------------------------------
# /model-info
# ---------------------------------------------------------------------------

def test_model_info(client):
    resp = client.get(MODEL_INFO_URL)
    assert resp.status_code == 200
    assert resp.headers.get("X-Request-Id")
    assert resp.headers.get("Cache-Control") == "public, max-age=3600"
    body = resp.get_json()

    assert body["status"] == "ok"
    assert body["model_name"] == "Decision Tree"
    assert body["assessment_level"] == "tehsil"
    assert body["observation_period"] == "2022–2025"
    assert body["training_records"] == 442
    assert body["test_records"] == 78
    assert body["predictor_count"] == 14
    assert body["predictors"] == PREDICTOR_COLUMNS

    importance = body["feature_importance"]
    assert len(importance) == 14
    by_feature = {entry["feature"]: entry["importance"] for entry in importance}
    assert set(by_feature) == set(PREDICTOR_COLUMNS)
    assert by_feature["aspect_flat_percentage"] == pytest.approx(0.7934, abs=1e-3)
    for value in by_feature.values():
        assert math.isfinite(value) and 0 <= value <= 1

    metrics = body["test_metrics"]
    assert metrics["accuracy"] == pytest.approx(0.84615, abs=1e-4)
    assert metrics["precision"] == pytest.approx(0.95556, abs=1e-4)
    assert metrics["recall"] == pytest.approx(0.81132, abs=1e-4)
    assert metrics["f1"] == pytest.approx(0.87755, abs=1e-4)
    assert metrics["roc_auc"] == pytest.approx(0.94981, abs=1e-4)
    assert metrics["pr_auc"] == pytest.approx(0.97325, abs=1e-4)
    assert "364/78" in body["test_metrics_note"]

    coverage = body["coverage"]
    assert coverage["tehsil_count"] == 520
    assert coverage["provinces"] == [
        {"name": "Punjab", "tehsil_count": 139},
        {"name": "Sindh", "tehsil_count": 125},
        {"name": "Khyber Pakhtunkhwa", "tehsil_count": 153},
        {"name": "Balochistan", "tehsil_count": 103},
    ]
    assert any("Islamabad" in area for area in coverage["excluded_areas"])
    assert any("Gilgit" in area for area in coverage["excluded_areas"])
    assert any("Kashmir" in area for area in coverage["excluded_areas"])

    attribution = body["attribution"]
    assert attribution["flood_labels"]["doi"] == "10.5281/zenodo.20100773"
    assert attribution["flood_labels"]["url"] == "https://doi.org/10.5281/zenodo.20100773"
    assert attribution["raster_features"]["doi"] == "10.5281/zenodo.20200726"
    assert attribution["raster_features"]["url"] == "https://doi.org/10.5281/zenodo.20200726"
    assert "Umer" in attribution["flood_labels"]["citation"]
    assert "Waleed" in attribution["raster_features"]["citation"]

    assert isinstance(body["limitations"], list) and len(body["limitations"]) >= 5
    assert body["sklearn_version"] == "1.6.1"
    assert body["metadata"]["predictors"] == PREDICTOR_COLUMNS


# ---------------------------------------------------------------------------
# /tehsils
# ---------------------------------------------------------------------------

def test_tehsils_returns_all_520_summaries(client):
    resp = client.get(TEHSILS_URL)
    assert resp.status_code == 200
    assert resp.headers.get("X-Request-Id")
    assert resp.headers.get("Cache-Control") == "public, max-age=3600"
    body = resp.get_json()

    assert body["status"] == "ok"
    assert body["count"] == 520
    assert body["assessment_level"] == "tehsil"
    assert body["included_geometry"] is False
    assert body["model_name"] == "Decision Tree"
    assert body["observation_period"] == "2022–2025"
    tehsils = body["tehsils"]
    assert isinstance(tehsils, list) and len(tehsils) == 520

    codes: set[str] = set()
    class_counts = {0: 0, 1: 0}
    score_one = 0
    for entry in tehsils:
        assert isinstance(entry["tehsil_code"], str) and entry["tehsil_code"]
        assert isinstance(entry["tehsil_name"], str) and entry["tehsil_name"]
        assert isinstance(entry["district"], str) and entry["district"]
        assert entry["province"] in COVERED_PROVINCES
        centroid = entry["centroid"]
        assert isinstance(centroid["latitude"], (int, float))
        assert isinstance(centroid["longitude"], (int, float))
        assert 23 <= centroid["latitude"] <= 38
        assert 60 <= centroid["longitude"] <= 80
        assert entry["predicted_class"] in (0, 1)
        assert isinstance(entry["predicted_class"], int)
        class_counts[entry["predicted_class"]] += 1
        assert isinstance(entry["predicted_category"], str) and entry["predicted_category"]
        score = entry["model_score_high_frequency"]
        assert isinstance(score, (int, float)) and not isinstance(score, bool)
        assert 0 <= score <= 1
        if score == 1.0:
            score_one += 1
        assert "geometry" not in entry
        codes.add(entry["tehsil_code"])

    assert len(codes) == 520
    assert class_counts == {0: 207, 1: 313}
    assert score_one == 223


def test_tehsils_with_geometry(client):
    resp = client.get(f"{TEHSILS_URL}?include_geometry=true")
    assert resp.status_code == 200
    body = resp.get_json()
    assert body["included_geometry"] is True
    assert len(body["tehsils"]) == 520
    for entry in body["tehsils"]:
        geometry = entry["geometry"]
        assert geometry["type"] in {"Polygon", "MultiPolygon"}
        assert isinstance(geometry["coordinates"], list) and geometry["coordinates"]


def test_tehsils_include_geometry_default_config(base_config, service):
    cfg = replace(base_config, include_geometry_default=True, rate_limit="10000/minute")
    app = create_app(cfg, service)
    client = app.test_client()
    body = client.get(TEHSILS_URL).get_json()
    assert body["included_geometry"] is True
    assert "geometry" in body["tehsils"][0]
    # Explicit false query overrides the default.
    body_false = client.get(f"{TEHSILS_URL}?include_geometry=false").get_json()
    assert body_false["included_geometry"] is False
    assert "geometry" not in body_false["tehsils"][0]


# ---------------------------------------------------------------------------
# /tehsils/<code>/geometry
# ---------------------------------------------------------------------------

def _iter_positions(coordinates):
    if (
        isinstance(coordinates, list)
        and len(coordinates) >= 2
        and all(isinstance(value, (int, float)) and not isinstance(value, bool) for value in coordinates[:2])
        and not isinstance(coordinates[0], list)
    ):
        yield coordinates
        return
    if isinstance(coordinates, list):
        for item in coordinates:
            yield from _iter_positions(item)


def test_geometry_returns_valid_simplified_geojson(client):
    resp = client.get(GEOMETRY_URL)
    assert resp.status_code == 200
    assert resp.headers.get("X-Request-Id")
    assert resp.headers.get("Cache-Control") == "public, max-age=3600"
    feature = resp.get_json()
    assert feature["type"] == "Feature"
    assert feature["id"] == "PK72305"
    props = feature["properties"]
    assert props["tehsil_code"] == "PK72305"
    assert props["tehsil_name"] == "Sukkur"
    assert props["district"] == "Sukkur"
    assert props["province"] == "Sindh"
    assert props["assessment_level"] == "tehsil"
    geometry = feature["geometry"]
    assert geometry["type"] in {"Polygon", "MultiPolygon"}
    positions = list(_iter_positions(geometry["coordinates"]))
    assert len(positions) >= 4
    for position in positions:
        assert len(position) >= 2
        lng, lat = position[0], position[1]
        assert math.isfinite(lng) and math.isfinite(lat)
        assert 60 <= lng <= 80
        assert 23 <= lat <= 38

    # Repeated requests return identical content.
    assert client.get(GEOMETRY_URL).get_json() == feature


def test_geometry_unknown_code_returns_404(client):
    for code in ("UNKNOWN", "PK00000", "does-not-exist"):
        resp = client.get(f"{API_PREFIX}/tehsils/{code}/geometry")
        assert resp.status_code == 404
        body = resp.get_json()
        assert body["status"] == "error"
        assert body["error"]["code"] == "NOT_FOUND"
        assert resp.headers.get("X-Request-Id")
        assert resp.headers.get("Cache-Control") == "no-store"


# ---------------------------------------------------------------------------
# CORS
# ---------------------------------------------------------------------------

@pytest.mark.parametrize("origin", ["http://localhost:3000", "http://127.0.0.1:3000"])
def test_cors_preflight_allowed_origin(client, origin: str):
    resp = client.open(
        ASSESS_URL,
        method="OPTIONS",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "Content-Type",
        },
    )
    assert resp.status_code in (200, 204)
    assert resp.headers.get("Access-Control-Allow-Origin") == origin
    allow_methods = resp.headers.get("Access-Control-Allow-Methods", "")
    for method in ("POST", "GET", "OPTIONS"):
        assert method in allow_methods
    allow_headers = resp.headers.get("Access-Control-Allow-Headers", "").lower()
    assert "content-type" in allow_headers
    assert "X-Request-Id" in resp.headers


def test_cors_preflight_disallowed_origin_has_no_allow_origin(client):
    resp = client.open(
        ASSESS_URL,
        method="OPTIONS",
        headers={
            "Origin": "http://evil.example",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "Content-Type",
        },
    )
    assert resp.headers.get("Access-Control-Allow-Origin") != "http://evil.example"
    assert resp.headers.get("Access-Control-Allow-Origin") is None


def test_cors_actual_request_headers(client):
    origin = "http://localhost:3000"
    resp = client.post(
        ASSESS_URL,
        json={"latitude": 27.7052, "longitude": 68.8574},
        headers={"Origin": origin},
    )
    assert resp.status_code == 200
    assert resp.headers.get("Access-Control-Allow-Origin") == origin
    assert resp.headers.get("X-Request-Id")
    exposed = resp.headers.get("Access-Control-Expose-Headers", "")
    assert "X-Request-Id" in exposed


# ---------------------------------------------------------------------------
# Rate limiting
# ---------------------------------------------------------------------------

def test_rate_limit_returns_429_standard_error(base_config, service):
    cfg = replace(base_config, rate_limit="2/minute")
    app = create_app(cfg, service)
    client = app.test_client()
    payload = {"latitude": 27.7052, "longitude": 68.8574}

    for _ in range(2):
        ok = client.post(ASSESS_URL, json=payload)
        assert ok.status_code == 200

    limited = client.post(ASSESS_URL, json=payload)
    assert limited.status_code == 429
    body = limited.get_json()
    assert body == {
        "status": "error",
        "error": {
            "code": "RATE_LIMITED",
            "message": "Too many requests, try again in a moment.",
        },
    }
    assert limited.headers.get("X-Request-Id")
    assert limited.headers.get("Cache-Control") == "no-store"
    assert "Traceback" not in limited.get_data(as_text=True)


def test_rate_limit_does_not_apply_to_health(base_config, service):
    cfg = replace(base_config, rate_limit="1/minute")
    app = create_app(cfg, service)
    client = app.test_client()
    payload = {"latitude": 27.7052, "longitude": 68.8574}
    assert client.post(ASSESS_URL, json=payload).status_code == 200
    assert client.post(ASSESS_URL, json=payload).status_code == 429
    for _ in range(3):
        assert client.get(HEALTH_URL).status_code == 200


# ---------------------------------------------------------------------------
# Request IDs and logging hygiene
# ---------------------------------------------------------------------------

def test_request_ids_are_unique_and_present_on_all_responses(client):
    ids = []
    for _ in range(5):
        resp = client.get(HEALTH_URL)
        ids.append(resp.headers.get("X-Request-Id"))
    non_error = client.get("/definitely-not-found").headers.get("X-Request-Id")
    error = client.post(ASSESS_URL, json={"latitude": 27.7052, "longitude": 68.8574}).headers.get(
        "X-Request-Id"
    )
    ids.extend([non_error, error])
    assert all(isinstance(value, str) and len(value) >= 16 for value in ids)
    assert len(set(ids)) == len(ids)


def test_info_logs_round_coordinates_to_two_decimals(client, caplog):
    caplog.set_level(logging.INFO)
    resp = client.post(ASSESS_URL, json={"latitude": 27.7052, "longitude": 68.8574})
    assert resp.status_code == 200
    request_id = resp.headers["X-Request-Id"]
    messages = [record.getMessage() for record in caplog.records]
    matching = [message for message in messages if "outcome=success" in message and "lat=" in message]
    assert matching, messages
    line = "\n".join(matching)
    assert f"request_id={request_id}" in line
    assert "lat=27.71" in line
    assert "lng=68.86" in line
    assert "27.7052" not in line
    assert "68.8574" not in line

    caplog.clear()
    resp_out = client.post(ASSESS_URL, json={"latitude": 28.612345, "longitude": 77.209876})
    assert resp_out.status_code == 404
    messages = [record.getMessage() for record in caplog.records]
    outside = [message for message in messages if "outcome=outside_coverage" in message]
    assert outside
    line = "\n".join(outside)
    assert "lat=28.61" in line
    assert "lng=77.21" in line
    assert "28.612345" not in line


def test_internal_error_is_json_without_stack_trace_or_paths(client, service, monkeypatch, caplog):
    caplog.set_level(logging.INFO)

    def boom(*_args, **_kwargs):
        raise RuntimeError("simulated internal failure in E:\\secret\\floodguard_service.py")

    monkeypatch.setattr(service, "assess_coordinates", boom)
    resp = client.post(ASSESS_URL, json={"latitude": 27.7052, "longitude": 68.8574})
    assert resp.status_code == 500
    assert resp.mimetype == "application/json"
    body = resp.get_json()
    assert body == {
        "status": "error",
        "error": {
            "code": "INTERNAL_ERROR",
            "message": "An internal server error occurred.",
        },
    }
    text = resp.get_data(as_text=True)
    assert "Traceback" not in text
    assert "floodguard_service" not in text
    assert "secret" not in text
    request_id = resp.headers["X-Request-Id"]
    assert request_id
    assert any(request_id in record.getMessage() for record in caplog.records)


# ---------------------------------------------------------------------------
# Startup failure handling
# ---------------------------------------------------------------------------

def _broken_config(base_config, environment: str):
    return replace(
        base_config,
        environment=environment,
        model_path=base_config.model_root / "deliberately_missing_model.joblib",
    )


def test_startup_failure_development_mode_stays_up_with_503(base_config):
    app = create_app(_broken_config(base_config, "development"))
    client = app.test_client()

    health = client.get(HEALTH_URL)
    assert health.status_code == 503
    assert health.get_json() == {"status": "unavailable", "model_loaded": False}
    assert health.headers.get("X-Request-Id")

    model_endpoints = [
        ("GET", MODEL_INFO_URL),
        ("GET", TEHSILS_URL),
        ("GET", GEOMETRY_URL),
    ]
    for method, url in model_endpoints:
        resp = client.open(url, method=method)
        assert resp.status_code == 503, url
        body = resp.get_json()
        assert body["status"] == "error"
        assert body["error"]["code"] == "MODEL_UNAVAILABLE"
        assert resp.headers.get("X-Request-Id")

    assess = client.post(ASSESS_URL, json={"latitude": 27.7052, "longitude": 68.8574})
    assert assess.status_code == 503
    assert assess.get_json()["status"] == "error"
    assert assess.get_json()["error"]["code"] == "MODEL_UNAVAILABLE"
    assert assess.headers.get("X-Request-Id")
    # Validation happens after service availability, so even bad input returns 503.
    bad = client.post(ASSESS_URL, data=b"not-json", content_type="application/json")
    assert bad.status_code == 503
    assert bad.get_json()["error"]["code"] == "MODEL_UNAVAILABLE"


def test_startup_failure_production_mode_raises(base_config):
    with pytest.raises(StartupError):
        create_app(_broken_config(base_config, "production"))


def test_startup_failure_production_cli_exits_nonzero(base_config):
    missing = base_config.model_root / "deliberately_missing_model.joblib"
    env = os.environ.copy()
    env.update(
        {
            "FLOODGUARD_ENV": "production",
            "FLOODGUARD_MODEL_PATH": str(missing),
            "PYTHONIOENCODING": "utf-8",
        }
    )
    env.pop("FLOODGUARD_MODEL_ROOT", None)
    result = subprocess.run(
        [sys.executable, "app.py"],
        cwd=str(BACKEND_DIR),
        env=env,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=60,
    )
    assert result.returncode != 0
    combined = (result.stdout or "") + (result.stderr or "")
    assert "startup" in combined.lower() or "missing" in combined.lower()
    assert "Traceback" not in combined or "StartupError" not in combined


# ---------------------------------------------------------------------------
# Concurrency
# ---------------------------------------------------------------------------

def test_concurrent_requests_identical_results(app):
    payload = {"latitude": 27.7052, "longitude": 68.8574}

    def call(_index: int):
        client = app.test_client()
        resp = client.post(ASSESS_URL, json=payload)
        body = resp.get_json()
        return resp.status_code, resp.headers.get("X-Request-Id"), body

    workers = 24
    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as pool:
        results = list(pool.map(call, range(workers)))

    statuses = [item[0] for item in results]
    request_ids = [item[1] for item in results]
    bodies = [item[2] for item in results]
    assert all(status == 200 for status in statuses), statuses
    assert len(set(request_ids)) == workers
    assert all(body["status"] == "success" for body in bodies)

    normalized = []
    for body in bodies:
        copy = {key: value for key, value in body.items() if key != "meta"}
        copy["meta"] = {key: value for key, value in body["meta"].items() if key != "request_id"}
        normalized.append(copy)
    first = normalized[0]
    assert first["location"]["tehsil_code"] == "PK72305"
    assert first["prediction"]["model_score_high_frequency"] == pytest.approx(0.659, abs=1e-4)
    assert all(item == first for item in normalized[1:])
    assert all(body["meta"]["request_id"] == rid for body, rid in zip(bodies, request_ids))
