"""Shared pytest fixtures for the FloodGuard Flask API tests."""

from __future__ import annotations

import sys
from dataclasses import replace
from pathlib import Path

import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app import create_app  # noqa: E402
from config import Config  # noqa: E402
from floodguard_service import create_service  # noqa: E402

API_PREFIX = "/api/v1/floodguard"
ASSESS_URL = f"{API_PREFIX}/assess"


@pytest.fixture(scope="session")
def base_config() -> Config:
    """Deterministic default config pointing at the shipped model_config folder."""
    return Config.from_env({})


@pytest.fixture(scope="session")
def test_config(base_config: Config) -> Config:
    """Config with a very high rate limit so functional tests never trip 429."""
    return replace(base_config, rate_limit="100000/minute")


@pytest.fixture(scope="session")
def service(test_config: Config):
    """Load the real shipped model once for the whole test session."""
    return create_service(test_config)


@pytest.fixture(scope="session")
def app(test_config: Config, service):
    return create_app(test_config, service)


@pytest.fixture()
def client(app):
    return app.test_client()
