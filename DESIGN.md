# FloodGuard AI — Atlas

<!-- impeccable:design-schema 1 -->

## Purpose

The Pakistan map anchors the academic demonstration. Visitors can inspect national coverage, find a location, then see the containing tehsil’s historical flood-frequency classification and the Decision Tree comparisons behind it. The interface keeps sample data identifiable and warns against using historical classifications for emergency or property decisions.

## Colour and type

The theme variables in `src/app/globals.css` are authoritative. The default dark palette uses midnight graphite (#090E13), slate navigation (#0D141B), card surfaces (#131D26), raised surfaces (#1A2732), water blue (#55B6F3), primary text (#F1F5F9) and muted text (#A0AFBD). Light mode uses cool off-white, white and deep blue. Blue indicates actions, focus and selection.

Geist handles interface text and tabular numbers. Geist Mono distinguishes coordinates and tree thresholds. Use a 4px spacing grid, 8–12px radii, 30px desktop page titles, 24px phone titles, 18px section headings, 14–16px body type and 12–13px supporting labels. Keep phone text inputs at 16px.

## Shell and layouts

- The desktop sidebar switches between 224px and 64px. Risk Map starts compact. The other pages retain the saved preference.
- Phones reserve space for a fixed header and bottom navigation, including device safe areas. More opens the secondary menu.
- Overview pairs an interactive map with coverage counts and proportional bars. Both use the same summaries response. Sample charts and observations follow the coverage section.
- Risk Map keeps the map mounted while users open Layers, Tools or location details. The layer panel contains the annotation controls, geographic filters and demo overlays.
- Historical Floods shares one set of filters across the timeline, impact summary and event map. Phones and tablets switch views. At 1024px and above the timeline sits beside the map. A full event row opens its details, with a direct link to the mapped location. Keep archive estimates and sample records labeled.
- AI Prediction keeps search, the point picker and coordinate entry together. Successful assessments replace the form with an editable summary, classification, scope, model score and boundary when available. Expandable sections distinguish individual decision steps, environmental inputs and model-wide evidence.

## Map and chart semantics

Use `FLOOD_CLASS_COLORS` from `src/data/modelInfo.ts` for whole-tehsil frequency. Orange represents higher frequency and green lower frequency. Ring centres show tehsil counts. Ring sectors show the proportion in each class. Provincial bars use the same order and display both counts. Zoom level 9 reveals individual markers. Selecting one requests its boundary. The five-band demo ramp remains separate in `src/lib/utils.ts`.

OpenStreetMap and terrain tiles retain their configured attribution. The Atlas SVG colour matrix styles standard tiles in dark mode. Schematic overlays are illustrative. The model layer is enabled by default and saved layer preferences take precedence.

## Interaction

Use brief transitions for rail changes and panel reveals. Respect reduced motion for transitions and programmatic map positioning. Provide keyboard focus, labeled form fields, inline validation and a coordinate alternative to map picking. Keep retries visible and preserve input after service errors. Never infer a decision path when the response omits one.
