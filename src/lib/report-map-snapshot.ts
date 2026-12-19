"use client";

import { SCHEMATIC_PROVINCE_BOUNDARIES } from "@/data/geo";
import { DEMO_LOCATIONS } from "@/data/locations";
import { PAKISTAN_CENTER } from "@/lib/map-config";
import {
  getRiverFlowsForQuery,
  type HistoricalRiverFlow,
} from "@/lib/historical-river-flows";
import { matchPlace } from "@/lib/location-matching";
import type { Province, ReportMapSnapshot, RiskReport } from "@/lib/types";

const WIDTH = 1600;
const HEIGHT = 900;
const FRAME_MARGIN = 28;

const SATELLITE_TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const SATELLITE_ATTRIBUTION = "Imagery © Esri, Maxar, Earthstar Geographics";
const STREET_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const STREET_ATTRIBUTION = "© OpenStreetMap contributors";
const FALLBACK_ATTRIBUTION = "Basemap tiles unavailable — vector fallback";

const FONT_STACK = 'Geist, "Segoe UI", system-ui, sans-serif';
const MONO_STACK = '"Geist Mono", "Cascadia Code", Consolas, monospace';

const PROVINCE_CENTERS: Record<Province | "All provinces", [number, number]> = {
  Sindh: [26.0, 68.6],
  Punjab: [31.1, 72.6],
  "Khyber Pakhtunkhwa": [34.2, 71.9],
  Balochistan: [28.3, 65.8],
  "Islamabad Capital Territory": [33.68, 73.05],
  "Azad Jammu & Kashmir": [34.0, 74.0],
  "Gilgit-Baltistan": [35.8, 74.4],
  "All provinces": PAKISTAN_CENTER,
};

async function importLeaflet() {
  const mod = await import("leaflet");
  return mod.default;
}

type LeafletModule = Awaited<ReturnType<typeof importLeaflet>>;
type LeafletMap = ReturnType<LeafletModule["map"]>;
type LeafletTileLayer = ReturnType<LeafletModule["tileLayer"]>;
type LeafletBounds = ReturnType<LeafletModule["latLngBounds"]>;

interface Point {
  x: number;
  y: number;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface MapTarget {
  latitude: number;
  longitude: number;
  name: string;
  province: Province | "All provinces";
  district?: string;
  tehsilName?: string;
  tehsilCode?: string;
}

interface VisibleFlow {
  flow: HistoricalRiverFlow;
  points: Point[];
}

type SnapshotMode = "satellite" | "street" | "vector-fallback";

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function coordinatePair(lat: unknown, lng: unknown): [number, number] | undefined {
  if (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -85 &&
    lat <= 85 &&
    lng >= -180 &&
    lng <= 180
  ) {
    return [lat, lng];
  }
  return undefined;
}

function normalizeLabel(value: string): string {
  return value.toLowerCase().replace(/\(.*?\)/g, "").trim();
}

function findDemoLocation(report: RiskReport) {
  const needles = [
    report.locationName,
    report.district,
    report.tehsil,
    report.assessment?.location.tehsilName,
    report.assessment?.location.district,
  ]
    .filter((value): value is string => Boolean(value))
    .map(normalizeLabel)
    .filter(Boolean);

  for (const needle of needles) {
    const exact = DEMO_LOCATIONS.find((location) => {
      const name = normalizeLabel(location.name);
      const district = location.district ? normalizeLabel(location.district) : "";
      return name === needle || district === needle;
    });
    if (exact) return exact;
  }

  for (const needle of needles) {
    const partial = DEMO_LOCATIONS.find((location) => {
      const name = normalizeLabel(location.name);
      const district = location.district ? normalizeLabel(location.district) : "";
      return (
        name.includes(needle) ||
        needle.includes(name) ||
        (district && (district.includes(needle) || needle.includes(district)))
      );
    });
    if (partial) return partial;
  }

  return undefined;
}

function resolveReportTarget(report: RiskReport): MapTarget {
  const assessment = report.assessment;
  const demoLocation = findDemoLocation(report);

  const resolved =
    coordinatePair(report.latitude, report.longitude) ??
    coordinatePair(assessment?.query.latitude, assessment?.query.longitude) ??
    (demoLocation
      ? coordinatePair(demoLocation.latitude, demoLocation.longitude)
      : undefined) ??
    PROVINCE_CENTERS[report.province] ??
    PAKISTAN_CENTER;
  const [latitude, longitude] = resolved;

  const nearby = matchPlace(latitude, longitude, 0.35);
  const tehsilName =
    assessment?.location.tehsilName ??
    report.tehsil ??
    nearby.tehsilName ??
    demoLocation?.name;
  const district =
    assessment?.location.district ??
    report.district ??
    nearby.district ??
    demoLocation?.district;
  const province = assessment?.location.province ?? report.province;
  const name =
    report.locationName && report.locationName !== "Demo location"
      ? report.locationName
      : tehsilName ?? demoLocation?.name ?? report.district ?? report.province;

  return {
    latitude,
    longitude,
    name,
    province,
    district: district && district !== "—" ? district : undefined,
    tehsilName,
    tehsilCode: report.tehsilCode ?? assessment?.location.tehsilCode,
  };
}

function computeTargetBounds(L: LeafletModule, target: MapTarget): LeafletBounds {
  const cosLat = Math.max(Math.cos((target.latitude * Math.PI) / 180), 0.2);
  // Keep the selected location centered and show a readable regional reach
  // of its river corridors (roughly 85 km tall at zoom 10).
  const latRadius = 0.38;
  const lngRadius = 0.68 / cosLat;
  const bounds = L.latLngBounds(
    [target.latitude - latRadius, target.longitude - lngRadius],
    [target.latitude + latRadius, target.longitude + lngRadius],
  );
  return bounds;
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });
}

