# Design — FloodGuard AI

<!-- impeccable:design-schema 1 -->

Direction seed `d1584d52`. Mode: **Operate**. The user pinned a geospatial intelligence / environmental surveillance operations center; that decision outranks the seed roll. The seed's orienteering-cartography discipline is raised into the design as a ranked symbol legend, a fixed terrain language beneath schematic overlays, and numbered control-style markers.

## Thesis

An operations console for a *demonstration* platform. Geography owns the frame. The interface reads as instrument panels — compact, square, hairline-bordered, monospaced where values matter — without pretending to monitor real floods.

## Color tokens

| Role | Value |
| --- | --- |
| Deep ground | `#101820` |
| Shell / nav | `#121E2B` |
| Elevated surface | `#182532` |
| Raised surface | `#202F3D` |
| Hairline | `hsl(205 22% 25%)` in dark, `hsl(156 10% 81%)` in light |
| Primary | `#24734F` |
| Signal green | `#39B879` |
| Amber / orange / red / blue | `#E5A23B` / `#EA762F` / `#E34D4D` / `#4B9DCC` |
| Light analytical surfaces | `#F2F4F3`, `#E3E8E6` |

Severity is disciplined: green = low, amber = elevated, orange = high, red = critical, blue = neutral information. Color never carries a claim; demo provenance is stated once in the header status chip and its popover.

Light mode is a daylight analysis variant of the same system, not a separate identity. The sidebar and top bar remain graphite in both themes.

## Typography

- **Inter** for text; **IBM Plex Mono** for coordinates, IDs, scores, timestamps, table numerals and metadata.
- Compact page titles (15px, semibold, tracking-tight), medium-weight section titles, 10px uppercase technical labels with `0.14em` tracking, 10–12px body copy.
- `font-variant-numeric: tabular-nums` on telemetry and table cells.
- No display-face hero, no gradient text.

## Surfaces and radius

Cards are square (`2px`) panels with 1px borders and a low-offset shadow. Dense sibling panels are separated by single hairlines rather than gaps. Radius is reserved for controls and toggles; no pill-shaped badges, no large rounded white containers. Shadows have an offset and soft blur.

## Shell

- Sidebar: graphite, 248px, collapsible with hover-to-reveal; active item uses a signal-green 2px tick, green text and a quiet green wash. Bottom status strip reports `DATA / BASEMAP / MODELS`.
- Header: 56px, graphite, breadcrumbs `FG / <PAGE>`, global city search, `DATA: DEMO` provenance popover, activity log, profile avatar.
- Main content is unconstrained on wide screens; the overview uses an asymmetric map-plus-analytics composition.

## Components

- **StatCard** — telemetry block: technical label, monospace readout, context line, no oversized number.
- **RiskBadge / RiskLegend** — square status labels and a ranked band legend.
- **ChartCard / Recharts** — muted dashed grids, small mono ticks, compact legends, square tooltips, no decorative fills.
- **Map** — floating square toolbar on translucent graphite, compact layer switches, instrument markers, dark popups, selected state drawn as a double outline (no pulse or glow). Standard OSM tiles are tone-inverted in dark mode so the console stays in its night palette; CARTO dark remains available with a user key.
- **Prediction result** — assessment header with coordinates, segmented risk scale, compact model panels, contribution rows, readable rule panel.
- **Exposure / Historical / Reports / Settings** — same panel grammar; report preview uses a darker document-like surface.

## Motion

One material transition: the sidebar's collapse/expand with hover reveal. Drawers and dialogs use short fades. Progress and chart changes use ease-out only. No pulsing, bouncing, glowing or staggered entrances.

## Interaction and accessibility

Every original handler, route, form, filter, map layer, marker action and persistence key is preserved. Focus rings are 1px signal green with offset; selection, text and scrollbars are themed from the palette. Responsive behavior keeps the sidebar on large screens, a controls sheet on small screens, and wraps the map toolbar gracefully.

## Provenance

No raster assets were generated or sourced. All visual output is CSS/SVG from the application itself. Captures live in `.impeccable/review/` and document the built world at the inspected 800px viewport plus a simulated expanded-shell desktop view.
