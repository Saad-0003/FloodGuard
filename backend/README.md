# FloodGuard AI — Level 1 Flask API

Flask service that serves the shipped **Level 1 tehsil-level Decision Tree** in
`../model_config/`. It accepts a WGS84 GPS point, finds the containing tehsil in the
shipped boundary layer, and returns the genuine Decision Tree prediction for that
tehsil (2022–2025 observed flood-frequency labels).

> **Scope:** the result describes an entire tehsil, not a property or exact GPS point.
> It is historical observed flood frequency, not a live or current flood prediction.
> The score is a Decision Tree class probability, not a calibrated real-world flood
> probability.

The shipped model files under `model_config/` are **not modified** by this backend.
See [Attribution](#attribution) below.

---

## Requirements

- **Python 3.12** (tested with 3.12.14)
- The shipped `model_config/` folder at the repository root (model `.joblib`,
  `model_metadata.json`, tehsil boundaries `.gpkg`, integrated tehsil features `.csv`,
  and `deliverables/final_model_visuals/*.csv`)
- `scikit-learn==1.6.1` (pinned — the `.joblib` was trained with this version, so
  loading it does not emit an `InconsistentVersionWarning`)

All Python dependencies are pinned in `requirements.txt` (runtime) and
`requirements-dev.txt` (tests).

---

## Setup

The backend uses its own virtual environment at `backend/.venv`.

### Windows PowerShell

```powershell
# from the repository root
uv venv --seed --python 3.12 backend\.venv      # or: py -3.12 -m venv backend\.venv
uv pip install --python backend\.venv\Scripts\python.exe -r backend\requirements-dev.txt
# without uv:
# backend\.venv\Scripts\python.exe -m pip install -r backend\requirements-dev.txt
```

### macOS / Linux

```bash
# from the repository root
uv venv --seed --python 3.12 backend/.venv      # or: python3.12 -m venv backend/.venv
uv pip install --python backend/.venv/bin/python -r backend/requirements-dev.txt
# without uv:
# backend/.venv/bin/python -m pip install -r backend/requirements-dev.txt
```

Create an optional local env file from the example:

```powershell
Copy-Item backend\.env.example backend\.env
```

```bash
cp backend/.env.example backend/.env
```

---

## Run

From the repository root:

```powershell
npm run backend
```

or directly (from `backend/`):

```powershell
backend\.venv\Scripts\python.exe app.py
```

```bash
backend/.venv/bin/python app.py
```

`app.py` serves with **waitress** (production WSGI server, 8 threads) on
`http://0.0.0.0:8000` by default. It never starts Flask's debug server.

### Production WSGI (gunicorn / Procfile)

`wsgi.py` exposes `app` for any WSGI server. `backend/Procfile` and `backend/wsgi.py`
support deploying with `backend/` as the service root; the repo-root `Procfile` and
`requirements.txt` support deploying from the repository root:

```bash
# from backend/ (or with backend/ as the service root)
gunicorn --bind 0.0.0.0:${PORT:-8000} --workers 1 --threads 4 --timeout 120 wsgi:app

# from the repository root
gunicorn --pythonpath backend --bind 0.0.0.0:${PORT:-8000} --workers 1 --threads 4 --timeout 120 wsgi:app
```

`gunicorn` is installed automatically on non-Windows hosts via `requirements.txt`;
waitress remains the cross-platform server for `python app.py`. Run with a single
worker: each worker loads its own full copy of the model, boundary layer and tehsil
features, and the Flask-Limiter rate-limit store is in-memory per process.

**Cold-start behaviour:** model assets (Decision Tree `.joblib`, GeoPandas boundary
layer and tehsil feature CSV) are loaded and validated once at import/startup.
On small free-tier instances the first boot or wake-up after sleeping can take tens of
seconds; platform health probes should use `/health` (root alias) or
`/api/v1/floodguard/health` and allow a generous startup grace period. The frontend
default request timeout is 30 s (`NEXT_PUBLIC_API_TIMEOUT_MS`) and surfaces a
retryable offline/cold-start message if the backend is not awake yet.

The model assets are loaded and validated **once** at startup. Expected startup logs
include the listening URL; unexpected failures never return stack traces or file paths
to clients (details are logged server-side with the request id).

### Startup failure policy

- `FLOODGUARD_ENV=production` (or `APP_ENV=production`): missing/invalid assets or
  configuration abort startup with a non-zero exit code and a logged error.
- Development (default): the server stays up; `GET /health` (and the root `/health`
  alias) returns `503 {"status":"unavailable","model_loaded":false}` and every model
  endpoint returns `503` with `error.code = "MODEL_UNAVAILABLE"`.

---

## Configuration

Environment variables (see `backend/.env.example`; `backend/.env` is loaded without
overriding variables already set in the process):

| Variable | Default | Purpose |
| --- | --- | --- |
| `FLOODGUARD_MODEL_ROOT` | `<repo>/model_config` | Folder using the shipped layout; sub-paths are derived from it. Relative paths resolve from the repo root. |
| `FLOODGUARD_MODEL_PATH` | `<root>/deliverables/model/floodguard_level1_decision_tree.joblib` | Per-file override |
| `FLOODGUARD_METADATA_PATH` | `<root>/deliverables/model/model_metadata.json` | Per-file override |
| `FLOODGUARD_BOUNDARY_PATH` | `<root>/data/boundaries/study_area_tehsil_boundaries.gpkg` | Per-file override (EPSG:3395 tehsil polygons, 520 rows) |
| `FLOODGUARD_FEATURES_PATH` | `<root>/processed/integrated_tehsil_features.csv` | Per-file override (must contain 14 predictors in model order) |
| `FLOODGUARD_VISUALS_DIR` | `<root>/deliverables/final_model_visuals` | Real test metrics and feature importance CSVs for `/model-info` |
| `ALLOWED_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Exact comma-separated CORS origins |
| `PORT` | `8000` | Listen port (parsed by `Config.from_env`) |
| `HOST` | `0.0.0.0` | Listen host (parsed by `Config.from_env`) |
| `RATE_LIMIT` | `60/minute` | Flask-Limiter limit for `POST /assess` (in-memory storage) |
| `INCLUDE_GEOMETRY_DEFAULT` | `false` | Default for `/tehsils?include_geometry=...` |
| `FLOODGUARD_ENV` / `APP_ENV` | `development` | `production` makes asset failures abort startup |

Startup validation checks that all required asset files exist, the port is valid, the
boundary layer has 520 unique `tehsil_code` rows with a CRS and no missing geometry,
every predictor cell is finite, and the CSV predictor order exactly matches
`model.feature_names_in_` and `metadata["predictors"]`. If the runtime scikit-learn
version is not 1.6.1 a warning is logged (no version-mismatch warning is emitted by
sklearn 1.6.1 itself).

---

## Endpoints

All endpoints are JSON under `/api/v1/floodguard`. Every response carries an
`X-Request-Id` header. CORS allows `GET, POST, OPTIONS` and `Content-Type` from the
configured origins only.

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/assess` | Assess a GPS point (`{"latitude": ..., "longitude": ...}`). `Cache-Control: no-store`. |
| `GET` | `/health` | `200 {"status":"ok","model_loaded":true,"tehsil_count":520,"sklearn_version":"1.6.1","model_sha256_prefix":"..."}` or `503 {"status":"unavailable","model_loaded":false}`. (Also available at root `/health` for platform probes.) |
| `GET` | `/model-info` | Model metadata, real held-out test metrics (`deliverables/final_model_visuals`), feature importances, coverage, attribution and limitations. `Cache-Control: public, max-age=3600`. |
| `GET` | `/tehsils` | All 520 lightweight tehsil summaries computed once at startup (code, name, district, province, centroid lat/lng, predicted class, score). Optional `?include_geometry=true`. `max-age=3600`. |
| `GET` | `/tehsils/<code>/geometry` | Simplified GeoJSON feature (WGS84, ~0.002° tolerance) for a tehsil. `404` for unknown code. `max-age=3600`. |

### `POST /assess`

Request (≤ 2 KB, `Content-Type: application/json`):

```json
{ "latitude": 27.7052, "longitude": 68.8574 }
```

Plain decimal numeric strings such as `"27.7052"` are accepted. Booleans, `null`,
empty/whitespace strings, lists/objects, non-decimal strings (`"abc"`, `"0x1A"`,
`"1e999"`), non-finite numbers and non-finite JSON literals (`NaN`, `Infinity`) are
rejected. Unknown extra fields are ignored. Query echo values are rounded to 6 decimals.

Success `200` (nested shipped shape plus API metadata):

```json
{
  "status": "success",
  "assessment_level": "tehsil",
  "location": { "tehsil_code": "PK72305", "tehsil_name": "Sukkur", "district": "Sukkur", "province": "Sindh" },
  "prediction": {
    "assessment_level": "tehsil",
    "predicted_class": 1,
    "predicted_category": "Higher observed flood frequency",
    "model_score_high_frequency": 0.659,
    "score_interpretation": "Model-estimated class probability; not a calibrated real-world flood probability."
  },
  "scope_warning": "This assessment represents the entire containing tehsil, not an individual property or exact GPS point. It uses historical flood-frequency labels and does not represent current flood conditions.",
  "tehsil_features": { "aspect_sin_mean": 0, "…": "14 stored predictors" },
  "query": { "latitude": 27.7052, "longitude": 68.8574 },
  "meta": {
    "model_name": "Decision Tree",
    "observation_period": "2022–2025",
    "request_id": "…",
    "boundary_match": "within"
  }
}
```

- Lookup projects the WGS84 point to EPSG:3395 and queries the tehsil STRtree. Exactly
  one `within` match is used. If the point lies on a shared border (multiple
  `intersects`, none `within`), the lowest `tehsil_code` is chosen and
  `meta.boundary_match` is `"border"`. There is no nearest-tehsil fallback.
- `?include_explanation=true` adds `explanation`: the decision path
  `[{feature, operator, threshold, value}]` plus leaf node id and leaf class
  distribution. Off by default.

Outside coverage `404`:

```json
{
  "status": "outside_coverage",
  "message": "…",
  "query": { "latitude": 33.6844, "longitude": 73.0479 },
  "coverage": { "provinces": ["Punjab", "Sindh", "Khyber Pakhtunkhwa", "Balochistan"], "tehsil_count": 520 },
  "hint": "Latitude and longitude may be swapped."
}
```

`hint` is included only when `latitude > 60` and `longitude < 40`. Islamabad Capital
Territory, Gilgit-Baltistan, Azad Jammu & Kashmir, foreign points, `0,0`, the poles and
the antimeridian are valid inputs that return `outside_coverage`.

### Error contract

```json
{ "status": "error", "error": { "code": "OUT_OF_RANGE", "message": "latitude must be between -90 and 90.", "field": "latitude" } }
```

| HTTP | Codes |
| --- | --- |
| 400 | `INVALID_JSON`, `MISSING_FIELD`, `INVALID_TYPE`, `NON_FINITE`, `OUT_OF_RANGE` |
| 404 | `NOT_FOUND` (unknown route or unknown tehsil code) |
| 405 | `METHOD_NOT_ALLOWED` |
| 413 | `PAYLOAD_TOO_LARGE` |
| 415 | `UNSUPPORTED_MEDIA_TYPE` |
| 429 | `RATE_LIMITED` — `"Too many requests, try again in a moment."` |
| 500 | `INTERNAL_ERROR` |
| 503 | `MODEL_UNAVAILABLE` |

The backend never leaks stack traces or filesystem paths. `INFO` logs include the
request id and coordinates rounded to 2 decimals only.

---

## Tests

```powershell
# from the repository root
backend\.venv\Scripts\python.exe -m pytest backend\tests -q
```

```bash
backend/.venv/bin/python -m pytest backend/tests -q
```

The suite (`pytest`, `httpx`) covers:

- **Golden points** (tolerance `1e-4`): Sukkur `27.7052, 68.8574` → Sukkur, class 1,
  score `0.659`; Lahore `31.5204, 74.3587` → Lahore Cantt, class 1, `1.0`; Karachi
  `24.8607, 67.0011` → Liyari Town, class 0, `0.4915`; Swat `34.77, 72.36` → Babuzai,
  class 0, `0.3126`; Islamabad, Gilgit, Delhi and the Arabian Sea → `outside_coverage`.
- **Equality with the shipped assessor** for 8 golden points.
- **All 520 tehsils round-trip** using each polygon's `representative_point()` projected
  to WGS84 — every `/assess` call returns the same `tehsil_code`, never a 500.
- **Validation matrix** (types, finite checks, ranges, JSON parsing, 2 KB limit,
  swapped-location hint, query rounding, poles/antimeridian/zero, 405/404).
- **Border determinism**: shared-boundary fixture `26.53024235412264, 65.15048730000001`
  → `PK20101` with `boundary_match="border"` across repeats.
- `/health` (both API-prefixed and root alias), `/model-info`, `/tehsils`, `/tehsils/<code>/geometry`, CORS preflight,
  rate limit `429`, request-id uniqueness, coordinate logging rounding, no-leak internal
  errors, development/production startup failure behavior, and 24 concurrent identical
  requests.

---

## Troubleshooting

- **CORS error in the browser:** the frontend origin must exactly match
  `ALLOWED_ORIGINS` (default `http://localhost:3000,http://127.0.0.1:3000`). Restart
  the backend after changing it. If you use another host/port, add it to both
  `ALLOWED_ORIGINS` and `NEXT_PUBLIC_API_BASE_URL`.
- **Port 8000 already in use:** stop the other process or set `PORT` (and update
  `NEXT_PUBLIC_API_BASE_URL` to match).
- **`ImportError` / failed install of geopandas, shapely, pyproj or pandas:** these ship
  as wheels for CPython 3.12 on Windows/macOS/Linux. Make sure the venv really uses
  Python 3.12 and upgrade pip (`python -m pip install --upgrade pip`) before installing
  `requirements.txt`. Avoid 32-bit Python.
- **`InconsistentVersionWarning` or wrong predictions:** the pinned version
  `scikit-learn==1.6.1` is required. Reinstall into the backend venv with the exact
  requirements file; do not mix global packages.
- **`/health` returns 503 / `MODEL_UNAVAILABLE` after startup:** check the startup log
  for the missing asset path; verify `model_config/` exists at the repo root or set
  `FLOODGUARD_MODEL_ROOT`. In `production` mode the process exits non-zero instead.
- **Rate limit hit while testing:** raise `RATE_LIMIT` (e.g. `10000/minute`) in
  `backend/.env` for local load tests.
- **Frontend says the backend isn't reachable:** confirm the backend is running on the
  `NEXT_PUBLIC_API_BASE_URL` value, set `NEXT_PUBLIC_DEMO_MODE=false` in
  `.env.local`, and restart `next dev` (public env vars are inlined at build/start).
  On a hosted free tier the backend may be waking from sleep; wait a moment and press
  **Retry**, or raise `NEXT_PUBLIC_API_TIMEOUT_MS`.

---

## Manual end-to-end check

1. Start the backend from the repo root (`npm run backend` or `backend\.venv\Scripts\python.exe backend\app.py`).
2. In another terminal: `Invoke-RestMethod http://localhost:8000/api/v1/floodguard/health` (PowerShell) or `curl http://localhost:8000/api/v1/floodguard/health` (bash). The root alias `http://localhost:8000/health` returns the same JSON.
3. Set `NEXT_PUBLIC_DEMO_MODE=false` and `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000` in `.env.local`, then run `npm run dev` and open <http://localhost:3000>.
4. Header status chip shows a green dot. On `/ai-prediction`:
   - `27.7052, 68.8574` → Sukkur, Higher observed flood frequency, score ≈ 0.659
   - `31.5204, 74.3587` → Lahore Cantt, class 1, score 1.0
   - `24.8607, 67.0011` → Liyari Town, class 0, score 0.4915
   - `34.77, 72.36` → Babuzai, class 0, score 0.3126
   - `33.6844, 73.0479` (Islamabad) → outside coverage card
   - `abc` → inline field error; `95` latitude → range error
5. Stop the backend and submit again → error card `"The FloodGuard backend isn't reachable. Make sure the backend is running on http://localhost:8000."` with Retry. Restart the backend and press **Retry**.
6. Also check `/risk-map` (tehsil-assessment layer, click map → **Assess this point**), `/` (real 313 higher / 207 lower counts) and `/reports` (generate for Sukkur embeds the real assessment in preview and PDF).

---

## Attribution

The shipped `model_config/` assets are used unmodified:

- **Flood labels (VIIRS flood extent, 2022–2025):** Umer, A. (2026). *A Multi-Resolution
  Geospatial Dataset of Monsoon Flood Extent and Spatial Clustering for Pakistan
  (2022–2025)*, Version 1. Zenodo. DOI:
  [10.5281/zenodo.20100773](https://doi.org/10.5281/zenodo.20100773).
- **Raster terrain and environmental features:** Waleed, M. (2026). *Pakistan geospatial
  raster feature dataset*. Zenodo. DOI:
  [10.5281/zenodo.20200726](https://doi.org/10.5281/zenodo.20200726).
- Basemap tiles: © OpenStreetMap contributors (frontend).

Refer to the original dataset records for licensing and attribution requirements.