function isLoadedTile(img: HTMLImageElement): boolean {
  return (
    img.classList.contains("leaflet-tile-loaded") &&
    img.complete &&
    img.naturalWidth > 0 &&
    !img.src.startsWith("data:")
  );
}

function getLoadedTileImages(container: HTMLElement): HTMLImageElement[] {
  return Array.from(container.querySelectorAll<HTMLImageElement>("img.leaflet-tile")).filter(isLoadedTile);
}

interface TileAttempt {
  layer: LeafletTileLayer;
  ok: boolean;
  loaded: number;
  total: number;
}

function loadTileLayer(
  L: LeafletModule,
  map: LeafletMap,
  url: string,
  options: { maxZoom: number; maxNativeZoom: number },
  timeoutMs: number,
): Promise<TileAttempt> {
  return new Promise((resolve) => {
    const layer = L.tileLayer(url, {
      attribution: "",
      maxZoom: options.maxZoom,
      maxNativeZoom: options.maxNativeZoom,
      detectRetina: false,
      crossOrigin: "anonymous",
      keepBuffer: 1,
      updateWhenIdle: false,
    });

    let done = false;
    let errors = 0;
    let timer = 0;

    const finish = () => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      layer.off("tileerror", handleTileError);
      layer.off("load", finish);
      const container = map.getContainer();
      const tiles = Array.from(container.querySelectorAll<HTMLImageElement>("img.leaflet-tile"));
      const loaded = tiles.filter(isLoadedTile).length;
      const total = tiles.length;
      // Only accept a fully covered basemap; partial tile grids would leave
      // empty corners in the captured snapshot, so fall back instead.
      const ok = loaded >= 4 && loaded === total;
      resolve({ layer, ok, loaded, total });
    };

    const handleTileError = () => {
      errors += 1;
      if (errors >= 8) finish();
    };

    layer.on("tileerror", handleTileError);
    layer.on("load", finish);
    layer.addTo(map);
    map.invalidateSize({ animate: false });
    timer = window.setTimeout(finish, timeoutMs);
  });
}

/* -------------------------------------------------------------------------- */
/* Canvas drawing helpers                                                      */
/* -------------------------------------------------------------------------- */

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function fillRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke?: string,
  lineWidth = 2,
) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function expandRect(rect: Rect, pad: number): Rect {
  return { x: rect.x - pad, y: rect.y - pad, w: rect.w + pad * 2, h: rect.h + pad * 2 };
}

function rectsOverlap(a: Rect, b: Rect, pad = 0): boolean {
  const ea = expandRect(a, pad);
  const eb = expandRect(b, pad);
  return ea.x < eb.x + eb.w && ea.x + ea.w > eb.x && ea.y < eb.y + eb.h && ea.y + ea.h > eb.y;
}

function overlapArea(a: Rect, b: Rect): number {
  const x = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const y = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  return x * y;
}

function totalOverlap(rect: Rect, others: Rect[]): number {
  return others.reduce((sum, other) => sum + overlapArea(rect, other), 0);
}

function isInsideCanvas(rect: Rect, margin = FRAME_MARGIN): boolean {
  return (
    rect.x >= margin &&
    rect.y >= margin &&
    rect.x + rect.w <= WIDTH - margin &&
    rect.y + rect.h <= HEIGHT - margin
  );
}

function clampRectToCanvas(rect: Rect, margin = FRAME_MARGIN): Rect {
  return {
    ...rect,
    x: clamp(rect.x, margin, Math.max(margin, WIDTH - margin - rect.w)),
    y: clamp(rect.y, margin, Math.max(margin, HEIGHT - margin - rect.h)),
  };
}

function closestPointOnRect(px: number, py: number, rect: Rect): Point {
  return {
    x: clamp(px, rect.x, rect.x + rect.w),
    y: clamp(py, rect.y, rect.y + rect.h),
  };
}

function drawFallbackBackground(ctx: CanvasRenderingContext2D, withGrid: boolean) {
  const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  gradient.addColorStop(0, "#10232b");
  gradient.addColorStop(0.55, "#183039");
  gradient.addColorStop(1, "#1d3940");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  if (!withGrid) return;

  ctx.save();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= WIDTH; x += 100) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y <= HEIGHT; y += 100) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTiles(ctx: CanvasRenderingContext2D, container: HTMLElement) {
  drawFallbackBackground(ctx, false);
  const containerRect = container.getBoundingClientRect();
  const images = getLoadedTileImages(container);
  for (const img of images) {
    const rect = img.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;
    ctx.drawImage(
      img,
      rect.left - containerRect.left,
      rect.top - containerRect.top,
      rect.width,
      rect.height,
    );
  }
}

