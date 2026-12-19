# FloodGuard AI — Frontend + Level 1 Flask Backend

**AI-Powered Flood Intelligence for Pakistan** — a geospatial flood-intelligence
workspace for a semester AI CCA project.

> ⚠️ **Scope:** the AI prediction flow uses a **Level 1 tehsil-level Decision Tree**
> trained on **historical observed flood frequency (2022–2025)**. An assessment covers
> an entire tehsil — not a property or exact GPS point — and does not represent current
> flood conditions or a calibrated real-world flood probability. No live sensor feed or
> official disaster data is connected. Maps, focus areas, exposure figures, historical
> event cards, report layouts and other workspace flows remain clearly labelled
> **illustrative demo content**. No city is presented as currently flooded.

The repo has two parts:

- **Frontend:** Next.js 15 app (App Router, React 19, TypeScript, Tailwind, Leaflet, Recharts).
- **Backend:** Flask API in `backend/` serving the shipped `model_config/` Decision Tree
  (Python 3.12, pinned `scikit-learn==1.6.1`). See [`backend/README.md`](backend/README.md).

---

## Quick start

Requirements: **Node.js 18.18+** (Node 20/22/24 recommended), npm, **Python 3.12**.

### Demo mode (frontend only, default)

```powershell
npm install
Copy-Item .env.example .env.local   # optional; demo mode is the default
npm run dev
```

```bash
npm install
cp .env.example .env.local          # optional; demo mode is the default
npm run dev
```

Open <http://localhost:3000>. Every flow uses the deterministic local mock adapter.

### Real model mode (Flask backend + frontend)

1. Create the backend virtual environment and install dependencies:

   **Windows PowerShell**
   ```powershell
   uv venv --seed --python 3.12 backend\.venv      # or: py -3.12 -m venv backend\.venv
   uv pip install --python backend\.venv\Scripts\python.exe -r backend\requirements-dev.txt
   # without uv:
   # backend\.venv\Scripts\python.exe -m pip install -r backend\requirements-dev.txt
   ```

   **macOS / Linux**
   ```bash
   uv venv --seed --python 3.12 backend/.venv      # or: python3.12 -m venv backend/.venv
   uv pip install --python backend/.venv/bin/python -r backend/requirements-dev.txt
   # without uv:
   # backend/.venv/bin/python -m pip install -r backend/requirements-dev.txt
   ```

2. Point the frontend at the backend in `.env.local` (see `.env.example`):

   ```env
   NEXT_PUBLIC_DEMO_MODE=false
   NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
   ```

3. Start both processes from the repo root:

   ```bash
   npm run dev:all
   ```

   Or run them separately: `npm run backend` (or `backend\.venv\Scripts\python.exe backend\app.py`)
   and `npm run dev`.

Open <http://localhost:3000>. The header chip calls `/health` and shows
`Model: online`, `Model: offline` or `Model: demo`. Restart `next dev` after changing
`NEXT_PUBLIC_*` variables because they are inlined at build/start.

### Production checks

```bash
npm run lint
npm run typecheck
npm run build
npm run start

# backend tests (from repo root)
backend\.venv\Scripts\python.exe -m pytest backend\tests -q     # Windows PowerShell
backend/.venv/bin/python -m pytest backend/tests -q             # macOS / Linux
```

### Production deployment

**Frontend (Vercel / Netlify or any Next.js host):**

- Root directory: repository root.
- Build command: `npm run build`; output uses Next.js defaults.
- Set these environment variables in the dashboard **before** building (they are
  inlined into the browser bundle at build time, so redeploy after any change):
  - `NEXT_PUBLIC_DEMO_MODE=false`
  - `NEXT_PUBLIC_API_BASE_URL=https://<your-backend-host>` (no trailing slash)
  - Optional: `NEXT_PUBLIC_API_TIMEOUT_MS`, `NEXT_PUBLIC_MAP_TILE_URL`,
    `NEXT_PUBLIC_MAP_ATTRIBUTION`, `NEXT_PUBLIC_NOMINATIM_SEARCH_URL`,
    `NEXT_PUBLIC_NOMINATIM_TIMEOUT_MS`, `NEXT_PUBLIC_HISTORICAL_FLOODS_URL`,
    `NEXT_PUBLIC_HISTORICAL_ARCHIVE_PAGE_URL`,
    `NEXT_PUBLIC_HISTORICAL_ARCHIVE_TIMEOUT_MS`,
    `NEXT_PUBLIC_HISTORICAL_ARCHIVE_CACHE_TTL_HOURS`.
