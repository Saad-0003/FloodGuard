<div align="center">

# 🌊 FloodGuard AI

**Tehsil-level flood-frequency classification and geospatial assessment for Pakistan**

Enter a latitude and longitude. FloodGuard AI finds the containing tehsil and tells you, with an interpretable Decision Tree, whether it has historically flooded **often (class 1)** or **less often (class 0)** during the 2022–2025 monsoon seasons.

![Python](https://img.shields.io/badge/Python-3.12-0F2A47?logo=python&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-1.6.1-3A7CA5?logo=scikitlearn&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-3-0F2A47?logo=flask&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-15-3A7CA5?logo=nextdotjs&logoColor=white)
![Tests](https://img.shields.io/badge/backend%20tests-162%20passing-2E7D5B)

[**Live demo**](https://flood-guard-orpin.vercel.app/) · [**Full report (SRS)**](docs/FloodGuard_AI_SRS_Final.pdf) · [**Notebooks**](Colab%20Notebooks/) · [**API guide**](backend/README.md)

![FloodGuard AI overview](docs/screenshots/01-overview.png)

</div>

> ⚠️ **Scope.** An assessment describes the **entire containing tehsil**, not a property or an exact GPS point. It is based on *historical, satellite-detected* flood frequency, **not** current flooding, and the score is **not** a calibrated flood probability. Maps, exposure figures, historical-event cards and report layouts outside the AI Prediction flow are clearly labelled **illustrative demo content**.

---

## 📑 Contents

1. [Project at a glance](#-project-at-a-glance)
2. [Team and course](#-team-and-course)
3. [The AI approach](#-the-ai-approach)
4. [Results](#-results)
5. [CCA characteristics](#-complex-computing-characteristics-cca)
6. [Architecture](#-architecture)
7. [Quick start](#-quick-start)
8. [Usage and examples](#-usage-and-examples)
9. [Reproducing the model](#-reproducing-the-model)
10. [Testing](#-testing)
11. [Screenshots](#-screenshots)
12. [Repository layout](#-repository-layout)
13. [Configuration](#-configuration)
14. [Deployment](#-deployment)
15. [Limitations](#-limitations)
16. [Troubleshooting](#-troubleshooting)
17. [Documentation, data and attribution](#-documentation-data-and-attribution)

---

## 🔎 Project at a glance

| | |
| --- | --- |
| **Problem** | Users know a GPS point, but flood labels exist per *tehsil* (administrative sub-district). Which tehsil is it in, and does it historically flood often? |
| **Solution** | Point-in-polygon lookup (R-tree) → the tehsil's 14 stored terrain / rainfall / drainage predictors → a depth-5 **Decision Tree** → class, score and optional decision path |
| **Coverage** | 520 tehsils: Punjab 139, Sindh 125, Khyber Pakhtunkhwa 153, Balochistan 103 (Islamabad, Gilgit-Baltistan and Azad Kashmir are outside coverage) |
| **Target** | Class 1 = flooded in **≥ 3 of 4** years (2022–2025); class 0 otherwise |
| **Model** | `DecisionTreeClassifier` (max depth 5, min leaf 5, balanced class weights) |
| **Stack** | Flask 3 REST API · scikit-learn 1.6.1 · GeoPandas · Next.js 15 / React 19 / TypeScript · Leaflet · Recharts |

---

## 👥 Team and course

| Member | Registration no. |
| --- | --- |
| **Saad Ali** | 245163 |
| **Mubashir Ali** | 245185 |

**Course:** Artificial Intelligence (Lab), Fall 2026 · **Class:** BSCS-F24B (VB)
**Instructor:** Mustajab Hussain, Lecturer, Department of Computer Science
**Institution:** Air University, Kamra Campus · **Activity:** Complex Computing Activity (CCA)

---

## 🧠 The AI approach

**Why a Decision Tree?** The brief permits Linear/Logistic Regression, KNN, Decision Tree and ANN. Five candidates were trained on the same 364 training tehsils and compared on a 78-tehsil validation set:

| Model | Accuracy | Precision | Recall | F1 | ROC-AUC |
| --- | --- | --- | --- | --- | --- |
| **Decision Tree (selected)** | **82.05 %** | **86.79 %** | 86.79 % | **86.79 %** | 0.858 |
| Gaussian Naive Bayes¹ | 79.49 % | 82.46 % | 88.68 % | 85.45 % | 0.856 |
| KNN (k = 7) | 78.21 % | 79.03 % | 92.45 % | 85.22 % | 0.826 |
| ANN (MLP 32-16) | 75.64 % | 78.33 % | 88.68 % | 83.19 % | 0.857 |
| Logistic Regression | 74.36 % | 81.13 % | 81.13 % | 81.13 % | 0.874 |

¹ *Not on the brief's list; shown for reference only.*
The tree won on accuracy, precision and F1, produces readable rules, and avoids KNN's weak specificity (48 %). Hyper-parameters were fixed in advance (no search), so the validation set was used for selection only.

**Data and split.** All 520 tehsils are labelled (351 class 1, 169 class 0). A stratified 70/15/15 split (`random_state=42`) gives **364 train / 78 validation / 78 test**. The test set was scored once. The delivered model is then refit on train + validation (442 tehsils) with the same settings and never sees the test tehsils.

**14 predictors per tehsil** (raster means over the tehsil): aspect (flat %, sine, cosine), curvature, elevation, slope, TWI, NDVI, 10 mm and 50 mm rainfall frequency, maximum rainfall, distance to drainage, rivers and roads.

**Leakage control.** Label-derived columns (`flooded_km2`, `pct_flooded`, `gi_z`, `hotspot`, `lisa_quad`) are never predictors; scalers for KNN/ANN/logistic regression are fitted on training rows only.

---

## 📊 Results

Evaluation model (trained on 364 tehsils) on the **78 unseen test tehsils** (25 class 0, 53 class 1):

| Accuracy | Precision | Recall | F1 | ROC-AUC | PR-AUC |
| --- | --- | --- | --- | --- | --- |
| **84.62 %** | **95.56 %** | 81.13 % | **87.75 %** | **0.950** | 0.973 |

Majority-class baseline: 67.95 %. Confusion matrix: TN 23 · FP 2 · FN 10 · TP 43.

<p align="center">
  <img src="model_config/deliverables/final_model_visuals/03_final_test_confusion_matrix.png" alt="Confusion matrix" width="31%">
  <img src="model_config/deliverables/final_model_visuals/04_final_test_roc_curve.png" alt="ROC curve" width="31%">
  <img src="model_config/deliverables/final_model_visuals/02_final_feature_importance.png" alt="Feature importance" width="31%">
</p>

**Read these numbers with care:** the test set is small (95 % Wilson interval for accuracy ≈ 75–91 %), the split is random rather than geographic, and `aspect_flat_percentage` carries about four-fifths of the tree's importance, so it may act as a regional proxy. See [Limitations](#-limitations) and Section 9 of the report.

---

## 🎯 Complex Computing Characteristics (CCA)

| ID | How FloodGuard AI demonstrates it | Evidence |
| --- | --- | --- |
| **CCA1** Resource diversity | GeoPackage boundaries (EPSG:3395), 520 × 14 feature table, serialized model, two Zenodo datasets, Flask API, Next.js/Leaflet front end, two hosting platforms | `model_config/`, `backend/`, `src/` · report §3, §7 |
| **CCA2** Interacting requirements | Seven recorded design conflicts, e.g. point input vs tehsil labels, interpretability vs recall, GPS (EPSG:4326) vs Mercator boundaries, cold starts vs heavy start-up, year-based vs tehsil-based split | report §5.6 (D1–D7) |
| **CCA3** Innovation | A tabular Decision Tree adapted to a coordinate-driven product: R-tree lookup feeding a fixed-order feature vector, optional root-to-leaf explanation | `backend/floodguard_service.py` |
| **CCA4** Wider impacts | Scope warnings, uncalibrated-score notice, refusal outside coverage, rounded coordinates in logs, CORS allow-list, rate limit, 2 KB body cap | `backend/app.py`, tests |
| **CCA5** New experience | CRS transformation, spatial indexing, model-artefact versioning (pinned sklearn, SHA-256 prefix, feature-name checks), split Vercel/Flask deployment | report §8 |

The full evidence matrix (report page / figure / repository path per characteristic) is in **Appendix A** of [`docs/FloodGuard_AI_SRS_Final.pdf`](docs/FloodGuard_AI_SRS_Final.pdf).

---

## 🏗 Architecture

```mermaid
flowchart LR
    U[User<br/>lat, lon] --> FE[Next.js front end<br/>validation · map · result]
    FE -->|POST /assess| API[Flask API<br/>validation · rate limit · CORS]
    API --> LK[Spatial lookup<br/>EPSG:4326 → 3395<br/>R-tree + point-in-polygon]
    LK --> FT[14 tehsil predictors<br/>CSV, 520 rows]
    FT --> DT[Decision Tree<br/>.joblib, sklearn 1.6.1]
    DT --> API
    API --> FE
    LK -. no polygon .-> OC[404 outside_coverage<br/>no prediction]
```

More diagrams (use-case, training pipeline, runtime flowchart, sequence) are in [`docs/diagrams/`](docs/diagrams/).

---

## 🚀 Quick start

**Requirements:** Python **3.12**, Node.js **18.18+** (20/22/24 recommended), npm.

### 1 · Backend (real model)

```bash
git clone https://github.com/Saad-0003/FloodGuard.git
cd FloodGuard

python3.12 -m venv backend/.venv
# macOS / Linux
source backend/.venv/bin/activate
# Windows PowerShell:  backend\.venv\Scripts\Activate.ps1

pip install -r backend/requirements-dev.txt      # runtime deps + pytest + httpx
python backend/app.py                            # http://localhost:8000
```

Check it: <http://localhost:8000/health> → `{"model_loaded": true, "tehsil_count": 520, ...}`

### 2 · Frontend

```bash
npm install
cp .env.example .env.local        # Windows: Copy-Item .env.example .env.local
```

Edit `.env.local` to use the real model:

```env
NEXT_PUBLIC_DEMO_MODE=false
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

```bash
npm run dev                       # http://localhost:3000
```

> Shortcut: `npm run dev:all` starts both processes. With `NEXT_PUBLIC_DEMO_MODE=true` (the default) the front end runs alone on a labelled mock adapter, with no backend needed.

---

## 🧪 Usage and examples

### In the web app

Open **AI Prediction**, enter coordinates (or click the map / pick a sample point), and press **Analyze location**.

| Try this point | Latitude, Longitude | Expected result |
| --- | --- | --- |
| Sukkur | `27.7052, 68.8574` | Sukkur (`PK72305`) · class 1 · score 0.659 |
| Lahore | `31.5204, 74.3587` | Lahore Cantt (`PK61701`) · class 1 · score 1.0 |
| Karachi | `24.8607, 67.0011` | Liyari Town (`PK72102`) · class 0 · score 0.4915 |
| Swat | `34.77, 72.36` | Babuzai (`PK53201`) · class 0 · score 0.3126 |
| Islamabad | `33.6844, 73.0479` | Outside coverage, no prediction |
| Latitude `95` | `95, 72` | Validation error before any request is sent |

### Through the API

```bash
curl -X POST "http://localhost:8000/api/v1/floodguard/assess?include_explanation=true" \
  -H "Content-Type: application/json" \
  -d '{"latitude": 27.7052, "longitude": 68.8574}'
```

<details>
<summary><b>Example response — 200 OK</b> (abridged)</summary>

```json
{
  "status": "success",
  "assessment_level": "tehsil",
  "location": { "tehsil_code": "PK72305", "tehsil_name": "Sukkur", "district": "Sukkur", "province": "Sindh" },
  "prediction": {
    "predicted_class": 1,
    "predicted_category": "Higher observed flood frequency",
    "model_score_high_frequency": 0.659,
    "score_interpretation": "Model-estimated class probability; not a calibrated real-world flood probability."
  },
  "scope_warning": "This assessment represents the entire containing tehsil, not an individual property or exact GPS point. ...",
  "tehsil_features": { "aspect_flat_percentage": 3.8927, "distance_drainage_mean": 263.53, "...": "14 predictors in total" },
  "meta": { "boundary_match": "within", "model_name": "Decision Tree", "observation_period": "2022–2025" }
}
```

With `?include_explanation=true` the response also carries the decision path (here: `aspect_flat_percentage` → `aspect_flat_percentage` → `distance_drainage_mean` → `distance_roads_mean` → `slope_mean`, leaf 66 % class 1).
</details>

<details>
<summary><b>Error handling examples</b></summary>

```jsonc
// 404 – valid coordinates outside the 520-tehsil study area (e.g. Islamabad)
{ "status": "outside_coverage",
  "message": "The coordinates are outside the FloodGuard AI study area.",
  "coverage": { "provinces": ["Punjab","Sindh","Khyber Pakhtunkhwa","Balochistan"], "tehsil_count": 520 } }

// 400 – invalid input
{ "status": "error", "error": { "code": "OUT_OF_RANGE", "field": "latitude",
  "message": "latitude must be between -90 and 90." } }
```

Other codes: `INVALID_JSON`, `UNSUPPORTED_MEDIA_TYPE`, `MISSING_FIELD`, `INVALID_TYPE`, `NON_FINITE`, `PAYLOAD_TOO_LARGE` (> 2 KB), `RATE_LIMITED` (60/min), `MODEL_UNAVAILABLE`, `NOT_FOUND`, `METHOD_NOT_ALLOWED`. Swapped coordinates return `outside_coverage` with the hint *"Latitude and longitude may be swapped."*
</details>

### API endpoints

Base path `/api/v1/floodguard` (full contract in [`backend/README.md`](backend/README.md)).

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/assess` | Coordinates → tehsil, class, score, 14 predictors (`?include_explanation=true` adds the decision path) |
| `GET` | `/health` | Model loaded, tehsil count, sklearn version, model SHA-256 prefix |
| `GET` | `/model-info` | Metadata, test metrics, feature importances, limitations |
| `GET` | `/tehsils` | 520 tehsil summaries (optional geometry) |
| `GET` | `/tehsils/<code>/geometry` | Simplified GeoJSON boundary |

---

## 🔁 Reproducing the model

The shipped artefact is already in `model_config/deliverables/model/`. To retrain or audit, use the notebooks in [`Colab Notebooks/`](Colab%20Notebooks/), designed for Google Colab:

| Notebook | What it does |
| --- | --- |
| [`Data_Audit.ipynb`](Colab%20Notebooks/Data_Audit.ipynb) | Audits labels, boundaries, raster extraction, outliers, correlation/VIF, label integrity, spatial autocorrelation |
| [`02_feature_integration_and_preprocessing.ipynb`](Colab%20Notebooks/02_feature_integration_and_preprocessing.ipynb) | Builds the 520 × 14 feature table, creates the `high_frequency_flood` label, makes the stratified 364 / 78 / 78 split |
| [`03_model_training_and_evaluation.ipynb`](Colab%20Notebooks/03_model_training_and_evaluation.ipynb) | Trains and compares the five models, tests the Decision Tree, refits on 442 tehsils, exports the model and `predict.py` |

**Steps**

1. Get the source data: flood extent labels ([doi:10.5281/zenodo.20100773](https://doi.org/10.5281/zenodo.20100773)) and raster feature layers ([doi:10.5281/zenodo.20200726](https://doi.org/10.5281/zenodo.20200726)).
2. Put them in a Google Drive folder `MyDrive/FloodGuard_AI/` (the notebooks read `PROJECT_DIR = /content/drive/MyDrive/FloodGuard_AI`).
3. Open the notebooks in Colab and run them in order: `Data_Audit` → `02_…` → `03_…`. Locally, install `Colab Notebooks/requirements.txt` and change `PROJECT_DIR`.
4. Copy the exported joblib and metadata into `model_config/deliverables/model/`.

> The integrated feature table (`model_config/processed/integrated_tehsil_features.csv`) and the boundary file are committed, so the **application and tests run without the raw rasters**. Only full retraining needs the Zenodo downloads. `scikit-learn` must stay at **1.6.1** to load the shipped model.

---

## ✅ Testing

```bash
# backend: 162 tests (API 21 · assessment 36 · validation 105)
pytest backend/tests -q                  # run from the repository root

# frontend
npm run lint && npm run typecheck && npm run build
```

Highlights: every one of the 520 tehsils resolves to itself (`test_all_520_tehsils_round_trip`), borders resolve deterministically, outside-coverage and malformed input are refused, CORS / rate limit / size cap / log privacy are checked. Mean warm API latency measured locally: **3.7 ms**.

---

## 🖼 Screenshots

| | |
| --- | --- |
| ![Prediction input](docs/screenshots/02-ai-prediction-input.png) **AI Prediction input** | ![Sukkur result](docs/screenshots/03-ai-prediction-result-sukkur.png) **Result for Sukkur** |
| ![Features](docs/screenshots/04-result-features-and-importance.png) **Features and importance** | ![Outside coverage](docs/screenshots/05-outside-coverage.png) **Outside coverage** |
| ![Validation](docs/screenshots/06-input-validation-error.png) **Input validation** | ![Risk map](docs/screenshots/07-risk-map.png) **Risk Map** |

---

## 🗂 Repository layout

```text
FloodGuard/
├── README.md                    You are here
├── requirements.txt             Root deploy wrapper (same pins as backend/requirements.txt)
├── Procfile                     Root start command (gunicorn, one worker)
├── backend/                     Flask API, tests, backend README
│   ├── app.py  floodguard_service.py  config.py  errors.py  wsgi.py
│   ├── requirements.txt  requirements-dev.txt
│   └── tests/                   162 pytest tests
├── model_config/
│   ├── data/boundaries/         520 tehsil polygons (GeoPackage, EPSG:3395)
│   ├── processed/               integrated_tehsil_features.csv, feature schema
│   └── deliverables/            model/ (joblib, metadata, predict.py), evaluation figures, DEVELOPER_GUIDE.md
├── Colab Notebooks/             Data audit, feature integration, training and evaluation + requirements.txt
├── docs/                        Report PDF/DOCX, diagrams, UI screenshots (add the PPTX here)
├── src/                         Next.js app (app/, components/, lib/)
├── scripts/                     Cross-platform launchers (dev:all, backend)
└── DESIGN.md · PRODUCT.md       Product and visual-system notes
```

---

## ⚙️ Configuration

<details>
<summary><b>Environment variables</b></summary>

**Front end** (`.env.local`, see `.env.example`; values are public and inlined at build time)

| Variable | Default | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_DEMO_MODE` | `true` | `true` = local mock adapter; `false` = call the Flask API |
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:8000` | Flask base URL |
| `NEXT_PUBLIC_API_TIMEOUT_MS` | `30000` | API request timeout (covers cold starts) |
| `NEXT_PUBLIC_MAP_TILE_URL`, `NEXT_PUBLIC_MAP_ATTRIBUTION` | blank | Optional custom basemap |
| `NEXT_PUBLIC_NOMINATIM_*`, `NEXT_PUBLIC_HISTORICAL_*` | see `.env.example` | Optional city lookup and demo archive feed |

**Back end** (`backend/.env`, see `backend/.env.example`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `FLOODGUARD_MODEL_ROOT` | `<repo>/model_config` | Location of model assets |
| `ALLOWED_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | CORS allow-list (exact origins) |
| `PORT` / `HOST` | `8000` / `0.0.0.0` | Server binding |
| `RATE_LIMIT` | `60/minute` | Per-client limit (in-memory; keep one worker) |
| `FLOODGUARD_ENV` | `development` | `production` aborts start-up on missing assets |

No secrets are required or committed; only the `.env.example` files are tracked.
</details>

---

## ☁️ Deployment

- **Front end:** Vercel (or any Next.js host). Set `NEXT_PUBLIC_DEMO_MODE=false` and `NEXT_PUBLIC_API_BASE_URL=https://<backend>` **before** building.
- **Back end:** any Python host using the root `Procfile`:
  `gunicorn --pythonpath backend --bind 0.0.0.0:${PORT:-8000} --workers 1 --threads 4 --timeout 120 wsgi:app`
  Set `FLOODGUARD_ENV=production` and `ALLOWED_ORIGINS=https://<frontend>`. Health probe: `/health`.
- **Free-tier cold starts:** the model, boundaries and feature table load once at start-up, which can take tens of seconds on a sleeping instance. The UI shows a retryable error while the backend wakes. Keep `--workers 1`.

---

## ⚠️ Limitations

- **Satellite proxy, four years.** Labels are detected flood presence for 2022–2025, not surveyed hazard.
- **Tehsil granularity.** A tehsil may contain both safe uplands and floodplain.
- **Small, spatially correlated data.** 78 test tehsils; random (stratified) split; significant spatial autocorrelation. Expect lower accuracy on a new region.
- **One dominant predictor.** `aspect_flat_percentage` may stand in for regional geography.
- **Uncalibrated scores**, mixed leaves (e.g. Sukkur's 0.66) deserve extra caution.
- **Test score of the delivered model** was not recorded; reported metrics are those of the 364-tehsil evaluation model (same hyper-parameters).
- **Demo pages.** Property Exposure, Historical Floods and several dashboard elements use sample data and are labelled as such.

---

## 🛠 Troubleshooting

| Symptom | Fix |
| --- | --- |
| `Failed to fetch` / CORS error | Start the backend; make sure `ALLOWED_ORIGINS` exactly matches the browser origin; restart it |
| Header shows *Model: demo* | `NEXT_PUBLIC_DEMO_MODE` is still `true`; set it to `false` and restart `npm run dev` |
| Port in use | Change `PORT` and `NEXT_PUBLIC_API_BASE_URL`, or add Next's fallback origin to `ALLOWED_ORIGINS` |
| `pip install` fails for geopandas/shapely | Use 64-bit Python 3.12 |
| Model fails to load | Install exactly `scikit-learn==1.6.1` |
| HTTP 429 | Wait a minute or raise `RATE_LIMIT` locally |

More in [`backend/README.md`](backend/README.md#troubleshooting).

---

## 📚 Documentation, data and attribution

- **Report:** [`docs/FloodGuard_AI_SRS_Final.pdf`](docs/FloodGuard_AI_SRS_Final.pdf) (editable: `.docx`) — SRS with CCA evidence matrix, workflow diagrams and UI screenshots.
- **Slides:** `docs/FloodGuard_AI_Presentation.pptx` *(add before submission)*.
- **Live demo:** <https://flood-guard-orpin.vercel.app/> (the free back end may need a moment to wake up).
- **Developer guide:** [`model_config/deliverables/DEVELOPER_GUIDE.md`](model_config/deliverables/DEVELOPER_GUIDE.md).
- **Flood labels:** Umer, A. (2026). *A Multi-Resolution Geospatial Dataset of Monsoon Flood Extent and Spatial Clustering for Pakistan (2022–2025), Version 1.* Zenodo. [doi:10.5281/zenodo.20100773](https://doi.org/10.5281/zenodo.20100773)
- **Raster features:** Waleed, M. (2026). *Pakistan geospatial raster feature dataset.* Zenodo. [doi:10.5281/zenodo.20200726](https://doi.org/10.5281/zenodo.20200726)
- Basemap © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright); terrain tiles © OpenTopoMap. Built with Next.js, TypeScript, Tailwind CSS, shadcn/ui, React Leaflet, Recharts, Flask, GeoPandas and scikit-learn. Refer to the original dataset records for licensing terms.

<div align="center">

**Saad Ali · Mubashir Ali** — Air University, Kamra Campus · Artificial Intelligence, Fall 2026

</div>
