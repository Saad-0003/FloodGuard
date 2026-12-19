import type { HistoricalEvent, Province } from "@/lib/types";

/**
 * Public, keyless historical flood archive.
 *
 * Default source: GDACS flood event list for Pakistan (European Commission JRC,
 * public GeoJSON, CORS enabled, no API key).
 *
 * Owners can override it via NEXT_PUBLIC_HISTORICAL_FLOODS_URL with any public
 * JSON URL exposing a GDACS/GLIDE-style GeoJSON FeatureCollection, an array of
 * records, or a `{ records: HistoricalEvent[] }` payload.
 */
export const HISTORICAL_ARCHIVE_URL =
  process.env.NEXT_PUBLIC_HISTORICAL_FLOODS_URL?.trim() ||
  "https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?eventlist=FL&country=Pakistan&fromDate=2000-01-01&toDate=2026-12-31";

export const HISTORICAL_ARCHIVE_PAGE_URL = "https://data.humdata.org/dataset/pak-glide-events";

/** Name of the feed in use, so page labels stay honest if the URL is overridden. */
export const HISTORICAL_ARCHIVE_SOURCE_LABEL = /gdacs\.org/i.test(HISTORICAL_ARCHIVE_URL)
  ? "GDACS"
  : /humdata\.org|glide/i.test(HISTORICAL_ARCHIVE_URL)
    ? "GLIDE / HDX"
    : "Public archive";

export const HISTORICAL_ARCHIVE_CACHE_KEY = "floodguard.historical-floods.archive.v1";

/** Short request budget: fail fast and fall back to bundled sample records. */
export const HISTORICAL_ARCHIVE_TIMEOUT_MS = 4000;

/** Cached archive records are reused for instant first paint and expire after 24h. */
export const HISTORICAL_ARCHIVE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const ARCHIVE_COLORS = ["#7c3aed", "#2563eb", "#0891b2", "#dc2626", "#0d9488", "#c026d3"];

const PROVINCE_RULES: Array<[RegExp, Province]> = [
  [/sindh/i, "Sindh"],
  [/punjab/i, "Punjab"],
  [/khyber|pakhtunkhwa|nwfp|north[-\s]?west frontier/i, "Khyber Pakhtunkhwa"],
  [/baloch|baluch/i, "Balochistan"],
  [/islamabad/i, "Islamabad Capital Territory"],
  [/azad|kashmir|\bajk\b/i, "Azad Jammu & Kashmir"],
  [/gilgit|baltistan|northern areas/i, "Gilgit-Baltistan"],
];

const PROVINCE_VALUES = new Set<string>([
  "Sindh",
  "Punjab",
  "Khyber Pakhtunkhwa",
  "Balochistan",
  "Islamabad Capital Territory",
  "Azad Jammu & Kashmir",
  "Gilgit-Baltistan",
  "Nationwide",
]);

/** HDX fills missing coordinates with the geographic centre of Pakistan; treat it as unknown. */
const DEFAULT_POINT = { lat: 30.375321, lng: 69.345116 };