- Never put secrets in `NEXT_PUBLIC_*` variables. Only `.env.example` is tracked;
  `.env`, `.env.*` and `backend/.env*` are git-ignored.

**Backend (Render / Railway / Fly.io / Heroku / VPS):**

- Root `Procfile` and root `requirements.txt` (which includes
  `backend/requirements.txt`) support deploying from the repository root:
  `web: gunicorn --pythonpath backend --bind 0.0.0.0:${PORT:-8000} --workers 1 --threads 4 --timeout 120 wsgi:app`.
  `backend/Procfile`, `backend/wsgi.py` and `backend/requirements.txt` also support
  deploying with `backend/` as the service root.
- The shipped `model_config/` folder must be present in the deployment and
  readable at runtime (default `FLOODGUARD_MODEL_ROOT=model_config`, resolved from
  the repository root). Override `FLOODGUARD_MODEL_ROOT` or the per-file
  `FLOODGUARD_*_PATH` variables if you store assets elsewhere.
- Required/suggested dashboard environment variables:
  - `FLOODGUARD_ENV=production` (abort startup on missing assets instead of serving 503)
  - `FLOODGUARD_MODEL_ROOT=model_config`
  - `ALLOWED_ORIGINS=https://<your-frontend-domain>` (exact origin, comma-separated for previews; no wildcard)
  - `RATE_LIMIT=60/minute` (optional; uses in-memory storage, so keep one worker)
  - `PORT` is injected by most hosts; `HOST=0.0.0.0` is the default.
- Health probe: use `/health` (root alias) or `/api/v1/floodguard/health`.
- **Cold starts / sleeping free tiers:** the backend loads and validates the
  Decision Tree, GeoPandas boundary layer and tehsil feature CSV once at process
  startup, which can take tens of seconds on a small free instance. While a host is
  waking up, requests may fail or time out; the frontend keeps serving the shell,
  shows an offline status indicator, displays a retryable error on `/ai-prediction`
  and marks dashboard counts unavailable with a **Retry** button. The default
  frontend API timeout is 30 s (`NEXT_PUBLIC_API_TIMEOUT_MS`); increase it if your
  host's cold start is slower. Keep `--workers 1` so the model is not duplicated
  per worker and in-memory rate limits stay consistent.

---

## Environment variables

### Frontend (root `.env.local`; see `.env.example`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_DEMO_MODE` | `true` | `true` = every API method uses the local mock adapter. `false` = `assess`, `getHealth`, `getModelInfo`, `getTehsilSummaries`, `getTehsilGeometry` call the Flask API; other methods stay on the labelled mock adapter so there are no 404s. |
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:8000` | Flask backend base URL (used only when demo mode is off) |
| `NEXT_PUBLIC_API_TIMEOUT_MS` | `30000` | Flask API request timeout in milliseconds (covers cold starts) |
| `NEXT_PUBLIC_MAP_TILE_URL` | blank | Optional custom tile template with `{z}/{x}/{y}` |
| `NEXT_PUBLIC_MAP_ATTRIBUTION` | blank | Optional custom attribution HTML |
| `NEXT_PUBLIC_NOMINATIM_SEARCH_URL` | OpenStreetMap Nominatim search endpoint | Optional online city lookup endpoint (off by default in the UI) |
| `NEXT_PUBLIC_NOMINATIM_TIMEOUT_MS` | `8000` | Online lookup timeout in milliseconds |
| `NEXT_PUBLIC_HISTORICAL_FLOODS_URL` | GDACS Pakistan flood feed | Optional public historical flood archive feed |
| `NEXT_PUBLIC_HISTORICAL_ARCHIVE_PAGE_URL` | HDX GLIDE dataset | Optional source page link for archive records |
| `NEXT_PUBLIC_HISTORICAL_ARCHIVE_TIMEOUT_MS` | `4000` | Archive request budget before falling back to bundled samples |
| `NEXT_PUBLIC_HISTORICAL_ARCHIVE_CACHE_TTL_HOURS` | `24` | Client-side archive cache lifetime in hours |

All frontend environment access is centralised and typed in `src/lib/env.ts`; the
variables are inlined at build time and are public.

### Backend (`backend/.env`; see `backend/.env.example`)

`FLOODGUARD_MODEL_ROOT` (default `<repo>/model_config`), per-file overrides
`FLOODGUARD_MODEL_PATH`, `FLOODGUARD_METADATA_PATH`, `FLOODGUARD_BOUNDARY_PATH`,
`FLOODGUARD_FEATURES_PATH`, `FLOODGUARD_VISUALS_DIR`; `ALLOWED_ORIGINS`
(default `http://localhost:3000,http://127.0.0.1:3000`); `PORT` (default `8000`);
`HOST` (default `0.0.0.0`); `RATE_LIMIT` (default `60/minute`);
`INCLUDE_GEOMETRY_DEFAULT` (default `false`); `FLOODGUARD_ENV` / `APP_ENV`
(`development` default; `production` aborts startup on missing assets). Full details
are in [`backend/README.md`](backend/README.md).