function applyMapContrast(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.fillStyle = "rgba(5, 15, 22, 0.2)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const vignette = ctx.createRadialGradient(
    WIDTH / 2,
    HEIGHT / 2,
    Math.min(WIDTH, HEIGHT) * 0.3,
    WIDTH / 2,
    HEIGHT / 2,
    Math.max(WIDTH, HEIGHT) * 0.72,
  );
  vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
  vignette.addColorStop(1, "rgba(0, 0, 0, 0.32)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.restore();
}

function drawProvinceBoundaries(ctx: CanvasRenderingContext2D, map: LeafletMap) {
  ctx.save();
  ctx.strokeStyle = "rgba(226, 232, 240, 0.3)";
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 10]);
  for (const feature of SCHEMATIC_PROVINCE_BOUNDARIES.features) {
    if (feature.geometry.type !== "Polygon") continue;
    for (const ring of feature.geometry.coordinates) {
      ctx.beginPath();
      ring.forEach(([lng, lat], index) => {
        const point = map.latLngToContainerPoint([lat, lng]);
        if (index === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
      });
      ctx.stroke();
    }
  }
  ctx.restore();
}

function projectFlow(flow: HistoricalRiverFlow, map: LeafletMap): Point[] {
  return flow.path.map(([lat, lng]) => {
    const point = map.latLngToContainerPoint([lat, lng]);
    return { x: point.x, y: point.y };
  });
}

