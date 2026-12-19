/**
 * Centralised, typed access to public build-time environment variables.
 *
 * Next.js only inlines `NEXT_PUBLIC_*` variables when they are referenced as
 * literal `process.env.NEXT_PUBLIC_*` expressions, so every lookup lives in
 * this module. Defaults match `.env.example` and keep every page usable
 * without a `.env.local` file.
 *
 * These values are embedded in the browser bundle: never put secrets here.
 */

function readTrimmed(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function readBoolean(value: string | undefined, fallback: boolean): boolean {
  const normalized = readTrimmed(value)?.toLowerCase();
  if (!normalized) return fallback;
  if (["true", "1", "yes", "on"].includes(normalized)) return true;
  if (["false", "0", "no", "off"].includes(normalized)) return false;
  return fallback;
}

function readPositiveInteger(value: string | undefined, fallback: number): number {
  const raw = readTrimmed(value);
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

/* -------------------------------------------------------------------------- */
/* Mode + Flask API                                                           */
/* -------------------------------------------------------------------------- */

/** `false` switches the model-backed methods to the Flask API adapter. */
export const IS_DEMO_MODE = readBoolean(process.env.NEXT_PUBLIC_DEMO_MODE, true);

export const API_BASE_URL =
  readTrimmed(process.env.NEXT_PUBLIC_API_BASE_URL) ?? "http://localhost:8000";

/** Request budget for Flask API calls. Generous enough for a cold-started host. */
export const API_REQUEST_TIMEOUT_MS = readPositiveInteger(
  process.env.NEXT_PUBLIC_API_TIMEOUT_MS,
  30_000,
);

/* -------------------------------------------------------------------------- */
/* Map basemaps                                                               */
/* -------------------------------------------------------------------------- */

/** Optional override for the standard basemap tile template. */
export const CUSTOM_MAP_TILE_URL = readTrimmed(process.env.NEXT_PUBLIC_MAP_TILE_URL);

/** Optional attribution HTML paired with `CUSTOM_MAP_TILE_URL`. */
export const CUSTOM_MAP_ATTRIBUTION = readTrimmed(process.env.NEXT_PUBLIC_MAP_ATTRIBUTION);

/* -------------------------------------------------------------------------- */
/* Optional online geocoding (local-first, disabled until user opts in)       */
/* -------------------------------------------------------------------------- */

export const NOMINATIM_SEARCH_URL =
  readTrimmed(process.env.NEXT_PUBLIC_NOMINATIM_SEARCH_URL) ??
  "https://nominatim.openstreetmap.org/search";

export const NOMINATIM_TIMEOUT_MS = readPositiveInteger(
  process.env.NEXT_PUBLIC_NOMINATIM_TIMEOUT_MS,
  8_000,
);

/* -------------------------------------------------------------------------- */
/* Public historical flood archive                                            */
/* -------------------------------------------------------------------------- */

export const HISTORICAL_ARCHIVE_URL =
  readTrimmed(process.env.NEXT_PUBLIC_HISTORICAL_FLOODS_URL) ??
  "https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?eventlist=FL&country=Pakistan&fromDate=2000-01-01&toDate=2026-12-31";

export const HISTORICAL_ARCHIVE_PAGE_URL =
  readTrimmed(process.env.NEXT_PUBLIC_HISTORICAL_ARCHIVE_PAGE_URL) ??
  "https://data.humdata.org/dataset/pak-glide-events";

export const GDACS_SITE_URL = "https://www.gdacs.org/";

/** Short request budget: fail fast and fall back to bundled sample records. */
export const HISTORICAL_ARCHIVE_TIMEOUT_MS = readPositiveInteger(
  process.env.NEXT_PUBLIC_HISTORICAL_ARCHIVE_TIMEOUT_MS,
  4_000,
);

/** Cached archive records are reused for instant first paint and expire after 24h. */
export const HISTORICAL_ARCHIVE_CACHE_TTL_MS =
  readPositiveInteger(process.env.NEXT_PUBLIC_HISTORICAL_ARCHIVE_CACHE_TTL_HOURS, 24) *
  60 *
  60 *
  1000;
