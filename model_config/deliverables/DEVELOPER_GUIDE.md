
# FloodGuard AI — Level 1 Developer Integration Guide

## 1. Project Overview

FloodGuard AI Level 1 is a tehsil-level historical flood-frequency
classification system for selected areas of Pakistan.

The system accepts a user's GPS coordinates, identifies the
containing tehsil, retrieves that tehsil's 14 geographical and
environmental features, and predicts its historical flood-frequency
category.

IMPORTANT:
The prediction represents the entire containing tehsil.
It does not represent the exact risk of an individual house,
plot, building, or GPS coordinate.

It does not predict current or real-time flooding.

## 2. System Architecture

Frontend GPS coordinates
        |
        v
Backend coordinate validation
        |
        v
Coordinate-to-tehsil spatial lookup
        |
        v
Retrieve tehsil_code and tehsil metadata
        |
        v
Retrieve 14 features for that tehsil
        |
        v
FloodGuard AI predict.py
        |
        v
Classification and model score
        |
        v
Frontend displays tehsil-level assessment

The model does not accept latitude or longitude as predictors.

## 3. Model Information

Selected model: Decision Tree Classifier

Assessment level: Tehsil

Target:
high_frequency_flood

Target definition:
- Class 0: Flood detected in 0–2 of the four observed years.
- Class 1: Flood detected in 3–4 of the four observed years.

Observation period: 2022–2025.

Training records used for production model: 442 tehsils.

Number of predictors: 14.

Independent test evaluation of the earlier training-only model:
- Accuracy: 84.62%
- Precision: 95.56%
- Recall: 81.13%
- F1-score: 87.76%
- ROC-AUC: 94.98%
- PR-AUC: 97.33%

The test set contained 78 tehsils. These metrics describe the
evaluation model trained on 364 training tehsils, not a new
evaluation of the production model retrained on 442 records.

The test split was a random tehsil-level holdout, not a
geographic-block holdout. Adjacent tehsils may occur in different
partitions.

## 4. Required Model Files

The model directory contains:

- floodguard_level1_decision_tree.joblib
- model_metadata.json
- predict.py

Keep these files together in the same directory.

The model is loaded by predict.py using paths relative to
the script location.

## 5. Required Predictors

The backend must retrieve these exact 14 features for the
identified tehsil.

1. aspect_sin_mean
2. aspect_cos_mean
3. aspect_flat_percentage
4. curvature_mean
5. distance_drainage_mean
6. distance_rivers_mean
7. distance_roads_mean
8. elevation_mean
9. ndvi_mean
10. rainfall_frequency_10mm_mean
11. rainfall_frequency_50mm_mean
12. maximum_rainfall_mean
13. slope_mean
14. twi_mean

Feature names and spelling must match exactly.

Use the supplied integrated_tehsil_features.csv as the
feature lookup table. Join using tehsil_code.

Do not calculate substitute features or change their order
without retraining and validating the model.

## 6. Coordinate-to-Tehsil Lookup

The frontend should submit latitude and longitude.

The backend must:

1. Validate latitude is between -90 and 90.
2. Validate longitude is between -180 and 180.
3. Find the tehsil polygon containing the submitted point.
4. Retrieve the matching tehsil_code.
5. Retrieve its 14 features from the integrated feature table.
6. Pass those features to predict.py.
7. Return the tehsil metadata and model response.

Boundary data:
study_area_tehsil_boundaries.gpkg

Expected boundary coordinate reference system:
EPSG:3395.

Typical GPS input:
EPSG:4326.

The backend must transform the input point into the boundary
dataset's CRS before performing spatial lookup, or transform
the boundary geometry to EPSG:4326.

For PostGIS, use an appropriate ST_Transform operation.
For GeoPandas, create the point in EPSG:4326 and transform
it to the boundary GeoDataFrame CRS before spatial lookup.

Use a spatial index for efficient lookup.

Handle points outside the study area and points that do not
match a polygon. Do not return a fabricated prediction.

The exact GeoPackage layer name and field names should be
verified against the supplied file before integration.

## 7. Inference Example