function pointsBoundingBox(points: Point[]): Rect {
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const point of points) {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

function flowIntersectsViewport(points: Point[]): boolean {
  if (points.length < 2) return false;
  const bbox = pointsBoundingBox(points);
  return (
    bbox.x <= WIDTH + 80 &&
    bbox.x + bbox.w >= -80 &&
    bbox.y <= HEIGHT + 80 &&
    bbox.y + bbox.h >= -80
  );
}

function tracePolyline(ctx: CanvasRenderingContext2D, points: Point[]) {
  if (points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let index = 1; index < points.length; index += 1) {
    ctx.lineTo(points[index].x, points[index].y);
  }
}

function clipSegmentToRect(a: Point, b: Point, rect: Rect): [Point, Point] | null {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let t0 = 0;
  let t1 = 1;
  const p = [-dx, dx, -dy, dy];
  const q = [a.x - rect.x, rect.x + rect.w - a.x, a.y - rect.y, rect.y + rect.h - a.y];

  for (let index = 0; index < 4; index += 1) {
    if (p[index] === 0) {
      if (q[index] < 0) return null;
      continue;
    }
    const ratio = q[index] / p[index];
    if (p[index] < 0) {
      if (ratio > t1) return null;
      if (ratio > t0) t0 = ratio;
    } else {
      if (ratio < t0) return null;
      if (ratio < t1) t1 = ratio;
    }
  }

  return [
    { x: a.x + dx * t0, y: a.y + dy * t0 },
    { x: a.x + dx * t1, y: a.y + dy * t1 },
  ];
}

function lerpPoint(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function sampleArrowsAlongVisiblePath(
  points: Point[],
  rect: Rect,
  spacing = 230,
): Array<{ point: Point; angle: number }> {
  const arrows: Array<{ point: Point; angle: number }> = [];
  let travelled = 0;
  let nextAt = spacing * 0.45;

  for (let index = 1; index < points.length; index += 1) {
    const clipped = clipSegmentToRect(points[index - 1], points[index], rect);
    if (!clipped) continue;
    const [start, end] = clipped;
    const length = Math.hypot(end.x - start.x, end.y - start.y);
    if (length < 0.01) continue;
    while (nextAt <= travelled + length) {
      const t = (nextAt - travelled) / length;
      arrows.push({
        point: lerpPoint(start, end, t),
        angle: Math.atan2(end.y - start.y, end.x - start.x),
      });
      nextAt += spacing;
    }
    travelled += length;
  }

  if (arrows.length === 0) {
    for (let index = 1; index < points.length; index += 1) {
      const clipped = clipSegmentToRect(points[index - 1], points[index], rect);
      if (!clipped) continue;
      const [start, end] = clipped;
      arrows.push({
        point: lerpPoint(start, end, 0.5),
        angle: Math.atan2(end.y - start.y, end.x - start.x),
      });
      break;
    }
  }

  return arrows;
}

function sampleVisiblePointsAlongPath(points: Point[], rect: Rect): Point[] {
  const segments: Array<[Point, Point, number]> = [];
  let total = 0;
  for (let index = 1; index < points.length; index += 1) {
    const clipped = clipSegmentToRect(points[index - 1], points[index], rect);
    if (!clipped) continue;
    const [start, end] = clipped;
    const length = Math.hypot(end.x - start.x, end.y - start.y);
    if (length < 0.01) continue;
    segments.push([start, end, length]);
    total += length;
  }
  if (!segments.length || total <= 0) return [];

  const fractions = [0.5, 0.35, 0.65, 0.24, 0.76, 0.14, 0.86];
  return fractions.map((fraction) => {
    let target = fraction * total;
    for (let index = 0; index < segments.length; index += 1) {
      const [start, end, length] = segments[index];
      if (target <= length || index === segments.length - 1) {
        const t = length > 0 ? clamp(target / length, 0, 1) : 0;
        return lerpPoint(start, end, t);
      }
      target -= length;
    }
    return segments[segments.length - 1][0];
  });
}

function drawFlowArrow(ctx: CanvasRenderingContext2D, point: Point, angle: number) {
  ctx.save();
  ctx.translate(point.x, point.y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(19, 0);
  ctx.lineTo(-10, -12);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-10, 12);
  ctx.closePath();
  ctx.fillStyle = "#f0f9ff";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#075985";
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();
}

function drawRiverFlow(ctx: CanvasRenderingContext2D, points: Point[], arrowRect: Rect) {
  if (points.length < 2) return;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  tracePolyline(ctx, points);
  ctx.strokeStyle = "rgba(4, 18, 28, 0.75)";
  ctx.lineWidth = 15;
  ctx.stroke();

  tracePolyline(ctx, points);
  ctx.strokeStyle = "rgba(56, 189, 248, 0.34)";
  ctx.lineWidth = 11;
  ctx.stroke();

  tracePolyline(ctx, points);
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 5.5;
  ctx.stroke();

  tracePolyline(ctx, points);
  ctx.strokeStyle = "rgba(224, 242, 254, 0.85)";
  ctx.lineWidth = 1.8;
  ctx.setLineDash([16, 13]);
  ctx.stroke();
  ctx.restore();

  const arrows = sampleArrowsAlongVisiblePath(points, arrowRect);
  for (const arrow of arrows) drawFlowArrow(ctx, arrow.point, arrow.angle);
}

function shortRiverName(name: string): string {
  const first = name.split(/[—–]/)[0]?.trim();
  return first || name.replace(/\s+corridor.*$/i, "").trim();
}

function drawRiverLabels(
  ctx: CanvasRenderingContext2D,
  flows: VisibleFlow[],
  labelArea: Rect,
  reserved: Rect[],
) {
  const placed = [...reserved];
  const usedNames = new Set<string>();

  for (const { flow, points } of flows) {
    const label = shortRiverName(flow.name);
    if (!label || usedNames.has(label)) continue;

    ctx.font = `600 22px ${FONT_STACK}`;
    const textWidth = ctx.measureText(label).width;
    const boxW = Math.ceil(textWidth + 78);
    const boxH = 46;
    const candidatePoints = sampleVisiblePointsAlongPath(points, labelArea);
    if (!candidatePoints.length) continue;

    const candidates: Rect[] = [];
    for (const point of candidatePoints) {
      candidates.push(
        { x: point.x - boxW / 2, y: point.y - boxH - 20, w: boxW, h: boxH },
        { x: point.x - boxW / 2, y: point.y + 20, w: boxW, h: boxH },
        { x: point.x + 24, y: point.y - boxH / 2, w: boxW, h: boxH },
        { x: point.x - boxW - 24, y: point.y - boxH / 2, w: boxW, h: boxH },
      );
    }

    let chosen: Rect | null = null;
    let best: { rect: Rect; overlap: number } | null = null;
    for (const candidate of candidates) {
      const inside = isInsideCanvas(candidate);
      const rect = inside ? candidate : clampRectToCanvas(candidate);
      const overlap = totalOverlap(rect, placed);
      if (inside && overlap === 0) {
        chosen = rect;
        break;
      }
      if (!best || overlap < best.overlap) best = { rect, overlap };
    }
    const box = chosen ?? best?.rect ?? null;
    if (!box) continue;

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.28)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 5;
    fillRoundRect(ctx, box.x, box.y, box.w, box.h, 12, "rgba(255, 255, 255, 0.95)", undefined);
    ctx.restore();
    fillRoundRect(ctx, box.x, box.y, box.w, box.h, 12, "rgba(255, 255, 255, 0.95)", "#7dd3fc", 2.5);

    // Small blue flow glyph.
    const iconY = box.y + box.h / 2;
    ctx.strokeStyle = "#0284c7";
    ctx.fillStyle = "#0284c7";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(box.x + 18, iconY);
    ctx.lineTo(box.x + 42, iconY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(box.x + 50, iconY);
    ctx.lineTo(box.x + 38, iconY - 8);
    ctx.lineTo(box.x + 38, iconY + 8);
    ctx.closePath();
    ctx.fill();

    ctx.font = `600 22px ${FONT_STACK}`;
    ctx.fillStyle = "#0f172a";
    ctx.textBaseline = "middle";
    ctx.fillText(label, box.x + 62, iconY + 1);
    ctx.textBaseline = "top";

    usedNames.add(label);
    placed.push(box);
  }
}

function formatCoordinate(value: number, axis: "lat" | "lng"): string {
  const direction = axis === "lat" ? (value >= 0 ? "N" : "S") : value >= 0 ? "E" : "W";
  return `${Math.abs(value).toFixed(5)}° ${direction}`;
}

interface CalloutLayout {
  rect: Rect;
  titleFont: string;
  coordFont: string;
  metaFont: string;
  lines: {
    title: string;
    coords: string;
    metaLines: string[];
  };
}

function layoutCallout(
  ctx: CanvasRenderingContext2D,
  target: MapTarget,
  marker: Point,
  reserved: Rect[],
): CalloutLayout {
  const eyebrow = "SELECTED REPORT LOCATION";
  const title = target.name;
  const coords = `${formatCoordinate(target.latitude, "lat")}, ${formatCoordinate(target.longitude, "lng")}`;
  const metaLines: string[] = [];

  const tehsilLine = target.tehsilName
    ? `Tehsil: ${target.tehsilName}${target.tehsilCode ? ` (${target.tehsilCode})` : ""}`
    : null;
  if (tehsilLine) metaLines.push(tehsilLine);

  const adminLine = [
    target.district && target.district !== target.tehsilName ? target.district : undefined,
    target.province,
  ]
    .filter((value): value is string => Boolean(value) && value !== "All provinces")
    .join(" · ");
  if (adminLine) metaLines.push(adminLine);

  const eyebrowFont = `700 18px ${FONT_STACK}`;
  const titleFont = `700 34px ${FONT_STACK}`;
  const coordFont = `500 23px ${MONO_STACK}`;
  const metaFont = `500 22px ${FONT_STACK}`;

  ctx.font = eyebrowFont;
  const eyebrowW = ctx.measureText(eyebrow).width;
  ctx.font = titleFont;
  const titleW = ctx.measureText(title).width;
  ctx.font = coordFont;
  const coordW = ctx.measureText(coords).width;
  ctx.font = metaFont;
  const metaW = metaLines.reduce((max, line) => Math.max(max, ctx.measureText(line).width), 0);

  const padX = 26;
  const padY = 22;
  const accent = 10;
  const boxW = Math.ceil(
    clamp(Math.max(eyebrowW, titleW, coordW, metaW) + padX * 2 + accent, 340, 590),
  );
  const boxH = Math.ceil(
    padY * 2 + 24 + 6 + 42 + 8 + 30 + (metaLines.length ? 4 + metaLines.length * 30 : 0),
  );

  const gap = 96;
  const candidates: Rect[] = [
    { x: marker.x + gap, y: marker.y - 42 - boxH, w: boxW, h: boxH },
    { x: marker.x - gap - boxW, y: marker.y - 42 - boxH, w: boxW, h: boxH },
    { x: marker.x + gap, y: marker.y + 40, w: boxW, h: boxH },
    { x: marker.x - gap - boxW, y: marker.y + 40, w: boxW, h: boxH },
    { x: marker.x - boxW / 2, y: marker.y - boxH - 112, w: boxW, h: boxH },
    { x: marker.x - boxW / 2, y: marker.y + 60, w: boxW, h: boxH },
  ];

  let chosen: Rect | null = null;
  let best: { rect: Rect; overlap: number } | null = null;
  for (const candidate of candidates) {
    const inside = isInsideCanvas(candidate);
    const rect = inside ? candidate : clampRectToCanvas(candidate);
    const overlap = totalOverlap(rect, reserved);
    if (inside && overlap === 0) {
      chosen = rect;
      break;
    }
    if (!best || overlap < best.overlap) best = { rect, overlap };
  }
  const rect = chosen ?? best?.rect ?? clampRectToCanvas(candidates[0]);

  return {
    rect,
    titleFont,
    coordFont,
    metaFont,
    lines: { title, coords, metaLines },
  };
}

function drawLeaderLine(ctx: CanvasRenderingContext2D, marker: Point, rect: Rect) {
  const anchor: Point = { x: marker.x, y: marker.y - 30 };
  const end = closestPointOnRect(anchor.x, anchor.y, rect);
  ctx.save();
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(anchor.x, anchor.y);
  ctx.lineTo(end.x, end.y);
  ctx.strokeStyle = "rgba(15, 23, 42, 0.6)";
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3.6;
  ctx.stroke();
  ctx.restore();
}

function drawPrimaryMarker(ctx: CanvasRenderingContext2D, point: Point) {
  ctx.save();
  ctx.translate(point.x, point.y);

  const pinRadius = 22;
  const centerY = -30;
  const tipDistance = 30;
  const tangentAngle = Math.acos(pinRadius / tipDistance);
  const leftAngle = Math.PI / 2 + tangentAngle;
  const rightAngle = Math.PI / 2 - tangentAngle;

  ctx.beginPath();
  ctx.arc(0, centerY, pinRadius, leftAngle, rightAngle + Math.PI * 2, false);
  ctx.lineTo(0, 0);
  ctx.closePath();
  const fill = ctx.createLinearGradient(-pinRadius, centerY - pinRadius, pinRadius, 0);
  fill.addColorStop(0, "#f87171");
  fill.addColorStop(0.5, "#ef4444");
  fill.addColorStop(1, "#b91c1c");
  ctx.fillStyle = fill;
  ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 8;
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, centerY, 8, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  ctx.restore();
}

function drawCallout(ctx: CanvasRenderingContext2D, layout: CalloutLayout) {
  const { rect, lines, titleFont, coordFont, metaFont } = layout;
  const padX = 26;
  const padY = 22;
  const accent = 10;

  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 9;
  fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 16, "rgba(255, 255, 255, 0.97)");
  ctx.restore();
  fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 16, "rgba(255, 255, 255, 0.97)", "#cbd5e1", 2);

  // Red accent bar clipped to the card's rounded corners.
  ctx.save();
  roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 16);
  ctx.clip();
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(rect.x, rect.y, accent, rect.h);
  ctx.restore();

  const contentX = rect.x + padX + accent;
  let cursorY = rect.y + padY;
  ctx.textBaseline = "top";

  ctx.font = `700 18px ${FONT_STACK}`;
  ctx.fillStyle = "#b91c1c";
  ctx.fillText("SELECTED REPORT LOCATION", contentX, cursorY);
  cursorY += 24 + 6;

  ctx.font = titleFont;
  ctx.fillStyle = "#0f172a";
  ctx.fillText(lines.title, contentX, cursorY);
  cursorY += 42 + 8;

  ctx.font = coordFont;
  ctx.fillStyle = "#334155";
  ctx.fillText(lines.coords, contentX, cursorY);
  cursorY += 30;

  if (lines.metaLines.length) {
    cursorY += 4;
    ctx.font = metaFont;
    ctx.fillStyle = "#475569";
    for (const line of lines.metaLines) {
      ctx.fillText(line, contentX, cursorY);
      cursorY += 30;
    }
  }
}

