"""Runtime configuration for the FloodGuard AI Level 1 Flask API.

All asset paths are derived from ``FLOODGUARD_MODEL_ROOT`` using the original
shipped sub-layout, with optional per-file overrides. Configuration is
validated at startup so missing assets fail fast with a clear message.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from typing import Mapping

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent
REPO_ROOT = BACKEND_DIR.parent
DEFAULT_MODEL_ROOT = REPO_ROOT / "model_config"

# Original shipped sub-layout (relative to the model root folder).
MODEL_REL_PATH = Path("deliverables") / "model" / "floodguard_level1_decision_tree.joblib"
METADATA_REL_PATH = Path("deliverables") / "model" / "model_metadata.json"
ASSESSOR_REL_PATH = Path("deliverables") / "model" / "coordinate_assessment.py"
BOUNDARY_REL_PATH = Path("data") / "boundaries" / "study_area_tehsil_boundaries.gpkg"
FEATURES_REL_PATH = Path("processed") / "integrated_tehsil_features.csv"
VISUALS_REL_DIR = Path("deliverables") / "final_model_visuals"
IMPORTANCE_CSV_NAME = "feature_importance.csv"
METRICS_CSV_NAME = "final_model_test_metrics.csv"

DEFAULT_ALLOWED_ORIGINS = "http://localhost:3000,http://127.0.0.1:3000"
DEFAULT_HOST = "0.0.0.0"
DEFAULT_PORT = 8000
DEFAULT_RATE_LIMIT = "60/minute"


class ConfigError(Exception):
    """Raised when configuration is invalid or required assets are missing."""


def _resolve_path(raw: str | None, default: Path) -> Path:
    if raw is None or not raw.strip():
        return default.resolve()
    candidate = Path(raw.strip()).expanduser()
    if not candidate.is_absolute():
        candidate = (REPO_ROOT / candidate).resolve()
    return candidate


def _parse_bool(raw: str | None, default: bool) -> bool:
    if raw is None or not raw.strip():
        return default
    value = raw.strip().lower()
    if value in {"1", "true", "yes", "on"}:
        return True
    if value in {"0", "false", "no", "off"}:
        return False
    raise ConfigError(f"Invalid boolean value: {raw!r}. Use true or false.")


def _parse_origins(raw: str | None) -> tuple[str, ...]:
    value = (raw if raw is not None else DEFAULT_ALLOWED_ORIGINS).strip()
    if not value:
        return ()
    return tuple(origin.strip().rstrip("/") for origin in value.split(",") if origin.strip())


@dataclass(frozen=True)
class Config:
    """Immutable backend configuration."""

    model_root: Path
    model_path: Path
    metadata_path: Path
    boundary_path: Path
    features_path: Path
    visuals_dir: Path
    allowed_origins: tuple[str, ...] = ("http://localhost:3000", "http://127.0.0.1:3000")
    host: str = DEFAULT_HOST
    port: int = DEFAULT_PORT
    rate_limit: str = DEFAULT_RATE_LIMIT
    include_geometry_default: bool = False
    environment: str = "development"
    max_body_bytes: int = 2048

    @property
    def is_production(self) -> bool:
        return self.environment.strip().lower() in {"production", "prod"}

    @property
    def uses_shipped_layout(self) -> bool:
        """True when all four asset paths match the shipped default layout."""
        root = DEFAULT_MODEL_ROOT.resolve()
        return (
            self.model_path == (root / MODEL_REL_PATH).resolve()
            and self.metadata_path == (root / METADATA_REL_PATH).resolve()
            and self.boundary_path == (root / BOUNDARY_REL_PATH).resolve()
            and self.features_path == (root / FEATURES_REL_PATH).resolve()
        )

    @property
    def shipped_assessor_path(self) -> Path:
        return self.model_root / ASSESSOR_REL_PATH

    @property
    def importance_csv_path(self) -> Path:
        return self.visuals_dir / IMPORTANCE_CSV_NAME

    @property
    def metrics_csv_path(self) -> Path:
        return self.visuals_dir / METRICS_CSV_NAME

    def missing_asset_files(self) -> list[Path]:
        required = [self.model_path, self.metadata_path, self.boundary_path, self.features_path]
        return [path for path in required if not path.is_file()]

    def validate(self) -> None:
        missing = self.missing_asset_files()
        if missing:
            listing = ", ".join(str(path) for path in missing)
            raise ConfigError(
                "FloodGuard model assets are missing. Set FLOODGUARD_MODEL_ROOT to the "
                f"shipped model_config folder or override individual paths. Missing: {listing}"
            )
        if not (1 <= self.port <= 65535):
            raise ConfigError(f"PORT must be between 1 and 65535, got {self.port}.")
        if not self.host:
            raise ConfigError("HOST must not be empty.")
        if not self.allowed_origins:
            raise ConfigError("ALLOWED_ORIGINS must contain at least one origin.")

    @classmethod
    def from_env(cls, environ: Mapping[str, str] | None = None) -> "Config":
        # Load backend/.env once without overriding real environment variables.
        load_dotenv(BACKEND_DIR / ".env", override=False)
        env: Mapping[str, str] = os.environ if environ is None else environ

        model_root = _resolve_path(env.get("FLOODGUARD_MODEL_ROOT") or None, DEFAULT_MODEL_ROOT)
        model_path = _resolve_path(env.get("FLOODGUARD_MODEL_PATH"), model_root / MODEL_REL_PATH)
        metadata_path = _resolve_path(env.get("FLOODGUARD_METADATA_PATH"), model_root / METADATA_REL_PATH)
        boundary_path = _resolve_path(env.get("FLOODGUARD_BOUNDARY_PATH"), model_root / BOUNDARY_REL_PATH)
        features_path = _resolve_path(env.get("FLOODGUARD_FEATURES_PATH"), model_root / FEATURES_REL_PATH)
        visuals_dir = _resolve_path(env.get("FLOODGUARD_VISUALS_DIR"), model_root / VISUALS_REL_DIR)

        host = (env.get("HOST") or DEFAULT_HOST).strip() or DEFAULT_HOST
        raw_port = (env.get("PORT") or str(DEFAULT_PORT)).strip()
        try:
            port = int(raw_port)
        except ValueError as exc:
            raise ConfigError(f"PORT must be an integer, got {raw_port!r}.") from exc

        environment = (env.get("FLOODGUARD_ENV") or env.get("APP_ENV") or "development").strip().lower()
        rate_limit = (env.get("RATE_LIMIT") or DEFAULT_RATE_LIMIT).strip()
        if not rate_limit:
            raise ConfigError("RATE_LIMIT must not be empty (use e.g. 60/minute).")

        raw_origins = env.get("ALLOWED_ORIGINS")
        allowed_origins = _parse_origins(raw_origins)

        return cls(
            model_root=model_root,
            model_path=model_path,
            metadata_path=metadata_path,
            boundary_path=boundary_path,
            features_path=features_path,
            visuals_dir=visuals_dir,
            allowed_origins=allowed_origins,
            host=host,
            port=port,
            rate_limit=rate_limit,
            include_geometry_default=_parse_bool(env.get("INCLUDE_GEOMETRY_DEFAULT"), False),
            environment=environment,
            max_body_bytes=2048,
        )
