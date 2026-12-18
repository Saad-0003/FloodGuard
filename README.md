# FloodGuard AI — Frontend Demo

**AI-Powered Flood Intelligence for Pakistan** — a polished, fully interactive frontend for a semester AI CCA project.

> ⚠️ **This repository is frontend-only.** Every statistic, score, event, boundary and prediction shown in the app is **illustrative demo data**. The prediction page is being aligned to a **Level 1 tehsil-level Decision Tree** (historical observed flood frequency, 2022–2025) served by a future Flask API; in demo mode it runs a deterministic mock adapter in the real response shape. No Flask backend, live sensor feed or official disaster dataset is connected yet. No city is presented as currently flooded.

---

## Quick start

Requirements: **Node.js 18.18+** (Node 20/22/24 recommended) and npm.

```bash
npm install
cp .env.example .env.local   # optional; demo mode works with defaults
npm run dev
```

Open <http://localhost:3000>.

Production check:

```bash
npm run typecheck
npm run build
npm run start
```

---

## What is included

| Route | Highlights |
| --- | --- |
| `/` | KPI cards, Recharts charts (distribution, province, seasonal), timeline, recent analyses, live map preview, quick actions |
| `/risk-map` | Full-screen Leaflet workspace: basemap switching, 8 layer toggles, filters, search, markers, popups, detail drawer, clustering, custom markers, circle/polygon drawing, fullscreen, scale, legend |
| `/ai-prediction` | Latitude/longitude form only (validation, sample points, map click-to-pick, Use my location), tehsil-level demo assessment in the real Decision Tree response shape, outside-coverage state, model score, global feature importance, scope warning and model info |
| `/property-exposure` | Validated property profile, illustrative exposure calculation, nearby services, classification summary |
| `/historical-floods` | Sample 2010/2011/2014/2022 events, year/region filters, timeline, statistics, before/after comparison slider, details drawer |
| `/reports` | Configurable demo report, section selection, preview modal, browser-generated PDF, demo report history with filters |
| `/settings` | Map defaults, layer preferences, theme, CARTO key, clear local annotations, about / sources / attribution |

### Interactive map details

- Centered on Pakistan (`30.3753° N, 69.3451° E`, zoom `5`).
- OpenStreetMap standard tiles by default, with visible **© OpenStreetMap contributors** attribution. Terrain uses OpenTopoMap and dark uses CARTO Dark Matter. No tile prefetching or bulk downloads — Leaflet only loads visible tiles.
- 12 clearly labelled demo focus areas using the supplied approximate coordinates.
- Schematic province outlines, major river corridors, illustrative historical extents and susceptibility zones are locally authored — never presented as observed flood extents.
- Independent layer toggles for susceptibility, historical extent, rivers, focus areas, custom markers, population, buildings and infrastructure.
- Add markers by clicking the map; edit/delete them from the sidebar or their popup; markers and drawn shapes persist in `localStorage`.
- Draw circles and polygons with Leaflet Draw. These are explicitly labelled user demo annotations, not official boundaries.
- Local-first city search with an optional, opt-in Nominatim lookup (debounced, abortable, graceful fallback). No bulk geocoding.

---

## Visual system

The interface is designed as a geospatial operations console: graphite shell, compact telemetry, technical mono labels, square instrument panels and a dominant Pakistan map. `PRODUCT.md` records product truth; `DESIGN.md` records the shipped visual system; the direction contract lives at the top of `src/app/layout.tsx`.

Demo provenance is centralized in the header's `DATA: DEMO` status chip and its popover rather than repeated on every panel. Standard OSM tiles are tone-inverted in the dark theme to keep the console in its night palette; the CARTO dark basemap remains available with a user-supplied key.

## Project structure

