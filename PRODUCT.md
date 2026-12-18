# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Existing codebase: Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, React Leaflet, Recharts.

## Users

Primary audience is an academic demo audience — students and lecturers evaluating a semester AI CCA project. They use the product to inspect a working frontend demonstration of flood susceptibility and property exposure assessment for Pakistan, not to make operational decisions.

## Product Purpose

FloodGuard AI demonstrates how a Pakistan-focused flood intelligence and property exposure platform would look and behave. Success means a complete, polished, interactive frontend that can be demonstrated without a backend and later connected to a separately trained Level 1 tehsil-level Decision Tree served by a Flask API.

## Positioning

A frontend-only demonstration of a geospatial intelligence workflow: interactive Pakistan map, tehsil-level historical flood-frequency assessment, exposure estimates and reports, with all values clearly marked as illustrative. The prediction page is being aligned to a Level 1 tehsil-level Decision Tree (historical observed flood frequency, 2022–2025) and does not claim live monitoring, verified risk rankings or real-time flood predictions.

## Operating Context

Used locally in a browser for project demonstrations and evaluation. Map tiles come from low-volume demo providers. The prediction page is being aligned to a single Level 1 tehsil-level Decision Tree trained separately by the team and served later by a Flask API; there is no Logistic Regression model. Until integration, the prediction page uses a deterministic mock adapter in the real response shape (`meta.isMock: true`), and the remaining analysis, exposure and reporting flows run against local typed demo adapters.

## Capabilities and Constraints

- Seven working routes: overview, risk map, AI prediction, property exposure, historical floods, reports, settings.
- Interactive Leaflet map with basemap switching, 8 layer toggles, focus areas, custom markers with local persistence, drawing tools, search, filters, popups and detail drawer.
- All existing functionality, state, handlers, routes, data flow and API contracts must be preserved during visual work.
- Demo-data honesty is mandatory: no fake live monitoring, no fake real-world statistics, no claims of verified predictions.
- Future Flask API integration must remain straightforward through the existing typed service layer.

## Brand Commitments

Name: FloodGuard AI. Tagline: AI-Powered Flood Intelligence for Pakistan. Mark: water waves combined with a shield. Project framing: academic CCA, frontend-only. The user has re-pinned the visual direction: a professional, minimal, rich-feeling geospatial intelligence product — dark layered neutral surfaces, one restrained accent, clean sans-serif UI with tabular figures, and risk colour reserved strictly for risk meaning. The previous terminal/operations-console look is an explicit anti-reference.

## Evidence on Hand

Local typed demo datasets in `src/data/`: locations, focus areas, schematic GeoJSON overlays, mock predictions, historical events and demo reports. No verified disaster records, trained model outputs, live feeds or cadastral/census data exist; none may be invented.

## Product Principles

1. Demonstrate the workflow honestly — show how the product would work without pretending demo data is real.
2. Make geography the primary object of attention; every view should orient the user in Pakistan. Prediction results describe the containing tehsil, never a property or exact point.
3. Communicate technical confidence through precision: compact telemetry, monospace coordinates, restrained status color.
4. Preserve every working interaction while changing only the visual experience.
5. Leave a clean, typed seam for the future Flask API backend.

## Accessibility & Inclusion

Responsive layouts required across large desktop, standard laptop, tablet and mobile. Clear focus states and readable contrast expected throughout.