---

## API contract (Flask backend)

Base path: `/api/v1/floodguard`. Every response is JSON with an `X-Request-Id` header.

| Method | Path | Notes |
| --- | --- | --- |
| `POST` | `/assess` | Body `{latitude, longitude}` (≤ 2 KB, `application/json`, `Cache-Control: no-store`). Returns the nested Decision Tree result (`location`, `prediction`, `scope_warning`, 14 `tehsil_features`, `query`, `meta`). `?include_explanation=true` adds the decision path + leaf class distribution. |
| `GET` | `/health` | `200` with `model_loaded`, `tehsil_count: 520`, `sklearn_version`, `model_sha256_prefix`; `503 {"status":"unavailable"}` if assets failed in development mode. |
| `GET` | `/model-info` | Metadata, real held-out test metrics, feature importances, coverage, attribution, limitations (`max-age=3600`). |
| `GET` | `/tehsils` | 520 precomputed tehsil summaries; optional `?include_geometry=true` (`max-age=3600`). |
| `GET` | `/tehsils/<code>/geometry` | Simplified GeoJSON feature in WGS84 (~0.002° tolerance); `404` for unknown codes. |

- Outside covered tehsils (Islamabad Capital Territory, Gilgit-Baltistan, Azad Jammu &
  Kashmir, foreign points, poles, antimeridian, `0,0`) → HTTP `404` with
  `{"status":"outside_coverage", "message", "query", "coverage": {"provinces": [...], "tehsil_count": 520}}`.
  Adds `"hint": "Latitude and longitude may be swapped."` when `latitude > 60 && longitude < 40`.
- Shared boundaries are resolved deterministically to the lowest `tehsil_code` with
  `meta.boundary_match = "border"`; normal matches use `"within"`; there is no nearest
  fallback.
- Errors: `{"status":"error","error":{"code","message","field?"}}` with codes
  `INVALID_JSON`, `UNSUPPORTED_MEDIA_TYPE`, `MISSING_FIELD`, `INVALID_TYPE`,
  `NON_FINITE`, `OUT_OF_RANGE`, `PAYLOAD_TOO_LARGE`, `RATE_LIMITED`,
  `MODEL_UNAVAILABLE`, `INTERNAL_ERROR`, `NOT_FOUND`, `METHOD_NOT_ALLOWED`.
- Exact fixed text: scope warning
  `"This assessment represents the entire containing tehsil, not an individual property or exact GPS point. It uses historical flood-frequency labels and does not represent current flood conditions."`
  and score interpretation
  `"Model-estimated class probability; not a calibrated real-world flood probability."`

### Verified golden points (pinned sklearn 1.6.1)

| Point | Latitude, Longitude | Result | Class | Score |
| --- | --- | --- | --- | --- |
| Sukkur | 27.7052, 68.8574 | Sukkur (`PK72305`) | 1 | 0.659 |
| Lahore | 31.5204, 74.3587 | Lahore Cantt (`PK61701`) | 1 | 1.0 |
| Karachi | 24.8607, 67.0011 | Liyari Town (`PK72102`) | 0 | 0.4915 |
| Swat | 34.77, 72.36 | Babuzai (`PK53201`) | 0 | 0.3126 |
| Islamabad | 33.6844, 73.0479 | outside coverage | — | — |
| Gilgit | 35.92, 74.31 | outside coverage | — | — |
| Delhi | 28.6, 77.2 | outside coverage | — | — |
| Arabian Sea | 20, 65 | outside coverage | — | — |

---

## What is included

