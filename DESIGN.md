# Design — FloodGuard AI

<!-- impeccable:design-schema 1 -->

Direction: **Night Survey**. A calm geospatial intelligence product for an academic demonstration platform. The previous terminal / operations-console world (square instrument panels, tracked uppercase mono labels, signal-green ticks) is the explicit anti-reference; geography and clarity replace it.

## Thesis

The map is the product. Every page is built around a large, quiet map or a map-derived result, framed by layered graphite surfaces, fine hairlines and one restrained water-blue accent. Risk colour is reserved strictly for risk meaning and never used as decoration. The interface should read as a modern survey tool after dark — precise, generous with space, honest about demo data.

## Colour tokens

| Role | Value |
| --- | --- |
| Ground | `hsl(206 26% 5%)` (`--background`, dark) |
| Surface 1 (shell) | `hsl(205 26% 8%)` |
| Surface 2 (card) | `hsl(205 28% 10%)` |
| Surface 3 (raised) | `hsl(203 27% 13%)` |
| Surface 4 (hover / inset) | `hsl(203 25% 16%)` |
| Hairline | `hsl(201 24% 15.5%)`; strong `hsl(203 22% 21%)` |
| Accent (water blue) | `#6FA9C9` (`hsl(201 46% 61%)`) |
| Text | `hsl(198 26% 93%)`; muted `hsl(197 12% 54%)` |
| Light mode ground | `hsl(195 22% 96%)`, white cards, slate text |

### Risk ramp — single source of truth in `src/lib/utils.ts`

| Level | Hex |
| --- | --- |
| Very low | `#4EAE8C` |
| Low | `#9ACB5E` |
| Moderate | `#E5B94E` |
| High | `#E8834A` |
| Very high | `#DE5B5B` |

The five levels must stay distinguishable on the dark map, in charts and in badges. Colour is never the only signal: every risk value carries a text label and the legend is always present next to the map. Markers keep their numeric susceptibility readout and the same interaction behaviour as before; only the risk colour values changed.

Light mode is a daylight variant of the same system, not a separate identity. The sidebar stays graphite in both themes.

## Typography

- **Geist** for all UI text; **Geist Mono** only for coordinates, IDs and small telemetry values.
- Page title 20px semibold, tracking-tight, with a 12px muted subtitle that states scope and demo status.
- Section titles 13px semibold; body and labels 11–13px. Almost no uppercase, no tracked technical labels.
- `font-variant-numeric: tabular-nums` on KPI values, table numerals and telemetry.
- No display face, no gradient text.

## Spacing, radius, depth

- Spacing follows a 4px base scale (`4 / 8 / 12 / 16 / 20 / 24 / 32`).
- Radius is one system: `10px` cards and panels (`--radius`), `8px` controls, `6px` chips and inner rows.
- Depth is soft and low-contrast: `shadow-card` (inset top highlight + 1px ambient), `shadow-float` only for floating map chrome, dialogs and drawers. No glow, no neon, no heavy glass.
- Surfaces are layered, not outlined everywhere: a card sits on the ground, raised rows sit on the card, inset strips use Surface 4.

## Shell

- Sidebar: 248px graphite rail, title-case group labels, accent-tinted active item with a soft wash and a leading indicator. One collapse control only (bottom of the rail); hover-to-reveal strip when collapsed.
- Header: 56px sticky bar, `z-index 50`, page context on the left, global city search, a neutral **Demo data** provenance chip, activity log and profile avatar on the right.
- Main content is unconstrained on wide screens. Overview uses a compact header + four-cell KPI strip so the hero map occupies roughly 65–75% of the viewport height.
- The map frame sets `isolation: isolate` and `z-index: 0` so Leaflet scale bar and attribution can never paint above the sticky header on scroll. Map behaviour is otherwise untouched.

## Components

- **StatCard / KPI strip** — one bordered strip split into cells: small muted label, 20–24px tabular value, short context line.
- **ChartCard / Recharts** — hairline grid, muted ticks, compact legend, no decorative fills; risk series use the unified ramp.
- **RiskBadge / RiskLegend** — tinted chip with readable text label; ranked legend with labels beside every swatch.
- **Map chrome** — floating rounded panels on Surface 3, icon buttons with tooltips, neutral layer toggles, dark popups, selected marker drawn with a ring (no pulse). Standard OSM tiles are tone-inverted in dark mode; CARTO dark remains available with a user key.
- **Prediction result** — assessment header with coordinates, labelled risk scale, model panels, contribution rows, readable rule panel.
- **Exposure / Historical / Reports / Settings** — same panel grammar. Report preview uses a darker document surface; historical comparison uses a neutral schematic rather than event-specific colours.
- **States** — loading skeletons, empty states with a single outline action, inline errors, hover and `:focus-visible` rings on every interactive element.

## Motion

Transitions are 150–250ms on `cubic-bezier(0.2, 0, 0, 1)`. Only functional motion: sidebar collapse, drawer and dialog fades, chart and value changes. No pulsing, bouncing, glowing or staggered entrances. `prefers-reduced-motion: reduce` collapses animation and transition durations to near-zero.

## Interaction and accessibility

Every original route, handler, form, filter, map layer, marker action, drawing tool and persistence key is preserved. Focus is a 2px accent ring with offset; contrast targets WCAG AA for text and controls in both themes. Responsive behaviour keeps the full sidebar on large screens, collapses it on tablet, and uses a sheet on mobile. Layouts are verified at 1440×900, 1024×768 and 390×560.

## Provenance

No raster assets were generated or sourced. All visual output is CSS/SVG from the application itself. Captures live in `.impeccable/review/` and document the built world at desktop, tablet and mobile frames.