interface LegendLayout {
  rect: Rect;
  rowTextWidth: number;
}

function layoutLegend(ctx: CanvasRenderingContext2D, attribution: string): LegendLayout {
  ctx.font = `600 22px ${FONT_STACK}`;
  const rowWidth = Math.max(
    ctx.measureText("Selected report location").width,
    ctx.measureText("River flow (upstream → downstream)").width,
  );
  ctx.font = `500 15.5px ${FONT_STACK}`;
  const attributionWidth = ctx.measureText(attribution).width;
  const w = Math.ceil(Math.max(rowWidth + 70, attributionWidth) + 48 + 8);
  const h = 200;
  return {
    rect: { x: FRAME_MARGIN, y: HEIGHT - FRAME_MARGIN - h, w, h },
    rowTextWidth: rowWidth,
  };
}

function drawLegend(
  ctx: CanvasRenderingContext2D,
  layout: LegendLayout,
  attribution: string,
) {
  const { rect } = layout;
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 7;
  fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 16, "rgba(255, 255, 255, 0.96)");
  ctx.restore();
  fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 16, "rgba(255, 255, 255, 0.96)", "#cbd5e1", 2);

  const left = rect.x + 24;
  ctx.textBaseline = "top";

  ctx.font = `700 18px ${FONT_STACK}`;
  ctx.fillStyle = "#64748b";
  ctx.fillText("MAP LEGEND", left, rect.y + 20);

  const row1Top = rect.y + 58;
  const row1MidY = row1Top + 20;
  // Red pin swatch.
  ctx.save();
  ctx.translate(left + 22, row1MidY + 12);
  ctx.beginPath();
  ctx.arc(0, -6, 8.5, Math.PI * 0.15, Math.PI * 0.85, true);
  ctx.lineTo(0, 10);
  ctx.closePath();
  ctx.fillStyle = "#dc2626";
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  ctx.font = `600 22px ${FONT_STACK}`;
  ctx.fillStyle = "#0f172a";
  ctx.textBaseline = "middle";
  ctx.fillText("Selected report location", left + 58, row1MidY + 1);

  const row2Top = rect.y + 98;
  const row2MidY = row2Top + 20;
  ctx.strokeStyle = "#0284c7";
  ctx.fillStyle = "#0284c7";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(left + 4, row2MidY);
  ctx.lineTo(left + 34, row2MidY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(left + 46, row2MidY);
  ctx.lineTo(left + 34, row2MidY - 8);
  ctx.lineTo(left + 34, row2MidY + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#0f172a";
  ctx.fillText("River flow (upstream → downstream)", left + 58, row2MidY + 1);

  const dividerY = rect.y + 146;
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(left, dividerY);
  ctx.lineTo(rect.x + rect.w - 24, dividerY);
  ctx.stroke();

  ctx.textBaseline = "top";
  ctx.font = `500 15.5px ${FONT_STACK}`;
  ctx.fillStyle = "#64748b";
  ctx.fillText(attribution, left, dividerY + 14);
}

interface ScaleInfo {
  metersPerPixel: number;
  barMeters: number;
  barPixels: number;
  label: string;
  rect: Rect;
}

function computeScale(map: LeafletMap, latitude: number): ScaleInfo {
  const zoom = map.getZoom();
  const metersPerPixel =
    (156543.03392 * Math.cos((latitude * Math.PI) / 180)) / Math.pow(2, zoom);
  const desiredPixels = 230;
  const rawMeters = metersPerPixel * desiredPixels;
  const niceMeters = [
    100, 250, 500, 1000, 2000, 5000, 10000, 20000, 25000, 50000, 100000, 150000, 200000,
    250000, 500000, 1000000, 2000000,
  ];
  let barMeters = niceMeters[0];
  for (const candidate of niceMeters) {
    if (candidate <= rawMeters) barMeters = candidate;
    else break;
  }
  const barPixels = clamp(barMeters / metersPerPixel, 90, 360);
  const label = barMeters >= 1000 ? `${barMeters / 1000} km` : `${barMeters} m`;
  const cardW = Math.ceil(Math.max(barPixels + 64, 210));
  const cardH = 112;
  return {
    metersPerPixel,
    barMeters,
    barPixels,
    label,
    rect: {
      x: WIDTH - FRAME_MARGIN - cardW,
      y: HEIGHT - FRAME_MARGIN - cardH,
      w: cardW,
      h: cardH,
    },
  };
}

function drawScale(ctx: CanvasRenderingContext2D, scale: ScaleInfo) {
  const { rect, barPixels, label } = scale;
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 6;
  fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 16, "rgba(255, 255, 255, 0.96)");
  ctx.restore();
  fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 16, "rgba(255, 255, 255, 0.96)", "#cbd5e1", 2);

  const barX = rect.x + (rect.w - barPixels) / 2;
  const barY = rect.y + 66;

  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.font = `700 18px ${FONT_STACK}`;
  ctx.fillStyle = "#64748b";
  ctx.fillText("SCALE", rect.x + 24, rect.y + 18);

  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 3.5;
  ctx.lineCap = "square";
  ctx.beginPath();
  ctx.moveTo(barX, barY);
  ctx.lineTo(barX + barPixels, barY);
  ctx.moveTo(barX, barY - 9);
  ctx.lineTo(barX, barY + 9);
  ctx.moveTo(barX + barPixels, barY - 9);
  ctx.lineTo(barX + barPixels, barY + 9);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.font = `600 16px ${FONT_STACK}`;
  ctx.fillStyle = "#64748b";
  ctx.fillText("0", barX, barY + 15);
  ctx.fillText(label, barX + barPixels, barY + 15);
  ctx.textAlign = "left";
}