| Route | Highlights |
| --- | --- |
| `/` | Real Level 1 tehsil counts from `/tehsils` (520 tehsils: 313 higher / 207 lower observed frequency; per-province profile), plus demo activity feed, timeline, recent assessments and map preview |
| `/risk-map` | Full-screen Leaflet workspace: basemap switching, layer toggles including **Tehsil assessment (Level 1)** (tehsil centroids coloured by class with scope-warning popups), filters, search, markers, detail drawer, clustering, custom markers, circle/polygon drawing, fullscreen, scale. Clicking the map offers **Assess this point** → `/ai-prediction?lat=…&lng=…` |
| `/ai-prediction` | Latitude/longitude form only (validation, sample points, map click-to-pick, Use my location); real Decision Tree result (tehsil, class, score, scope warning, 14 stored features, global importance, tehsil boundary preview highlighting the queried point); outside-coverage card; backend-offline/timeout/rate-limit error cards with Retry |
| `/property-exposure` | Validated property profile, illustrative exposure calculation (demo), nearby services, classification summary |
| `/historical-floods` | Sample 2010/2011/2014/2022 events, year/region filters, timeline, statistics, before/after comparison slider, details drawer (demo) |
| `/reports` | Configurable demo report layout; **ML prediction summary embeds the real Level 1 assessment** (tehsil, class, score, scope warning, date) when the backend is reachable and the selected demo location is covered; otherwise demo wording with the reason. Browser-generated PDF includes the same content |
| `/settings` | Map defaults, layer preferences, theme, clear local annotations, and an About section with the Decision Tree facts, real held-out metrics, feature importance, dataset attributions (DOIs) and limitations |

### Provider matrix

| Mode | `assess`, `getHealth`, `getModelInfo`, `getTehsil*` | Other methods (`locations`, `focusAreas`, `historicalEvents`, `reports`, `assessExposure`, `generateReport`) |
| --- | --- | --- |
| `NEXT_PUBLIC_DEMO_MODE=true` (default) | Mock adapter (`mockApi`), clearly labelled demo | Mock adapter |
| `NEXT_PUBLIC_DEMO_MODE=false` | Flask HTTP adapter (`httpApi`) with zod runtime validation; malformed/out-of-range responses throw `ApiError("BAD_RESPONSE")` and are never clamped | Labelled mock adapter so there are no 404s |

The HTTP layer (`src/lib/api/client.ts`) applies a 15 s timeout via `AbortController`,
honours caller cancellation, parses backend error bodies into
`ApiError(code, message, httpStatus, field)`, and returns HTTP `404 outside_coverage`
as a normal domain outcome. Header model status checks `/health` once on load and on
window focus, at most once per 5 minutes, and never blocks the UI.

### Interactive map details

- Centered on Pakistan (`30.3753° N, 69.3451° E`, zoom `5`).
- OpenStreetMap standard tiles by default, with visible **© OpenStreetMap contributors** attribution. Terrain uses OpenTopoMap. No tile prefetching or bulk downloads — Leaflet only loads visible tiles.
- 12 clearly labelled demo focus areas using the supplied approximate coordinates.
- Real **Tehsil assessment (Level 1)** layer: 520 tehsil centroids coloured by the two-class palette (higher / lower observed frequency), with popups showing tehsil, district, class, model score and the scope warning. In demo mode a small clearly-mock tehsil set is shown instead.
- Schematic province outlines, major river corridors, illustrative historical extents and susceptibility zones are locally authored — never presented as observed flood extents.
- Independent layer toggles for tehsil assessment, susceptibility, historical extent, rivers, focus areas, custom markers, population, buildings and infrastructure.
- Add markers by clicking the map while Add marker is active; edit/delete them from the sidebar or their popup; markers and drawn shapes persist in `localStorage`. Clicking the map in normal mode shows a **Assess this point** action.
- Draw circles and polygons with Leaflet Draw. These are explicitly labelled user demo annotations, not official boundaries.
- Local-first city search with an optional, opt-in Nominatim lookup (debounced, abortable, graceful fallback). No bulk geocoding.

---

## Visual system

The interface is designed as a geospatial operations console: graphite shell, compact
telemetry, technical mono labels, square instrument panels and a dominant Pakistan map.
`PRODUCT.md` records product truth; `DESIGN.md` records the shipped visual system; the
direction contract lives at the top of `src/app/layout.tsx`.

Demo provenance is centralized in the header's status chips (`Model: online/offline/demo`
and `DEMO STATUS` popover) rather than repeated on every panel. Standard OSM tiles are
tone-inverted in the dark theme to keep the console in its night palette.