```
src/
  app/                    App Router pages + global styles/layout
  components/
    brand/                Reusable wave-and-shield Logo
    common/               StatCard, RiskBadge, FloodFrequencyBadge, RiskLegend,
                          ChartCard, EmptyState, LoadingSkeleton, DemoDataBanner
    layout/               AppSidebar, AppHeader, AppShell
    map/                  PakistanMap, MapCanvas, MapLayerControl,
                          FocusAreaMarker, CustomMarkerForm, LocationSearch, ClusterLayer
    prediction/           PredictionWorkspace, PredictionResult, OutsideCoverageCard
    exposure/             ExposureWorkspace, ExposureCard
    historical/           HistoricalWorkspace, HistoricalEventCard, BeforeAfterCompare
    reports/              ReportsWorkspace, ReportPreview
    ui/                   shadcn/ui primitives
  data/                   Typed local demo datasets (locations, focusAreas, geo,
                          mockPredictions, mockTehsils, historicalEvents, mockReports,
                          analytics) + verified modelInfo metadata
  lib/
    api/                  Typed service contract + mock adapter + Flask API placeholder adapter
    hooks/                useDebounce, useLocalStorage
    store/                Shared app context (settings, markers, shapes, theme)
    navigation.ts         Route metadata
    map-config.ts         Tile providers, env overrides, Pakistan center/zoom
    pdf.ts                jsPDF demo report export
    types.ts              All shared TypeScript interfaces
    utils.ts              Formatting, risk colours and helpers
```

Shared interfaces including the Level 1 assessment contract (`AssessmentRequest`, `AssessmentOutcome`, `FloodAssessment`, `OutsideCoverage`) live in `src/lib/types.ts`.

---

## Demo mode and the future Flask API backend

Demo mode is on by default:

```env
NEXT_PUBLIC_DEMO_MODE=true
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

`src/lib/api/index.ts` selects `mockApi` in demo mode and `httpApi` otherwise. UI code only imports `api`, so swapping backends does not touch components.

- `mock-adapter.ts` returns clearly flagged demo data with simulated latency. `assess()` is deterministic and returns the real Level 1 response shape with `meta.isMock: true`, or `outside_coverage` for points outside Punjab, Sindh, Khyber Pakhtunkhwa and Balochistan.
- `http-adapter.ts` contains the intended Flask API endpoint calls (`POST /api/v1/floodguard/assess`, `/api/exposure`, `/api/reports`, …). **It is a placeholder and is not exercised in demo mode.**
- `PropertyExposure` and `RiskReport` carry `isDemo: true`; the assessment carries `meta.isMock`.

When the Flask API and trained Level 1 Decision Tree are wired in, implement those endpoints and set `NEXT_PUBLIC_DEMO_MODE=false`. The prediction form posts a typed `AssessmentRequest` (`latitude`, `longitude`) that matches the service contract.

---

## Map configuration

`src/lib/map-config.ts` centralises basemap providers and supports these environment variables:

```env
NEXT_PUBLIC_MAP_TILE_URL=          # custom tile template with {z}/{x}/{y}
NEXT_PUBLIC_MAP_ATTRIBUTION=       # custom attribution HTML
NEXT_PUBLIC_CARTO_API_KEY=         # optional CARTO key (also editable in Settings)
```

Leaflet map components are dynamically imported with `ssr: false` to avoid SSR/hydration issues, and map event listeners/plugin layers are removed on unmount.

---

## Known demo constraints

- Dashboard scores, exposure numbers and map labels are deterministic hand-authored estimates for UI demonstration — not model outputs.
- The prediction page uses a deterministic mock adapter in the real Level 1 tehsil-level Decision Tree response shape; it does not call the trained model yet. Global feature importance and test metrics in `src/data/modelInfo.ts` are the verified values for that model.
- Province outlines and "historical flood extent" shapes are schematic drawings, not authoritative GIS data.
- Nominatim search is disabled by default, low-volume only, and may be blocked by network/CORS policy; the local city dataset always works.
- PDF files are generated in the browser with jsPDF and include a schematic map drawing instead of a captured basemap tile image.

---

## Attribution

Basemap data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Terrain tiles © OpenTopoMap (OSM/SRTM). Dark basemap © CARTO. Icons by Lucide. Built with Next.js, TypeScript, Tailwind CSS, shadcn/ui, React Leaflet and Recharts.