export interface ArchiveCache {
  fetchedAt: number;
  records: HistoricalEvent[];
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function asNumber(value: unknown): number | undefined {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : Number.NaN;
  return Number.isFinite(n) ? n : undefined;
}

function decodeEntities(input: string): string {
  return input
    .replace(/<[^>]*>/g, " ")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCharCode(parseInt(code, 16)))
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function isUsableCoordinate(lat?: number, lng?: number): boolean {
  if (lat === undefined || lng === undefined) return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (lat < 23 || lat > 38 || lng < 60 || lng > 78) return false;
  if (Math.abs(lat - DEFAULT_POINT.lat) < 0.02 && Math.abs(lng - DEFAULT_POINT.lng) < 0.02) return false;
  return true;
}

function inferProvinceFromCoords(lat?: number, lng?: number): Province | "Nationwide" {
  if (!isUsableCoordinate(lat, lng)) return "Nationwide";
  const inBox = (minLat: number, maxLat: number, minLng: number, maxLng: number) =>
    lat! >= minLat && lat! <= maxLat && lng! >= minLng && lng! <= maxLng;
  if (inBox(33.3, 34.0, 72.6, 73.5)) return "Islamabad Capital Territory";
  if (inBox(32.5, 35.2, 73.2, 75.6)) return "Azad Jammu & Kashmir";
  if (inBox(34.5, 37.5, 71.5, 78.0)) return "Gilgit-Baltistan";
  if (inBox(31.0, 37.1, 69.0, 74.6)) return "Khyber Pakhtunkhwa";
  if (inBox(27.5, 34.6, 69.4, 75.6)) return "Punjab";
  if (inBox(23.4, 28.6, 66.4, 71.6)) return "Sindh";
  if (inBox(23.4, 32.3, 60.0, 70.9)) return "Balochistan";
  return "Nationwide";
}

export function normalizeProvince(
  text: string,
  lat?: number,
  lng?: number,
): Province | "Nationwide" {
  const matches = new Set<Province>();
  for (const [pattern, province] of PROVINCE_RULES) {
    if (pattern.test(text)) matches.add(province);
  }
  if (matches.size === 1) return Array.from(matches)[0];
  if (matches.size > 1) return "Nationwide";
  return inferProvinceFromCoords(lat, lng);
}

function parseDistricts(location: string): string[] {
  if (!location) return [];
  const generic = /^(pakistan|country|nationwide|various|multiple|southern|northern|eastern|western|central|parts?)$/i;
  const parts = location
    .split(/[,;/]|\band\b/gi)
    .map((part) => part.replace(/\(.*?\)/g, "").replace(/\s+/g, " ").trim())
    .filter((part) => part.length > 2 && !generic.test(part));
  return Array.from(new Set(parts)).slice(0, 8);
}

function formatEventDate(year: number, month?: number, day?: number, duration?: number): string | undefined {
  if (!Number.isFinite(year) || year < 1900) return undefined;
  const start = new Date(Date.UTC(year, Math.max(0, (month || 1) - 1), Math.max(1, day || 1)));
  if (Number.isNaN(start.getTime())) return String(year);
  const days = Math.max(0, Math.round(duration || 0));
  const formatter = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  if (days > 1) {
    const end = new Date(start.getTime() + (days - 1) * 86_400_000);
    return `${formatter.format(start)} – ${formatter.format(end)}`;
  }
  return formatter.format(start);
}

function hashString(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function asProvinceOrNationwide(value: unknown): Province | "Nationwide" {
  return typeof value === "string" && PROVINCE_VALUES.has(value)
    ? (value as Province | "Nationwide")
    : "Nationwide";
}

/** Map one feature from the HDX / GLIDE GeoJSON feed into the UI record shape. */
function fromGlideFeature(value: unknown): HistoricalEvent | null {
  const feature = asRecord(value);
  if (!feature) return null;
  const properties = asRecord(feature.properties);
  if (!properties) return null;

  const eventType = String(properties.event ?? "").toUpperCase();
  const glidenumber = asString(properties.glidenumber);
  if (eventType && eventType !== "FL") return null;
  if (!eventType && !glidenumber?.startsWith("FL-")) return null;

  const geometry = asRecord(feature.geometry);
  const coordinates = Array.isArray(geometry?.coordinates) ? geometry!.coordinates as unknown[] : [];
  const rawLng = asNumber(coordinates[0]) ?? asNumber(properties.longitude);
  const rawLat = asNumber(coordinates[1]) ?? asNumber(properties.latitude);
  const usableCoords = isUsableCoordinate(rawLat, rawLng);

  const location = decodeEntities(asString(properties.location) ?? "");
  const comments = decodeEntities(asString(properties.comments) ?? "");
  const year = asNumber(properties.year)
    ?? (glidenumber ? asNumber(glidenumber.slice(3, 7)) : undefined)
    ?? new Date().getFullYear();
  const affected = Math.max(0, asNumber(properties.affected) ?? 0);
  const month = asNumber(properties.month);
  const day = asNumber(properties.day);
  const duration = asNumber(properties.duration) ?? 0;

  const province = normalizeProvince(`${location} ${comments}`, usableCoords ? rawLat : undefined, usableCoords ? rawLng : undefined);
  const locationLabel = location || (province === "Nationwide" ? "Pakistan" : province);
  const districts = parseDistricts(location);
  const id = `archive-${glidenumber ?? asString(properties.docid) ?? `${year}-${locationLabel}`}`;
  const color = ARCHIVE_COLORS[hashString(id) % ARCHIVE_COLORS.length];

  return {
    id,
    year,
    name: `Flood event — ${locationLabel}`,
    province,
    affectedDistricts: districts.length ? districts : [locationLabel],
    estimatedAffectedPeople: affected,
    estimatedHousesDamaged: 0,
    peakRiverLevelNote: "No river-level reading is included in this GLIDE archive record.",
    description:
      comments ||
      `GLIDE archive record for ${locationLabel}. No narrative summary is included in the source record.`,
    sourceNote: `${glidenumber ? `GLIDE ${glidenumber}` : "GLIDE incident"} · ADRC / HDX public archive`,
    color,
    beforeImageLabel: "Esri World Imagery",
    afterImageLabel: "OpenStreetMap",
    source: "archive",
    latitude: usableCoords ? rawLat : undefined,
    longitude: usableCoords ? rawLng : undefined,
    locationLabel,
    glideNumber: glidenumber,
    sourceUrl: HISTORICAL_ARCHIVE_PAGE_URL,
    affectedPeopleReported: affected > 0,
    housesDamagedReported: false,
    eventDateLabel: formatEventDate(year, month, day, duration),
    durationDays: duration,
  };
}

function isGdacsFeature(properties: Record<string, unknown>): boolean {
  return properties.eventtype !== undefined || properties.fromdate !== undefined || properties.alertlevel !== undefined;
}

/** Map one feature from the public GDACS flood event list into the UI record shape. */
function fromGdacsFeature(value: unknown): HistoricalEvent | null {
  const feature = asRecord(value);
  if (!feature) return null;
  const properties = asRecord(feature.properties);
  if (!properties) return null;

  const eventType = String(properties.eventtype ?? "FL").toUpperCase();
  if (eventType !== "FL") return null;

  const geometry = asRecord(feature.geometry);
  const coordinates = Array.isArray(geometry?.coordinates) ? geometry!.coordinates as unknown[] : [];
  const rawLng = asNumber(coordinates[0]);
  const rawLat = asNumber(coordinates[1]);
  const usableCoords = isUsableCoordinate(rawLat, rawLng);

  const fromDate = asString(properties.fromdate) ? new Date(asString(properties.fromdate)!) : null;
  const toDate = asString(properties.todate) ? new Date(asString(properties.todate)!) : null;
  const validFrom = fromDate && !Number.isNaN(fromDate.getTime()) ? fromDate : null;
  const validTo = toDate && !Number.isNaN(toDate.getTime()) ? toDate : null;
  const year = validFrom ? validFrom.getUTCFullYear() : new Date().getFullYear();
  const durationDays = validFrom && validTo && validTo.getTime() >= validFrom.getTime()
    ? Math.max(1, Math.round((validTo.getTime() - validFrom.getTime()) / 86_400_000) + 1)
    : 1;

  const alert = decodeEntities(asString(properties.alertlevel) ?? "Flood");
  const source = decodeEntities(asString(properties.source) ?? "GDACS");
  const country = decodeEntities(asString(properties.country) ?? "Pakistan");
  const eventId = asNumber(properties.eventid) ?? asString(properties.eventid) ?? hashString(String(properties.fromdate ?? year)).toString(36);
  const glide = asString(properties.glide);
  const reportUrl = asRecord(properties.url);
  const sourceUrl = asString(reportUrl?.report) ?? asString(reportUrl?.details) ?? "https://www.gdacs.org/";

  const province = normalizeProvince("", usableCoords ? rawLat : undefined, usableCoords ? rawLng : undefined);
  const locationLabel = province === "Nationwide" ? "Pakistan" : province;
  const description =
    decodeEntities(asString(properties.htmldescription) ?? "") ||
    `${alert} flood alert in ${country} from ${validFrom ? validFrom.toISOString().slice(0, 10) : year} (${source}).`;
  const color = alert.toLowerCase().includes("red")
    ? "#dc2626"
    : alert.toLowerCase().includes("orange")
      ? "#d97706"
      : "#0d9488";

  return {
    id: `gdacs-${eventId}`,
    year,
    name: `Flood event — ${locationLabel}`,
    province,
    affectedDistricts: [locationLabel],
    estimatedAffectedPeople: 0,
    estimatedHousesDamaged: 0,
    peakRiverLevelNote: `GDACS alert level: ${alert}. No river-level reading is included in this archive record.`,
    description,
    sourceNote: `GDACS event ${eventId}${glide ? ` · GLIDE ${glide}` : ""} · European Commission JRC public archive · Region inferred from event centroid`,
    color,
    beforeImageLabel: "Esri World Imagery",
    afterImageLabel: "OpenStreetMap",
    source: "archive",
    latitude: usableCoords ? rawLat : undefined,
    longitude: usableCoords ? rawLng : undefined,
    locationLabel,
    glideNumber: glide,
    sourceUrl,
    affectedPeopleReported: false,
    housesDamagedReported: false,
    eventDateLabel: validFrom
      ? formatEventDate(year, validFrom.getUTCMonth() + 1, validFrom.getUTCDate(), durationDays)
      : undefined,
    durationDays,
  };
}

/** Map a plain `HistoricalEvent` shaped object (e.g. a custom public JSON feed). */
function fromPlainRecord(value: unknown): HistoricalEvent | null {
  const record = asRecord(value);
  if (!record) return null;
  const year = asNumber(record.year);
  const name = asString(record.name);
  if (year === undefined || !name) return null;

  const affected = Math.max(0, asNumber(record.estimatedAffectedPeople) ?? 0);
  const houses = Math.max(0, asNumber(record.estimatedHousesDamaged) ?? 0);
  const lat = asNumber(record.latitude);
  const lng = asNumber(record.longitude);
  const id = asString(record.id) ?? `archive-${year}-${hashString(name).toString(36)}`;
  const districts = Array.isArray(record.affectedDistricts)
    ? record.affectedDistricts.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : [];

  return {
    id,
    year,
    name,
    province: asProvinceOrNationwide(record.province),
    affectedDistricts: districts,
    estimatedAffectedPeople: affected,
    estimatedHousesDamaged: houses,
    peakRiverLevelNote: asString(record.peakRiverLevelNote) ?? "No river-level reading is included in this archive record.",
    description: asString(record.description) ?? "Public archive record.",
    sourceNote: asString(record.sourceNote) ?? "Public archive record.",
    color: asString(record.color) ?? ARCHIVE_COLORS[hashString(id) % ARCHIVE_COLORS.length],
    beforeImageLabel: asString(record.beforeImageLabel) ?? "Esri World Imagery",
    afterImageLabel: asString(record.afterImageLabel) ?? "OpenStreetMap",
    source: "archive",
    latitude: isUsableCoordinate(lat, lng) ? lat : undefined,
    longitude: isUsableCoordinate(lat, lng) ? lng : undefined,
    locationLabel: asString(record.locationLabel) ?? asString(record.province) ?? "Pakistan",
    glideNumber: asString(record.glideNumber),
    sourceUrl: asString(record.sourceUrl),
    affectedPeopleReported: typeof record.affectedPeopleReported === "boolean" ? record.affectedPeopleReported : affected > 0,
    housesDamagedReported: typeof record.housesDamagedReported === "boolean" ? record.housesDamagedReported : houses > 0,
    eventDateLabel: asString(record.eventDateLabel),
    durationDays: asNumber(record.durationDays),
  };
}

export function mapArchivePayload(payload: unknown): HistoricalEvent[] {
  const root = asRecord(payload);
  let mapped: Array<HistoricalEvent | null> = [];

  if (root && Array.isArray(root.features)) {
    mapped = root.features.map((feature) => {
      const record = asRecord(feature);
      const properties = asRecord(record?.properties);
      if (properties && isGdacsFeature(properties)) return fromGdacsFeature(feature);
      return fromGlideFeature(feature);
    });
  } else if (root && Array.isArray(root.records)) {
    mapped = root.records.map(fromPlainRecord);
  } else if (Array.isArray(payload)) {
    mapped = payload.map(fromPlainRecord);
  }

  const unique = new Map<string, HistoricalEvent>();
  for (const record of mapped) {
    if (!record || unique.has(record.id)) continue;
    unique.set(record.id, record);
  }

  return Array.from(unique.values()).sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));
}