## Project structure

```
backend/
  app.py                  Flask app, routes, validation, CORS, rate limit, waitress entry
  wsgi.py                 Production WSGI entry point (`wsgi:app`) for gunicorn/uwsgi
  Procfile                Platform start command (gunicorn, one worker)
  floodguard_service.py   Asset loading/validation, tehsil lookup, prediction, geometry
  config.py               Env parsing + startup validation
  errors.py               Error handlers / JSON error contract
  requirements.txt        Pinned runtime deps (scikit-learn==1.6.1, flask, waitress, gunicorn on Linux, …)
  requirements-dev.txt    + pytest, httpx
  tests/                  conftest + validation/assess/api tests
  README.md               Backend setup, endpoints, tests, troubleshooting
Procfile                  Root deploy start command (adds backend to Python path)
requirements.txt          Root deploy wrapper around backend/requirements.txt
model_config/             Shipped Level 1 Decision Tree assets (unmodified)
scripts/                  Cross-platform npm launcher helpers (backend, dev:all)
src/
  app/                    App Router pages + global styles/layout
  components/
    brand/                Reusable wave-and-shield Logo
    common/               StatCard, RiskBadge, FloodFrequencyBadge, RiskLegend,
                          ChartCard, EmptyState, LoadingSkeleton, DemoDataBanner
    layout/               AppSidebar, AppHeader, AppShell
    map/                  PakistanMap, MapCanvas, MapLayerControl, TehsilAssessmentLayer,
                          FocusAreaMarker, CustomMarkerForm, LocationSearch, ClusterLayer
    prediction/           PredictionWorkspace, PredictionResult, OutsideCoverageCard,
                          TehsilPreviewMap
    exposure/             ExposureWorkspace, ExposureCard
    historical/           HistoricalWorkspace, HistoricalEventCard, BeforeAfterCompare
    reports/              ReportsWorkspace, ReportPreview
    ui/                   shadcn/ui primitives
  data/                   Typed local demo datasets + verified modelInfo metadata
  lib/
    api/                  client.ts (fetchJson, FloodGuardApi), http-adapter.ts (Flask),
                          mock-adapter.ts, index.ts (demo/hybrid selection)
    env.ts                Typed, centralised NEXT_PUBLIC_* configuration
    hooks/                useDebounce, useLocalStorage
    store/                Shared app context (settings, markers, shapes, theme, reports)
    navigation.ts         Route metadata
    map-config.ts         Tile providers, env overrides, Pakistan center/zoom
    pdf.ts                jsPDF report export (embeds real Level 1 assessment when present)
    types.ts              All shared TypeScript interfaces
    utils.ts              Formatting, risk colours and helpers
```

---

## Manual end-to-end check

### Demo mode

1. `npm run dev`, open <http://localhost:3000>. Header status chip shows `AI model: demo` and the demo banner is visible.
2. `/ai-prediction` → Sukkur sample point → demo assessment card labelled mock (no real prediction).
3. Dashboard counts show a clearly-mock tehsil set with the `Demo mock data · …` label.

### Real model mode

1. Start the backend: `npm run backend` (wait for the listening log on port 8000).
2. In `.env.local`: `NEXT_PUBLIC_DEMO_MODE=false`, `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000`; run `npm run dev` (or use `npm run dev:all`).
3. Header status chip: green dot (`AI model`). Dashboard: 520 tehsils, 313 higher, 207 lower, 4 provinces, with the label `Level 1 · tehsil-level · 2022–2025 observed frequency`.
4. `/ai-prediction`:
   - `27.7052, 68.8574` → Sukkur, Higher observed flood frequency, score 0.659, tehsil boundary preview with queried point.
   - `31.5204, 74.3587` → Lahore Cantt, class 1, score 1.0.
   - `24.8607, 67.0011` → Liyari Town, class 0, score 0.4915.
   - `34.77, 72.36` → Babuzai, class 0, score 0.3126.
   - `33.6844, 73.0479` (Islamabad) → outside coverage card.
   - `abc` → inline field error; `95` latitude → range error; swapped `68.8574, 27.7052` → outside coverage card with swapped hint.
