"""Typed API errors and JSON error handlers for the FloodGuard Flask API.

Responses never include stack traces or filesystem paths. Unexpected errors
are logged server-side with the request id and returned as INTERNAL_ERROR.
"""

from __future__ import annotations

from typing import Any

from flask import Flask, g, jsonify
from werkzeug.exceptions import HTTPException


class ApiError(Exception):
    """An expected API failure with a stable machine-readable code."""

    def __init__(
        self,
        code: str,
        message: str,
        http_status: int = 400,
        field: str | None = None,
    ) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.http_status = http_status
        self.field = field


def error_body(code: str, message: str, field: str | None = None) -> dict[str, Any]:
    error: dict[str, Any] = {"code": code, "message": message}
    if field:
        error["field"] = field
    return {"status": "error", "error": error}


def _current_request_id() -> str:
    return str(getattr(g, "request_id", "unknown"))


def register_error_handlers(app: Flask) -> None:
    """Attach JSON handlers for ApiError, HTTP errors and unexpected errors."""

    logger = app.logger

    @app.errorhandler(ApiError)
    def handle_api_error(error: ApiError):
        payload = error_body(error.code, error.message, error.field)
        return jsonify(payload), error.http_status

    @app.errorhandler(404)
    def handle_not_found(_error: HTTPException):
        return jsonify(error_body("NOT_FOUND", "The requested endpoint was not found.")), 404

    @app.errorhandler(405)
    def handle_method_not_allowed(_error: HTTPException):
        return (
            jsonify(error_body("METHOD_NOT_ALLOWED", "Method not allowed for this endpoint.")),
            405,
        )

    @app.errorhandler(413)
    def handle_payload_too_large(_error: HTTPException):
        return (
            jsonify(error_body("PAYLOAD_TOO_LARGE", "Request body exceeds the 2 KB limit.")),
            413,
        )

    @app.errorhandler(415)
    def handle_unsupported_media_type(_error: HTTPException):
        return (
            jsonify(
                error_body(
                    "UNSUPPORTED_MEDIA_TYPE",
                    "Content-Type must be application/json.",
                )
            ),
            415,
        )

    @app.errorhandler(429)
    def handle_rate_limited(_error: HTTPException):
        return (
            jsonify(
                error_body(
                    "RATE_LIMITED",
                    "Too many requests, try again in a moment.",
                )
            ),
            429,
        )

    @app.errorhandler(HTTPException)
    def handle_other_http(error: HTTPException):
        status = int(error.code or 500)
        if status >= 500:
            logger.exception(
                "http_error request_id=%s status=%s", _current_request_id(), status
            )
            return jsonify(error_body("INTERNAL_ERROR", "An internal server error occurred.")), 500
        return (
            jsonify(error_body("INVALID_JSON", error.description or "Bad request.")),
            status,
        )

    @app.errorhandler(Exception)
    def handle_unexpected(error: Exception):
        logger.exception("unhandled_error request_id=%s", _current_request_id())
        return (
            jsonify(
                error_body(
                    "INTERNAL_ERROR",
                    "An internal server error occurred.",
                )
            ),
            500,
        )
