"""Flask API for the FloodGuard AI Level 1 tehsil-level Decision Tree model.

Run from the backend directory with the pinned virtual environment:

    python -m app

or with any WSGI server after importing ``create_app()``. Model assets are
loaded once during app creation.
"""

from __future__ import annotations

import json
import logging
import math
import re
import uuid
from typing import Any

from flask import Flask, current_app, g, jsonify, request
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from werkzeug.exceptions import RequestEntityTooLarge

from config import Config, ConfigError
from errors import ApiError, error_body, register_error_handlers
from floodguard_service import (
    MODEL_NAME,
    OBSERVATION_PERIOD,
    FloodGuardService,
    ServiceLoadError,
    create_service,
)

API_PREFIX = "/api/v1/floodguard"
MAX_BODY_BYTES = 2048
PLAIN_DECIMAL_RE = re.compile(r"^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$")


class StartupError(Exception):
    """Raised when startup must abort (production asset failure)."""


def _configure_logging(app: Flask) -> None:
    app.logger.setLevel(logging.INFO)
    if not logging.getLogger("floodguard").handlers:
        handler = logging.StreamHandler()
        handler.setFormatter(
            logging.Formatter("%(asctime)s %(levelname)s %(name)s %(message)s")
        )
        root = logging.getLogger()
        if not root.handlers:
            root.addHandler(handler)
        root.setLevel(logging.INFO)


def _reject_json_constant(value: str):
    raise ValueError(f"Invalid JSON constant: {value}")


def _parse_strict_json(raw: bytes) -> Any:
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise ApiError("INVALID_JSON", "Request body must be valid UTF-8 JSON.") from exc
    try:
        return json.loads(text, parse_constant=_reject_json_constant)
    except (ValueError, json.JSONDecodeError) as exc:
        raise ApiError("INVALID_JSON", "Request body must be valid JSON.") from exc


def _parse_coordinate(value: Any, field: str, minimum: float, maximum: float) -> tuple[float, float]:
    """Return (exact_value_for_lookup, rounded_echo_value)."""
    if value is None:
        raise ApiError("INVALID_TYPE", f"{field} must be a number, not null.", 400, field)
    if isinstance(value, bool):
        raise ApiError(
            "INVALID_TYPE",
            f"{field} must be a number, not a boolean.",
            400,
            field,
        )

    number: float
    if isinstance(value, (int, float)):
        try:
            number = float(value)
        except OverflowError as exc:
            raise ApiError("NON_FINITE", f"{field} must be a finite number.", 400, field) from exc
    elif isinstance(value, str):
        trimmed = value.strip()
        if not trimmed:
            raise ApiError("INVALID_TYPE", f"{field} must be a number, not empty.", 400, field)
        if not PLAIN_DECIMAL_RE.fullmatch(trimmed):
            raise ApiError(
                "INVALID_TYPE",
                f"{field} must be a plain decimal number.",
                400,
                field,
            )
        try:
            number = float(trimmed)
        except (ValueError, OverflowError) as exc:
            raise ApiError(
                "INVALID_TYPE",
                f"{field} must be a plain decimal number.",
                400,
                field,
            ) from exc
    else:
        raise ApiError(
            "INVALID_TYPE",
            f"{field} must be a number.",
            400,
            field,
        )

    if not math.isfinite(number):
        raise ApiError("NON_FINITE", f"{field} must be a finite number.", 400, field)
    if number < minimum or number > maximum:
        raise ApiError(
            "OUT_OF_RANGE",
            f"{field} must be between {minimum:g} and {maximum:g}.",
            400,
            field,
        )

    rounded = round(number, 6)
    if rounded == 0:
        rounded = 0.0
    return number, rounded


def _parse_bool_query(raw: str | None) -> bool:
    if raw is None:
        return False
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def _json_response(payload: Any, status: int = 200, cache_control: str = "no-store"):
    response = jsonify(payload)
    response.status_code = status
    response.headers["Cache-Control"] = cache_control
    return response


