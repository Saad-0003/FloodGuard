"""Input validation and error-contract tests for POST /assess."""

from __future__ import annotations

import json

import pytest

from tests.conftest import API_PREFIX, ASSESS_URL

COVERED_PROVINCES = ["Punjab", "Sindh", "Khyber Pakhtunkhwa", "Balochistan"]


def _assert_error(resp, status: int, code: str, field: str | None = None) -> dict:
    assert resp.status_code == status, resp.get_data(as_text=True)
    assert resp.mimetype == "application/json"
    payload = resp.get_json()
    assert isinstance(payload, dict)
    assert payload["status"] == "error"
    assert isinstance(payload.get("error"), dict)
    assert payload["error"]["code"] == code
    assert isinstance(payload["error"]["message"], str) and payload["error"]["message"]
    if field is None:
        assert "field" not in payload["error"]
    else:
        assert payload["error"]["field"] == field
    assert resp.headers.get("X-Request-Id")
    assert resp.headers.get("Cache-Control") == "no-store"
    body_text = resp.get_data(as_text=True)
    for forbidden in ("Traceback", "backend\\", "backend/", "File \""):
        assert forbidden not in body_text
    return payload


# ---------------------------------------------------------------------------
# Content-Type handling
# ---------------------------------------------------------------------------

@pytest.mark.parametrize(
    "content_type",
    [None, "text/plain", "application/x-www-form-urlencoded", "application/problem+json"],
)
def test_wrong_content_type_returns_415(client, content_type: str | None):
    kwargs: dict = {"data": json.dumps({"latitude": 27.7052, "longitude": 68.8574})}
    if content_type is not None:
        kwargs["content_type"] = content_type
    resp = client.post(ASSESS_URL, **kwargs)
    _assert_error(resp, 415, "UNSUPPORTED_MEDIA_TYPE")


def test_json_content_type_with_charset_is_accepted(client):
    resp = client.post(
        ASSESS_URL,
        data=json.dumps({"latitude": 27.7052, "longitude": 68.8574}),
        content_type="application/json; charset=utf-8",
    )
    assert resp.status_code == 200
    assert resp.get_json()["status"] == "success"


# ---------------------------------------------------------------------------
# Body parsing and required fields
# ---------------------------------------------------------------------------

@pytest.mark.parametrize(
    "label,raw",
    [
        ("empty", b""),
        ("whitespace", b"   \n\t "),
        ("malformed", b'{"latitude": 27.7,'),
        ("array", b"[27.7052, 68.8574]"),
        ("string", b'"hello"'),
        ("number", b"42"),
        ("null", b"null"),
        ("true", b"true"),
        ("nan_literal", b'{"latitude": NaN, "longitude": 68.8}'),
        ("infinity_literal", b'{"latitude": Infinity, "longitude": 68.8}'),
        ("neg_infinity_literal", b'{"latitude": -Infinity, "longitude": 68.8}'),
        ("invalid_utf8", b'{"latitude": 27.7\xff, "longitude": 68.8}'),
        ("trailing_garbage", b'{"latitude": 27.7, "longitude": 68.8} extra'),
    ],
)
def test_invalid_json_bodies(client, label: str, raw: bytes):
    resp = client.post(ASSESS_URL, data=raw, content_type="application/json")
    _assert_error(resp, 400, "INVALID_JSON")


@pytest.mark.parametrize(
    "body,field",
    [
        ({}, "latitude"),
        ({"longitude": 68.8574}, "latitude"),
        ({"latitude": 27.7052}, "longitude"),
        ({"latitude": 27.7052, "extra": 1}, "longitude"),
    ],
)
def test_missing_fields(client, body: dict, field: str):
    resp = client.post(ASSESS_URL, json=body)
    _assert_error(resp, 400, "MISSING_FIELD", field)


# ---------------------------------------------------------------------------
# Invalid types and values
# ---------------------------------------------------------------------------

INVALID_TYPE_VALUES = [
    None,
    "",
    "   ",
    "abc",
    "1e999",
    "NaN",
    "Infinity",
    "-Infinity",
    "0x1A",
    "0x10",
    "27,7",
    "27.7.1",
    "27.7°",
    True,
    False,
    [],
    [27.7],
    {},
    {"value": 27.7},
]


@pytest.mark.parametrize("value", INVALID_TYPE_VALUES, ids=lambda v: repr(v))
def test_invalid_latitude_types(client, value):
    resp = client.post(ASSESS_URL, json={"latitude": value, "longitude": 68.8574})
    _assert_error(resp, 400, "INVALID_TYPE", "latitude")


@pytest.mark.parametrize("value", INVALID_TYPE_VALUES, ids=lambda v: repr(v))
def test_invalid_longitude_types(client, value):
    resp = client.post(ASSESS_URL, json={"latitude": 27.7052, "longitude": value})
    _assert_error(resp, 400, "INVALID_TYPE", "longitude")