function drawNorthArrow(ctx: CanvasRenderingContext2D): void {
  const w = 80;
  const h = 104;
  const x = WIDTH - FRAME_MARGIN - w;
  const y = FRAME_MARGIN;
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  fillRoundRect(ctx, x, y, w, h, 16, "rgba(255, 255, 255, 0.95)");
  ctx.restore();
  fillRoundRect(ctx, x, y, w, h, 16, "rgba(255, 255, 255, 0.95)", "#cbd5e1", 2);

  const cx = x + w / 2;
  ctx.textBaseline = "top";
  ctx.textAlign = "center";
  ctx.font = `700 22px ${FONT_STACK}`;
  ctx.fillStyle = "#0f172a";
  ctx.fillText("N", cx, y + 12);

  ctx.beginPath();
  ctx.moveTo(cx, y + 42);
  ctx.lineTo(cx + 14, y + 86);
  ctx.lineTo(cx, y + 75);
  ctx.lineTo(cx - 14, y + 86);
  ctx.closePath();
  ctx.fillStyle = "#0f172a";
  ctx.fill();
  ctx.textAlign = "left";
}

function drawMapCanvas(
  ctx: CanvasRenderingContext2D,
  map: LeafletMap,
  container: HTMLElement,
  target: MapTarget,
  flows: HistoricalRiverFlow[],
  basemap: SnapshotMode,
  attribution: string,
  useTiles: boolean,
) {
  if (useTiles && basemap !== "vector-fallback") {
    drawTiles(ctx, container);
  } else {
    drawFallbackBackground(ctx, true);
  }
  applyMapContrast(ctx);
  drawProvinceBoundaries(ctx, map);

  const markerPoint = map.latLngToContainerPoint([target.latitude, target.longitude]);
  const marker: Point = { x: markerPoint.x, y: markerPoint.y };
  const arrowRect: Rect = {
    x: FRAME_MARGIN + 20,
    y: FRAME_MARGIN + 20,
    w: WIDTH - (FRAME_MARGIN + 20) * 2,
    h: HEIGHT - (FRAME_MARGIN + 20) * 2,
  };

  const visibleFlows: VisibleFlow[] = [];
  for (const flow of flows) {
    const points = projectFlow(flow, map);
    if (flowIntersectsViewport(points)) {
      visibleFlows.push({ flow, points });
    }
    drawRiverFlow(ctx, points, arrowRect);
  }

  const legendLayout = layoutLegend(ctx, attribution);
  const scale = computeScale(map, target.latitude);
  const northRect: Rect = { x: WIDTH - FRAME_MARGIN - 80, y: FRAME_MARGIN, w: 80, h: 104 };
  const markerRect: Rect = { x: marker.x - 56, y: marker.y - 96, w: 112, h: 118 };
  const reserved = [legendLayout.rect, scale.rect, northRect, markerRect];

  const callout = layoutCallout(ctx, target, marker, reserved);
  drawRiverLabels(
    ctx,
    visibleFlows,
    {
      x: FRAME_MARGIN + 16,
      y: FRAME_MARGIN + 16,
      w: WIDTH - (FRAME_MARGIN + 16) * 2,
      h: HEIGHT - (FRAME_MARGIN + 16) * 2,
    },
    [...reserved, callout.rect],
  );

  drawLeaderLine(ctx, marker, callout.rect);
  drawPrimaryMarker(ctx, marker);
  drawCallout(ctx, callout);
  drawLegend(ctx, legendLayout, attribution);
  drawScale(ctx, scale);
  drawNorthArrow(ctx);
}