def create_app(config: Config | None = None, service: FloodGuardService | None = None) -> Flask:
    """Create the Flask application; loads model assets once."""
    if config is None:
        try:
            config = Config.from_env()
        except ConfigError as exc:
            raise StartupError(str(exc)) from exc

    app = Flask(__name__)
    app.config["FLOODGUARD_CONFIG"] = config
    app.config["MAX_CONTENT_LENGTH"] = config.max_body_bytes
    app.config["PROPAGATE_EXCEPTIONS"] = False
    _configure_logging(app)

    logger = app.logger

    service_error: str | None = None
    if service is None:
        try:
            service = create_service(config)
        except Exception as exc:  # startup asset/config failure
            service_error = str(exc)
            logger.error("startup_asset_load_failed error=%s", exc)
            if config.is_production:
                raise StartupError(f"FloodGuard backend failed to start: {exc}") from exc
            service = None

    app.extensions["floodguard"] = {
        "config": config,
        "service": service,
        "service_error": service_error,
    }

    # CORS: only configured origins, JSON POST/GET/OPTIONS.
    CORS(
        app,
        resources={
            r"/api/*": {
                "origins": list(config.allowed_origins),
                "methods": ["GET", "POST", "OPTIONS"],
                "allow_headers": ["Content-Type"],
                "expose_headers": ["X-Request-Id"],
                "supports_credentials": False,
                "send_wildcard": False,
            }
        },
    )

    limiter = Limiter(
        key_func=get_remote_address,
        app=app,
        storage_uri="memory://",
        default_limits=[],
        headers_enabled=False,
    )
    app.extensions["floodguard_limiter"] = limiter

    register_error_handlers(app)

    @app.before_request
    def assign_request_id() -> None:
        g.request_id = uuid.uuid4().hex

    @app.after_request
    def add_response_headers(response):
        request_id = getattr(g, "request_id", None) or uuid.uuid4().hex
        response.headers["X-Request-Id"] = request_id
        if "Cache-Control" not in response.headers:
            response.headers["Cache-Control"] = "no-store"
        return response

    def require_service() -> FloodGuardService:
        current_service = current_app.extensions["floodguard"]["service"]
        if current_service is None:
            raise ApiError(
                "MODEL_UNAVAILABLE",
                "The FloodGuard model is currently unavailable on this server.",
                503,
            )
        return current_service

    # ------------------------------------------------------------------
    # Routes
    # ------------------------------------------------------------------

    @app.get(f"{API_PREFIX}/health")
    def health():
        current_service = current_app.extensions["floodguard"]["service"]
        if current_service is None:
            return _json_response(
                {"status": "unavailable", "model_loaded": False}, status=503
            )
        return _json_response(current_service.health_payload(), status=200)

    # Root alias for platform health probes (Render, Fly.io, load balancers).
    app.add_url_rule("/health", endpoint="root_health", view_func=health, methods=["GET"])

    @app.get(f"{API_PREFIX}/model-info")
    def model_info():
        current_service = require_service()
        return _json_response(current_service.model_info(), status=200, cache_control="public, max-age=3600")

    @app.get(f"{API_PREFIX}/tehsils")
    def tehsils():
        current_service = require_service()
        raw_include = request.args.get("include_geometry")
        if raw_include is None:
            include_geometry = bool(config.include_geometry_default)
        else:
            include_geometry = _parse_bool_query(raw_include)
        summaries = current_service.tehsil_summaries(include_geometry=include_geometry)
        payload = {
            "status": "ok",
            "count": len(summaries),
            "assessment_level": "tehsil",
            "model_name": MODEL_NAME,
            "observation_period": OBSERVATION_PERIOD,
            "included_geometry": include_geometry,
            "tehsils": summaries,
        }
        return _json_response(payload, status=200, cache_control="public, max-age=3600")

    @app.get(f"{API_PREFIX}/tehsils/<string:tehsil_code>/geometry")
    def tehsil_geometry(tehsil_code: str):
        current_service = require_service()
        try:
            feature = current_service.get_geometry(tehsil_code)
        except KeyError as exc:
            raise ApiError(
                "NOT_FOUND",
                "No tehsil with that code exists in the study area.",
                404,
            ) from exc
        return _json_response(feature, status=200, cache_control="public, max-age=3600")

    @limiter.limit(config.rate_limit)
    def assess():
        current_service = require_service()

        if request.mimetype != "application/json":
            raise ApiError(
                "UNSUPPORTED_MEDIA_TYPE",
                "Content-Type must be application/json.",
                415,
            )

        content_length = request.content_length
        if content_length is not None and content_length > config.max_body_bytes:
            raise ApiError(
                "PAYLOAD_TOO_LARGE",
                "Request body exceeds the 2 KB limit.",
                413,
            )

        try:
            raw = request.get_data(cache=False)
        except RequestEntityTooLarge as exc:
            raise ApiError(
                "PAYLOAD_TOO_LARGE",
                "Request body exceeds the 2 KB limit.",
                413,
            ) from exc

        if len(raw) > config.max_body_bytes:
            raise ApiError(
                "PAYLOAD_TOO_LARGE",
                "Request body exceeds the 2 KB limit.",
                413,
            )
        if not raw.strip():
            raise ApiError("INVALID_JSON", "Request body must not be empty.", 400)

        payload = _parse_strict_json(raw)
        if not isinstance(payload, dict):
            raise ApiError("INVALID_JSON", "Request body must be a JSON object.", 400)

        for field in ("latitude", "longitude"):
            if field not in payload:
                raise ApiError("MISSING_FIELD", f"{field} is required.", 400, field)

        latitude, latitude_echo = _parse_coordinate(payload["latitude"], "latitude", -90, 90)
        longitude, longitude_echo = _parse_coordinate(payload["longitude"], "longitude", -180, 180)
        include_explanation = _parse_bool_query(request.args.get("include_explanation"))

        try:
            result = current_service.assess_coordinates(
                latitude,
                longitude,
                include_explanation=include_explanation,
            )
        except ValueError as exc:
            # Validated upstream; treat unexpected model-value failures as internal.
            raise RuntimeError(str(exc)) from exc

        query = {"latitude": latitude_echo, "longitude": longitude_echo}

        if result.get("status") == "outside_coverage":
            body: dict[str, Any] = {
                "status": "outside_coverage",
                "message": result["message"],
                "query": query,
                "coverage": current_service.coverage_payload(),
            }
            if latitude > 60 and longitude < 40:
                body["hint"] = "Latitude and longitude may be swapped."
            logger.info(
                "assess request_id=%s outcome=outside_coverage lat=%.2f lng=%.2f",
                g.request_id,
                latitude,
                longitude,
            )
            return _json_response(body, status=404)

        meta = {
            "model_name": MODEL_NAME,
            "observation_period": OBSERVATION_PERIOD,
            "request_id": g.request_id,
            "boundary_match": result.get("boundary_match", "within"),
        }
        body = {
            "status": "success",
            "assessment_level": result["assessment_level"],
            "location": result["location"],
            "prediction": result["prediction"],
            "tehsil_features": result["tehsil_features"],
            "scope_warning": result["scope_warning"],
            "query": query,
            "meta": meta,
        }
        if "explanation" in result:
            body["explanation"] = result["explanation"]

        logger.info(
            "assess request_id=%s outcome=success lat=%.2f lng=%.2f tehsil_code=%s",
            g.request_id,
            latitude,
            longitude,
            result["location"]["tehsil_code"],
        )
        return _json_response(body, status=200)

    app.add_url_rule(
        f"{API_PREFIX}/assess",
        endpoint="assess",
        view_func=assess,
        methods=["POST"],
    )

    return app


def main() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s %(message)s",
    )
    logger = logging.getLogger("floodguard")
    try:
        config = Config.from_env()
        app = create_app(config)
    except (ConfigError, StartupError) as exc:
        logger.error("startup_failed error=%s", exc)
        raise SystemExit(1) from exc

    host = config.host
    logger.info(
        "FloodGuard API listening on http://%s:%d (env=%s, rate_limit=%s)",
        host,
        config.port,
        config.environment,
        config.rate_limit,
    )
    try:
        from waitress import serve

        serve(app, host=host, port=config.port, threads=8)
    except ImportError:  # pragma: no cover - waitress is pinned in requirements
        logger.warning("waitress is not installed; falling back to Flask development server")
        app.run(host=host, port=config.port, threaded=True, debug=False)


if __name__ == "__main__":
    main()