@pytest.mark.parametrize(
    "label,raw,field",
    [
        ("lat_overflow_exp", b'{"latitude": 1e999, "longitude": 68.8574}', "latitude"),
        ("lng_overflow_exp", b'{"latitude": 27.7052, "longitude": 1e999}', "longitude"),
        ("lat_overflow_neg", b'{"latitude": -1e999, "longitude": 68.8574}', "latitude"),
        (
            "huge_integer_lat",
            ('{"latitude": 1' + "0" * 400 + ', "longitude": 68.8574}').encode(),
            "latitude",
        ),
    ],
)
def test_non_finite_numeric_values(client, label: str, raw: bytes, field: str):
    assert len(raw) < 2048
    resp = client.post(ASSESS_URL, data=raw, content_type="application/json")
    payload = resp.get_json()
    if payload.get("error", {}).get("code") == "INVALID_JSON":
        # Python's json parser rejects extremely long integers before parsing.
        _assert_error(resp, 400, "INVALID_JSON")
    else:
        _assert_error(resp, 400, "NON_FINITE", field)


@pytest.mark.parametrize(
    "body,field",
    [
        ({"latitude": 95, "longitude": 68.8574}, "latitude"),
        ({"latitude": -95, "longitude": 68.8574}, "latitude"),
        ({"latitude": 90.0001, "longitude": 68.8574}, "latitude"),
        ({"latitude": -90.0001, "longitude": 68.8574}, "latitude"),
        ({"latitude": 27.7052, "longitude": 200}, "longitude"),
        ({"latitude": 27.7052, "longitude": -200}, "longitude"),
        ({"latitude": 27.7052, "longitude": 180.0001}, "longitude"),
        ({"latitude": 27.7052, "longitude": -180.0001}, "longitude"),
        ({"latitude": 91, "longitude": 181}, "latitude"),
    ],
)
def test_out_of_range_coordinates(client, body: dict, field: str):
    resp = client.post(ASSESS_URL, json=body)
    _assert_error(resp, 400, "OUT_OF_RANGE", field)


# ---------------------------------------------------------------------------
# Payload size limits
# ---------------------------------------------------------------------------

def test_oversized_body_returns_413(client):
    body = {"latitude": 27.7052, "longitude": 68.8574, "padding": "x" * 3000}
    resp = client.post(ASSESS_URL, data=json.dumps(body), content_type="application/json")
    assert len(json.dumps(body).encode()) > 2048
    _assert_error(resp, 413, "PAYLOAD_TOO_LARGE")


def test_very_long_numeric_string_returns_413(client):
    body = {"latitude": "9" * 3000, "longitude": 68.8574}
    resp = client.post(ASSESS_URL, data=json.dumps(body), content_type="application/json")
    _assert_error(resp, 413, "PAYLOAD_TOO_LARGE")


def test_body_just_under_limit_is_parsed(client):
    # Under 2 KB, a very long numeric string is a finite-value/type failure,
    # never a 500 error.
    body = {"latitude": "1" * 1900, "longitude": 68.8574}
    raw = json.dumps(body)
    assert len(raw.encode()) < 2048
    resp = client.post(ASSESS_URL, data=raw, content_type="application/json")
    assert resp.status_code in (400, 413)
    payload = resp.get_json()
    assert payload["status"] == "error"
    assert payload["error"]["code"] in {"NON_FINITE", "INVALID_TYPE"}


# ---------------------------------------------------------------------------
# Accepted forms and edge coordinates
# ---------------------------------------------------------------------------

@pytest.mark.parametrize(
    "lat,lng",
    [
        ("27.7052", "68.8574"),
        (" 27.7052 ", " 68.8574 "),
        ("+27.7052", "68.8574"),
        ("27.7052", "68.8574"),
    ],
)
def test_plain_decimal_strings_are_accepted(client, lat, lng):
    resp = client.post(ASSESS_URL, json={"latitude": lat, "longitude": lng})
    assert resp.status_code == 200, resp.get_data(as_text=True)
    payload = resp.get_json()
    assert payload["status"] == "success"
    assert payload["location"]["tehsil_name"] == "Sukkur"
    assert payload["location"]["tehsil_code"] == "PK72305"


def test_unknown_extra_fields_are_ignored(client):
    resp = client.post(
        ASSESS_URL,
        json={
            "latitude": 27.7052,
            "longitude": 68.8574,
            "name": "ignored",
            "nested": {"a": [1, 2, 3]},
        },
    )
    assert resp.status_code == 200
    assert resp.get_json()["status"] == "success"