function renderSnapshotCanvas(options: {
  map: LeafletMap;
  container: HTMLElement;
  target: MapTarget;
  flows: HistoricalRiverFlow[];
  basemap: SnapshotMode;
  attribution: string;
  useTiles: boolean;
}): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  drawMapCanvas(
    ctx,
    options.map,
    options.container,
    options.target,
    options.flows,
    options.basemap,
    options.attribution,
    options.useTiles,
  );
  return canvas;
}

/**
 * Capture a real Leaflet map view for the report PDF:
 * satellite imagery (Esri World Imagery) with OpenStreetMap and vector fallbacks,
 * upstream-to-downstream river-flow corridors, a prominent red location marker,
 * callout tags, a legend and a metric scale bar.
 */
export async function captureReportMapSnapshot(report: RiskReport): Promise<ReportMapSnapshot> {
  if (typeof document === "undefined") {
    throw new Error("Map snapshots require a browser environment.");
  }

  const target = resolveReportTarget(report);
  const reportText = [
    report.title,
    report.locationName,
    report.district,
    report.province,
    report.tehsil,
    target.tehsilName,
    target.district,
    report.assessment?.location.tehsilName,
    report.assessment?.location.district,
  ]
    .filter(Boolean)
    .join(" ");
  const flows = getRiverFlowsForQuery({
    province: report.province,
    latitude: target.latitude,
    longitude: target.longitude,
    text: reportText,
    maxFlows: 3,
  });

  const container = document.createElement("div");
  container.setAttribute("aria-hidden", "true");
  Object.assign(container.style, {
    position: "fixed",
    left: "-100000px",
    top: "0",
    width: `${WIDTH}px`,
    height: `${HEIGHT}px`,
    opacity: "0",
    pointerEvents: "none",
    zIndex: "-1",
    overflow: "hidden",
    background: "#132229",
  });
  document.body.appendChild(container);

  const L = await importLeaflet();
  const map = L.map(container, {
    zoomControl: false,
    attributionControl: false,
    fadeAnimation: false,
    zoomAnimation: false,
    markerZoomAnimation: false,
    preferCanvas: true,
    dragging: false,
    scrollWheelZoom: false,
    doubleClickZoom: false,
    boxZoom: false,
    keyboard: false,
    touchZoom: false,
  });

  try {
    map.invalidateSize({ animate: false });
    const bounds = computeTargetBounds(L, target);
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 10, animate: false });

    let basemap: SnapshotMode = "vector-fallback";
    let attribution = FALLBACK_ATTRIBUTION;

    const satellite = await loadTileLayer(
      L,
      map,
      SATELLITE_TILE_URL,
      { maxZoom: 18, maxNativeZoom: 18 },
      16000,
    );
    if (satellite.ok) {
      basemap = "satellite";
      attribution = SATELLITE_ATTRIBUTION;
    } else {
      map.removeLayer(satellite.layer);
      const street = await loadTileLayer(
        L,
        map,
        STREET_TILE_URL,
        { maxZoom: 19, maxNativeZoom: 19 },
        10000,
      );
      if (street.ok) {
        basemap = "street";
        attribution = STREET_ATTRIBUTION;
      } else {
        map.removeLayer(street.layer);
      }
    }

    // Wait for tile/images to settle and Leaflet's vector/layout pass to finish.
    map.invalidateSize({ animate: false });
    await nextFrame();
    await nextFrame();
    const tileImages = getLoadedTileImages(container);
    await Promise.all(
      tileImages.map((img) =>
        typeof img.decode === "function" ? img.decode().catch(() => undefined) : Promise.resolve(),
      ),
    );
    if (document.fonts?.ready) {
      await document.fonts.ready.catch(() => undefined);
    }
    await nextFrame();

    const useTiles = basemap !== "vector-fallback" && tileImages.length > 0;
    let finalBasemap: SnapshotMode = basemap;
    let finalAttribution = attribution;
    let canvas = renderSnapshotCanvas({
      map,
      container,
      target,
      flows,
      basemap,
      attribution,
      useTiles,
    });

    let dataUrl: string;
    try {
      dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    } catch {
      // Cross-origin tile canvas taint fallback: redraw clean vector map.
      finalBasemap = "vector-fallback";
      finalAttribution = FALLBACK_ATTRIBUTION;
      canvas = renderSnapshotCanvas({
        map,
        container,
        target,
        flows,
        basemap: finalBasemap,
        attribution: finalAttribution,
        useTiles: false,
      });
      dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    }

    const visibleFlows: VisibleFlow[] = flows
      .map((flow) => ({ flow, points: projectFlow(flow, map) }))
      .filter((entry) => flowIntersectsViewport(entry.points));
    const riverNames = Array.from(
      new Set(visibleFlows.map((entry) => shortRiverName(entry.flow.name)).filter(Boolean)),
    );

    return {
      dataUrl,
      width: WIDTH,
      height: HEIGHT,
      basemap: finalBasemap,
      attribution: finalAttribution,
      riverNames,
      locationName: target.name,
    };
  } finally {
    map.remove();
    container.remove();
  }
}