/**
 * Fetch the public historical archive with a short abort budget.
 * Throws on timeout, network error, HTTP error, malformed JSON or empty data.
 */
export async function fetchHistoricalArchive(): Promise<HistoricalEvent[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), HISTORICAL_ARCHIVE_TIMEOUT_MS);
  try {
    const response = await fetch(HISTORICAL_ARCHIVE_URL, {
      method: "GET",
      signal: controller.signal,
      redirect: "follow",
      headers: { Accept: "application/geo+json, application/json" },
    });
    if (!response.ok) {
      throw new Error(`Historical archive request failed (${response.status})`);
    }
    const payload: unknown = await response.json();
    const records = mapArchivePayload(payload);
    if (!records.length) {
      throw new Error("Historical archive returned no flood records");
    }
    return records;
  } finally {
    clearTimeout(timeout);
  }
}

export function readArchiveCache(): ArchiveCache | null {
  try {
    const raw = window.localStorage.getItem(HISTORICAL_ARCHIVE_CACHE_KEY);
    if (!raw) return null;
    const parsed = asRecord(JSON.parse(raw) as unknown);
    if (!parsed || parsed.version !== 1) return null;
    const fetchedAt = asNumber(parsed.fetchedAt);
    if (fetchedAt === undefined || Date.now() - fetchedAt > HISTORICAL_ARCHIVE_CACHE_TTL_MS) return null;
    const rawRecords = Array.isArray(parsed.records) ? parsed.records : [];
    const records = rawRecords
      .map(fromPlainRecord)
      .filter((record): record is HistoricalEvent => record !== null);
    if (!records.length) return null;
    return { fetchedAt, records: records.sort((a, b) => a.year - b.year || a.id.localeCompare(b.id)) };
  } catch {
    return null;
  }
}

export function writeArchiveCache(records: HistoricalEvent[]): void {
  try {
    window.localStorage.setItem(
      HISTORICAL_ARCHIVE_CACHE_KEY,
      JSON.stringify({ version: 1, fetchedAt: Date.now(), records }),
    );
  } catch {
    // Storage can be full or blocked; the page keeps working from memory.
  }
}