def test_query_is_echoed_rounded_to_six_decimals(client):
    resp = client.post(
        ASSESS_URL, json={"latitude": 27.7052123456, "longitude": 68.8574678912}
    )
    assert resp.status_code == 200, resp.get_data(as_text=True)
    query = resp.get_json()["query"]
    assert query["latitude"] == pytest.approx(27.705212, abs=1e-9)
    assert query["longitude"] == pytest.approx(68.857468, abs=1e-9)
    # JSON numbers must be emitted as numbers, not strings.
    assert isinstance(query["latitude"], float)
    assert isinstance(query["longitude"], float)

    outside = client.post(
        ASSESS_URL, json={"latitude": 28.6123456789, "longitude": 77.2098765432}
    )
    assert outside.status_code == 404
    outside_query = outside.get_json()["query"]
    assert outside_query["latitude"] == pytest.approx(28.612346, abs=1e-9)
    assert outside_query["longitude"] == pytest.approx(77.209877, abs=1e-9)


@pytest.mark.parametrize(
    "lat,lng",
    [
        (0, 0),
        (0, 180),
        (0, -180),
        (90, 0),
        (-90, 0),
        (90, 180),
        (-90, -180),
        (-90, 68.8574),
    ],
)
def test_poles_antimeridian_and_zero_are_valid_but_outside_coverage(client, lat: float, lng: float):
    resp = client.post(ASSESS_URL, json={"latitude": lat, "longitude": lng})
    assert resp.status_code == 404
    payload = resp.get_json()
    assert payload["status"] == "outside_coverage"
    assert payload["message"]
    assert payload["query"] == {"latitude": float(lat), "longitude": float(lng)}
    assert payload["coverage"]["provinces"] == COVERED_PROVINCES
    assert payload["coverage"]["tehsil_count"] == 520
    assert resp.headers.get("X-Request-Id")
    assert resp.headers.get("Cache-Control") == "no-store"


# ---------------------------------------------------------------------------
# Outside coverage contract and swapped-coordinate hint
# ---------------------------------------------------------------------------

def test_outside_coverage_response_contract(client):
    resp = client.post(ASSESS_URL, json={"latitude": 28.6, "longitude": 77.2})
    assert resp.status_code == 404
    payload = resp.get_json()
    assert payload["status"] == "outside_coverage"
    assert isinstance(payload["message"], str) and payload["message"]
    assert payload["query"] == {"latitude": 28.6, "longitude": 77.2}
    assert payload["coverage"] == {
        "provinces": COVERED_PROVINCES,
        "tehsil_count": 520,
    }
    assert "hint" not in payload
    assert resp.headers.get("Cache-Control") == "no-store"
    assert resp.headers.get("X-Request-Id")


@pytest.mark.parametrize(
    "lat,lng",
    [
        (68.8574, 27.7052),
        (68.8574, 24.8607),
        (74.3587, 31.5204),
        (70.0, 30.0),
    ],
)
def test_swapped_coordinate_hint(client, lat: float, lng: float):
    resp = client.post(ASSESS_URL, json={"latitude": lat, "longitude": lng})
    assert resp.status_code == 404
    payload = resp.get_json()
    assert payload["status"] == "outside_coverage"
    assert payload.get("hint") == "Latitude and longitude may be swapped."


@pytest.mark.parametrize(
    "lat,lng",
    [
        (33.6844, 73.0479),  # Islamabad (ICT)
        (35.92, 74.31),  # Gilgit
        (28.6, 77.2),  # Delhi
        (20, 65),  # Arabian Sea
        (70.0, 50.0),  # far north, longitude >= 40 (no hint)
    ],
)
def test_hint_only_for_likely_swapped_coordinates(client, lat: float, lng: float):
    resp = client.post(ASSESS_URL, json={"latitude": lat, "longitude": lng})
    assert resp.status_code == 404
    assert resp.get_json()["status"] == "outside_coverage"
    assert "hint" not in resp.get_json()


# ---------------------------------------------------------------------------
# Method / route handling
# ---------------------------------------------------------------------------

def test_get_assess_returns_405_json(client):
    resp = client.get(ASSESS_URL)
    _assert_error(resp, 405, "METHOD_NOT_ALLOWED")


@pytest.mark.parametrize("method", ["put", "patch", "delete"])
def test_other_methods_on_assess_return_405_json(client, method: str):
    resp = getattr(client, method)(ASSESS_URL)
    _assert_error(resp, 405, "METHOD_NOT_ALLOWED")


def test_unknown_routes_return_json_404(client):
    for path in (f"{API_PREFIX}/does-not-exist", "/api/v1/unknown", "/not-a-route"):
        resp = client.get(path)
        _assert_error(resp, 404, "NOT_FOUND")
        assert resp.get_json()["error"]["message"]