5. Stop the backend and submit → error card `"The FloodGuard backend isn't reachable. Make sure the backend is running on http://localhost:8000."` with **Retry** (hosted backends show a cold-start/offline hint instead of the localhost URL). Restart the backend, press Retry → result returns; header status chip turns green on next focus/click.
6. `/risk-map`: tehsil centroids appear in two colours; popup shows tehsil/class/score/scope warning; click map → **Assess this point** → lands on `/ai-prediction` with coordinates prefilled.
7. `/reports`: select Sindh → Sukkur → Generate report → preview and PDF include the real Level 1 assessment (class, score, tehsil, scope warning, date); pick a location outside coverage or stop the backend to see demo wording plus the reason.
8. `/settings`: About shows model details, held-out metrics, feature importance, DOI attributions and limitations.
9. Demo mode regression: set `NEXT_PUBLIC_DEMO_MODE=true`, restart, confirm all pages work with mock data and no backend calls.

---

## Troubleshooting

- **CORS error / `Failed to fetch` in real mode:** start the backend and confirm its
  `ALLOWED_ORIGINS` exactly matches the browser origin (default
  `http://localhost:3000,http://127.0.0.1:3000`). Restart the backend after changing it.
- **Port already in use:** change `PORT` for the backend and `NEXT_PUBLIC_API_BASE_URL`
  for the frontend, or stop the conflicting process. Next.js falls back to another port
  if 3000 is busy — add that origin to `ALLOWED_ORIGINS`.
- **Model offline after changing env vars:** `NEXT_PUBLIC_*` values are baked in at
  dev/build time; restart `next dev` / rebuild.
- **Backend install or asset errors:** see [`backend/README.md`](backend/README.md#troubleshooting)
  (geopandas/shapely wheels need 64-bit Python 3.12, `scikit-learn==1.6.1` is pinned).
- **Rate limited (429):** wait a minute or raise `RATE_LIMIT` for local testing.
- **`npm run backend` fails on Windows:** ensure `backend\.venv\Scripts\python.exe` exists,
  otherwise the script falls back to `python` on PATH (must have `backend/requirements.txt`
  installed).

---

## Known demo constraints

- Dashboard counts, the tehsil-assessment map layer, prediction results and embedded
  report predictions come from the real shipped model when demo mode is off. In demo
  mode they use clearly-mock adapters.
- Exposure figures, historical event cards, focus areas, demo report sections and
  schematic overlays are hand-authored illustrative content — not model outputs or
  official data.
- The model returns tehsil-level historical observed flood frequency (2022–2025). It is
  not real-time flooding, not property-level, and the Decision Tree score is not a
  calibrated flood probability. Held-out metrics come from an earlier 364/78 split of
  the evaluation model; the final model was retrained on 442 tehsils.
- Coverage excludes Islamabad Capital Territory, Gilgit-Baltistan, Azad Jammu & Kashmir
  and areas outside Pakistan. No nearest-tehsil fallback is performed.
- Province outlines and "historical flood extent" shapes are schematic drawings, not
  authoritative GIS data.
- Nominatim search is disabled by default, low-volume only, and may be blocked by
  network/CORS policy; the local city dataset always works.
- PDF files are generated in the browser with jsPDF; the map section captures a
  Leaflet basemap snapshot (satellite → street → vector fallback) when tile images are
  available, otherwise it draws a clean vector fallback.
- No automated frontend test runner is configured; `npm run lint`, `npm run typecheck`
  and `npm run build` verify the frontend, and `pytest` covers the backend (161 tests).

---

## Attribution

- **Flood labels (VIIRS flood extent, 2022–2025):** Umer, A. (2026). *A Multi-Resolution
  Geospatial Dataset of Monsoon Flood Extent and Spatial Clustering for Pakistan
  (2022–2025)*, Version 1. Zenodo. DOI:
  [10.5281/zenodo.20100773](https://doi.org/10.5281/zenodo.20100773).
- **Raster terrain and environmental features:** Waleed, M. (2026). *Pakistan geospatial
  raster feature dataset*. Zenodo. DOI:
  [10.5281/zenodo.20200726](https://doi.org/10.5281/zenodo.20200726).
- **Shipped model assets:** `model_config/` (Decision Tree `.joblib`, metadata, tehsil
  boundaries, integrated features, evaluation visuals) is committed unmodified with this
  attribution note; refer to the original dataset records for licensing requirements.
- Basemap data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
  Terrain tiles © OpenTopoMap (OSM/SRTM). Icons by Lucide. Built
  with Next.js, TypeScript, Tailwind CSS, shadcn/ui, React Leaflet, Recharts, Flask and
  scikit-learn.