Python usage:

    from predict import predict_tehsil

    features = {
        "aspect_sin_mean": 0.0,
        "aspect_cos_mean": 0.0,
        "aspect_flat_percentage": 0.0,
        "curvature_mean": 0.0,
        "distance_drainage_mean": 0.0,
        "distance_rivers_mean": 0.0,
        "distance_roads_mean": 0.0,
        "elevation_mean": 0.0,
        "ndvi_mean": 0.0,
        "rainfall_frequency_10mm_mean": 0.0,
        "rainfall_frequency_50mm_mean": 0.0,
        "maximum_rainfall_mean": 0.0,
        "slope_mean": 0.0,
        "twi_mean": 0.0
    }

    result = predict_tehsil(features)

The zero values above are placeholders for demonstrating
the input format. They are not real tehsil feature values
and must not be used as an actual assessment.

## 8. Suggested API Contract

Endpoint:
POST /api/v1/floodguard/assess

Illustrative request:

    {
        "latitude": 33.0000,
        "longitude": 72.0000
    }

The coordinates above are illustrative only.

Processing:
- Identify containing tehsil.
- Retrieve its features.
- Call predict_tehsil(features).
- Add tehsil metadata to the returned prediction.

Illustrative response structure:

    {
        "assessment_level": "tehsil",
        "tehsil_code": "<matched_tehsil_code>",
        "tehsil_name": "<matched_tehsil_name>",
        "province_name": "<matched_province>",
        "predicted_class": 1,
        "predicted_category": "Higher observed flood frequency",
        "model_score_high_frequency": 0.82,
        "score_interpretation": "Model-estimated class probability; not a calibrated real-world flood probability.",
        "scope_warning": "This result represents the entire containing tehsil, not an individual property or exact GPS point."
    }

All prediction values above are illustrative, not an actual
model output.

If the point is outside the study area, return an appropriate
not-found or out-of-coverage response.

## 9. Python Dependencies

Core inference dependencies:

- Python
- joblib
- numpy
- pandas
- scikit-learn

For geospatial lookup, the backend may additionally use:

- geopandas
- shapely
- pyogrio

Alternatively, perform polygon lookup in PostGIS.

Use compatible versions of the libraries used to train the
model. Pin and test the deployment environment before release.

## 10. Important Scientific Limitations

1. The target is based on VIIRS-detected flood presence from
   2022–2025, not a verified long-term physical flood hazard map.

2. Higher-frequency class means flood presence in at least
   three of four observed years.

3. Raster predictors include historical and static information.
   They do not represent current weather or real-time flood
   conditions.

4. The dataset has geographic and provincial class imbalance.

5. The test sample contains only 78 tehsils.

6. The evaluation split was not a strict geographic-block split.

7. The returned model score is not a calibrated real-world
   probability of flooding.

8. A tehsil-level result must never be presented as the
   exact risk of a specific property.

## 11. Level 2 Future Upgrade

Level 2 is a future development phase.

It will require:
- Point-level raster feature extraction.
- Appropriately matched point-level historical flood labels.
- Point-level training and independent validation.
- A separately evaluated model.

Do not advertise Level 1 as Level 2 point-level prediction.

## 12. Data Sources

Flood labels:
Umer, A. (2026). A Multi-Resolution Geospatial Dataset of
Monsoon Flood Extent and Spatial Clustering for Pakistan
(2022–2025), Version 1. Zenodo.
https://doi.org/10.5281/zenodo.20100773

Raster features:
Waleed, M. (2026). Pakistan geospatial raster feature dataset.
Zenodo.
https://doi.org/10.5281/zenodo.20200726

Refer to the original dataset records for licensing and
attribution requirements.

## 13. Developer Acceptance Checklist

- [ ] Model loads successfully.
- [ ] All 14 feature names match.
- [ ] Coordinate input is validated.
- [ ] Coordinate CRS transformation is correct.
- [ ] Tehsil polygon lookup returns the correct tehsil.
- [ ] Feature lookup uses tehsil_code.
- [ ] Inference returns a valid class and score.
- [ ] Outside-coverage coordinates are handled.
- [ ] API clearly identifies assessment_level as tehsil.
- [ ] UI displays the scope warning.
- [ ] No property-level or real-time flood claims are made.
