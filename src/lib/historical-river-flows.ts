import type { HistoricalEvent, Province } from "@/lib/types";

/** [latitude, longitude] pairs in upstream-to-downstream order. */
export type FlowCoordinate = [number, number];

export interface HistoricalRiverFlow {
  id: string;
  name: string;
  path: FlowCoordinate[];
  provinces: Array<Province | "Nationwide">;
  /** Place/river names used to match an event's districts or location text. */
  keywords: string[];
}

export interface RiverFlowArrow {
  id: string;
  latitude: number;
  longitude: number;
  /** Degrees clockwise from north, pointing downstream. */
  bearing: number;
}

/**
 * Simplified river corridors through Pakistan, used only as schematic
 * upstream-to-downstream cues on the historical comparison map (not survey data).
 */
export const RIVER_FLOWS: HistoricalRiverFlow[] = [
  {
    id: "indus-gb",
    name: "Indus River — Gilgit-Baltistan corridor",
    provinces: ["Gilgit-Baltistan"],
    keywords: ["indus", "skardu", "bunji", "diamer", "astore", "shigar", "baltistan"],
    path: [
      [35.3, 75.63],
      [35.42, 74.63],
      [35.2, 73.9],
      [34.95, 72.95],
      [34.09, 72.7],
    ],
  },
  {
    id: "gilgit",
    name: "Gilgit River — Hunza–Gilgit corridor",
    provinces: ["Gilgit-Baltistan"],
    keywords: ["gilgit", "hunza", "ghizer", "bunji", "nagar"],
    path: [
      [36.25, 74.3],
      [35.92, 74.3],
      [35.65, 74.48],
      [35.42, 74.63],
    ],
  },
  {
    id: "indus-kp",
    name: "Indus River — Tarbela to Kalabagh",
    provinces: ["Khyber Pakhtunkhwa", "Islamabad Capital Territory"],
    keywords: ["indus", "tarbela", "haripur", "attock", "swabi", "kalabagh", "ghazi"],
    path: [
      [34.09, 72.7],
      [33.77, 72.25],
      [33.3, 71.85],
      [32.95, 71.55],
    ],
  },
  {
    id: "kabul",
    name: "Kabul River — Peshawar valley corridor",
    provinces: ["Khyber Pakhtunkhwa"],
    keywords: ["kabul", "peshawar", "nowshera", "charsadda", "mardan", "warsak", "swabi"],
    path: [
      [34.15, 71.45],
      [34.02, 71.55],
      [34.0, 71.98],
      [33.77, 72.25],
    ],
  },
  {
    id: "swat",
    name: "Swat River — Malakand corridor",
    provinces: ["Khyber Pakhtunkhwa"],
    keywords: ["swat", "malakand", "kalam", "chakdara", "mardan", "charsadda", "mingora"],
    path: [
      [35.48, 72.58],
      [35.05, 72.25],
      [34.65, 72.03],
      [34.4, 71.8],
      [34.2, 71.72],
    ],
  },
  {
    id: "kurram",
    name: "Kurram River — hill-torrent corridor",
    provinces: ["Khyber Pakhtunkhwa"],
    keywords: ["kurram", "parachinar", "hangu", "thal", "kohat", "orakzai"],
    path: [
      [33.95, 70.1],
      [33.7, 70.25],
      [33.4, 70.6],
      [33.17, 71.05],
    ],
  },
  {
    id: "indus-punjab",
    name: "Indus River — Punjab corridor",
    provinces: ["Punjab"],
    keywords: [
      "indus",
      "dera ghazi khan",
      "dg khan",
      "taunsa",
      "chashma",
      "kalabagh",
      "mianwali",
      "rajanpur",
      "layyah",
      "leiah",
      "jampur",
      "bhakkar",
    ],
    path: [
      [32.95, 71.55],
      [32.42, 71.38],
      [31.5, 71.0],
      [30.7, 70.65],
      [29.6, 70.4],
      [28.95, 70.35],
    ],
  },
  {
    id: "jhelum",
    name: "Jhelum River — Kashmir to Trimmu",
    provinces: ["Punjab", "Azad Jammu & Kashmir"],
    keywords: ["jhelum", "mangla", "mirpur", "muzaffarabad", "bhimber", "khushab", "jhang", "trimmu"],
    path: [
      [34.37, 73.47],
      [34.05, 73.6],
      [33.55, 73.7],
      [33.15, 73.64],
      [32.93, 73.73],
      [32.3, 72.2],
      [31.75, 72.4],
      [31.25, 72.15],
    ],
  },
  {
    id: "chenab",
    name: "Chenab River — Marala to Panjnad",
    provinces: ["Punjab"],
    keywords: [
      "chenab",
      "marala",
      "gujrat",
      "wazirabad",
      "sialkot",
      "chiniot",
      "jhang",
      "trimmu",
      "multan",
      "muzaffargarh",
    ],
    path: [
      [32.67, 74.6],
      [32.57, 74.08],
      [32.44, 74.12],
      [31.72, 72.98],
      [31.25, 72.15],
      [30.3, 71.3],
      [29.1, 70.95],
    ],
  },
  {
    id: "ravi",
    name: "Ravi River — Lahore to Chenab",
    provinces: ["Punjab"],
    keywords: ["ravi", "lahore", "balloki", "sidhnai", "kasur", "chiniot", "okara"],
    path: [
      [31.55, 74.35],
      [31.2, 73.85],
      [30.65, 72.8],
      [30.35, 71.55],
    ],
  },
  {
    id: "sutlej",
    name: "Sutlej River — Bahawalpur to Panjnad",
    provinces: ["Punjab"],
    keywords: [
      "sutlej",
      "bahawalpur",
      "bahawalnagar",
      "sulemanki",
      "ganda singh",
      "pakpattan",
      "vehari",
      "burewala",
    ],
    path: [
      [31.1, 74.6],
      [30.3, 73.85],
      [29.5, 72.2],
      [29.1, 70.95],
    ],
  },
  {
    id: "soan",
    name: "Soan River — Potohar corridor",
    provinces: ["Islamabad Capital Territory", "Punjab"],
    keywords: ["soan", "rawalpindi", "islamabad", "potohar", "chakwal", "attock", "talagang"],
    path: [
      [33.72, 73.35],
      [33.6, 73.05],
      [33.35, 72.55],
      [33.05, 71.9],
    ],
  },
  {
    id: "indus-sindh",
    name: "Indus River — lower & delta corridor",
    provinces: ["Sindh"],
    keywords: [
      "indus",
      "sukkur",
      "larkana",
      "hyderabad",
      "thatta",
      "sehwan",
      "guddu",
      "jacobabad",
      "shikarpur",
      "khairpur",
      "dadu",
      "kotri",
      "keti bandar",
      "kashmore",
      "ghotki",
      "badin",
      "sanghar",
      "benazirabad",
      "matiari",
      "jamshoro",
      "tando",
      "thar",
    ],
    path: [
      [28.43, 69.7],
      [27.7, 68.86],
      [27.0, 68.3],
      [26.42, 67.86],
      [25.38, 68.36],
      [24.75, 67.92],
      [24.4, 67.7],
      [24.14, 67.45],
    ],
  },
  {
    id: "malir",
    name: "Malir River — Karachi coastal corridor",
    provinces: ["Sindh"],
    keywords: ["malir", "karachi", "keamari", "korangi"],
    path: [
      [25.25, 67.3],
      [25.05, 67.25],
      [24.85, 67.2],
    ],
  },
  {
    id: "neelum",
    name: "Neelum River — Kashmir corridor",
    provinces: ["Azad Jammu & Kashmir"],
    keywords: ["neelum", "muzaffarabad", "athmuqam", "kupwara"],
    path: [
      [34.65, 74.3],
      [34.5, 73.9],
      [34.37, 73.47],
    ],
  },
  {
    id: "bolan",
    name: "Bolan River — Quetta to Kachhi corridor",
    provinces: ["Balochistan"],
    keywords: ["bolan", "quetta", "sibi", "kachhi", "jhal magsi", "dhadar", "mastung", "bibi nani"],
    path: [
      [30.15, 67.0],
      [29.9, 67.0],
      [29.5, 67.15],
      [29.1, 67.4],
      [28.75, 67.55],
    ],
  },
  {
    id: "nari",
    name: "Nari River — Balochistan hill-torrent corridor",
    provinces: ["Balochistan"],
    keywords: ["nari", "loralai", "kohlu", "sibi", "dhadar", "nasirabad", "jaffarabad", "dera bugti", "barkhan"],
    path: [
      [30.3, 67.8],
      [29.7, 68.0],
      [29.1, 68.3],
      [28.6, 68.5],
    ],
  },
  {
    id: "hingol",
    name: "Hingol River — Makran coast corridor",
    provinces: ["Balochistan"],
    keywords: ["hingol", "makran", "awaran", "ormara", "gwadar", "pasni", "lasbela"],
    path: [
      [25.95, 65.4],
      [25.65, 65.05],
      [25.4, 64.7],
      [25.25, 64.5],
    ],
  },
  {
    id: "porali",
    name: "Porali River — Lasbela coast corridor",
    provinces: ["Balochistan"],
    keywords: ["porali", "lasbela", "bela", "sonmiani", "utthal", "hub"],
    path: [
      [26.15, 66.3],
      [25.8, 66.4],
      [25.4, 66.55],
      [25.25, 66.65],
    ],
  },
  {
    id: "hub",
    name: "Hub River — Sindh–Balochistan border corridor",
    provinces: ["Balochistan", "Sindh"],
    keywords: ["hub", "lasbela", "karachi", "balochistan"],
    path: [
      [26.1, 67.0],
      [25.65, 66.85],
      [25.3, 66.7],
      [25.0, 66.62],
    ],
  },
  {
    id: "indus-main",
    name: "Indus River — upstream to delta",
    provinces: ["Nationwide"],
    keywords: ["indus", "nationwide", "pakistan", "monsoon", "basin"],
    path: [
      [35.3, 75.63],
      [35.42, 74.63],
      [35.2, 73.9],
      [34.95, 72.95],
      [34.09, 72.7],
      [33.77, 72.25],
      [32.95, 71.55],
      [32.42, 71.38],
      [30.7, 70.65],
      [28.95, 70.35],
      [28.43, 69.7],
      [27.7, 68.86],
      [26.42, 67.86],
      [25.38, 68.36],
      [24.75, 67.92],
      [24.14, 67.45],
    ],
  },
];

const NATIONAL_TRIBUTARIES = new Set(["jhelum", "chenab", "kabul", "ravi"]);
const MAX_FLOWS = 3;

/** Squared degree distance with longitude scaled by latitude (enough for ranking). */
function approxDistanceSq(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const midLat = ((lat1 + lat2) / 2) * (Math.PI / 180);
  const dLat = lat1 - lat2;
  const dLng = (lng1 - lng2) * Math.cos(midLat);
  return dLat * dLat + dLng * dLng;
}

function nearestVertexDistanceSq(lat: number, lng: number, path: FlowCoordinate[]): number {
  let best = Number.POSITIVE_INFINITY;
  for (const [pathLat, pathLng] of path) {
    const distance = approxDistanceSq(lat, lng, pathLat, pathLng);
    if (distance < best) best = distance;
  }
  return best;
}

const PROVINCE_CENTERS: Record<Province | "Nationwide", FlowCoordinate> = {
  Sindh: [26.0, 68.6],
  Punjab: [31.1, 72.6],
  "Khyber Pakhtunkhwa": [34.2, 71.9],
  Balochistan: [28.3, 65.8],
  "Islamabad Capital Territory": [33.68, 73.05],
  "Azad Jammu & Kashmir": [34.0, 74.0],
  "Gilgit-Baltistan": [35.8, 74.4],
  Nationwide: [30.375321, 69.345116],
};

export interface RiverFlowQuery {
  province?: Province | "Nationwide" | "All provinces";
  latitude: number;
  longitude: number;
  text?: string;
  maxFlows?: number;
}

/**
 * Pick upstream-to-downstream river corridors for an arbitrary report target.
 * Nearby corridors and corridors whose keywords match the report text rank highest.
 */
export function getRiverFlowsForQuery({
  province,
  latitude,
  longitude,
  text = "",
  maxFlows = 3,
}: RiverFlowQuery): HistoricalRiverFlow[] {
  const region: Province | "Nationwide" =
    !province || province === "All provinces" ? "Nationwide" : province;
  const regionCandidates = RIVER_FLOWS.filter((flow) => flow.provinces.includes(region));
  const candidates =
    region === "Nationwide"
      ? RIVER_FLOWS.filter(
          (flow) => flow.provinces.includes("Nationwide") || NATIONAL_TRIBUTARIES.has(flow.id),
        )
      : regionCandidates.length
        ? regionCandidates
        : RIVER_FLOWS;

  const needle = text.toLowerCase();
  const scored = candidates.map((flow) => {
    const keywordHits = flow.keywords.reduce(
      (count, keyword) => (needle.includes(keyword) ? count + 1 : count),
      0,
    );
    const distance = Math.sqrt(nearestVertexDistanceSq(latitude, longitude, flow.path));
    return { flow, keywordHits, distance, score: keywordHits * 1000 - distance };
  });
  if (!scored.length) return [];

  const nearby = scored.filter((entry) => entry.keywordHits > 0 || entry.distance <= 1.7);
  const pool = nearby.length ? nearby : scored;
  pool.sort((a, b) => b.score - a.score || a.flow.id.localeCompare(b.flow.id));
  return pool.slice(0, maxFlows).map((entry) => entry.flow);
}

/**
 * Pick the river-flow corridors that best fit the selected event's region,
 * location text and reported coordinates. Returns at most three corridors.
 */
export function getEventRiverFlows(event: HistoricalEvent): HistoricalRiverFlow[] {
  const region = event.province;
  const candidates =
    region === "Nationwide"
      ? RIVER_FLOWS.filter(
          (flow) => flow.provinces.includes("Nationwide") || NATIONAL_TRIBUTARIES.has(flow.id),
        )
      : RIVER_FLOWS.filter((flow) => flow.provinces.includes(region));

  if (!candidates.length) return [];

  const hasPoint =
    typeof event.latitude === "number" &&
    typeof event.longitude === "number" &&
    Number.isFinite(event.latitude) &&
    Number.isFinite(event.longitude);
  const [centerLat, centerLng] = hasPoint
    ? ([event.latitude!, event.longitude!] as FlowCoordinate)
    : PROVINCE_CENTERS[region];

  const text = [
    event.name,
    event.locationLabel ?? "",
    event.province,
    event.description,
    ...event.affectedDistricts,
  ]
    .join(" ")
    .toLowerCase();

  const scored = candidates.map((flow) => {
    const keywordHits = flow.keywords.reduce((count, keyword) => (text.includes(keyword) ? count + 1 : count), 0);
    const distance = nearestVertexDistanceSq(centerLat, centerLng, flow.path);
    return { flow, score: keywordHits * 1000 - Math.sqrt(distance) };
  });

  scored.sort((a, b) => b.score - a.score || a.flow.id.localeCompare(b.flow.id));
  return scored.slice(0, MAX_FLOWS).map((entry) => entry.flow);
}

function bearingBetween(from: FlowCoordinate, to: FlowCoordinate): number {
  const midLat = ((from[0] + to[0]) / 2) * (Math.PI / 180);
  const dLat = to[0] - from[0];
  const dLng = (to[1] - from[1]) * Math.cos(midLat);
  return (Math.atan2(dLng, dLat) * 180) / Math.PI;
}

/** Arrow cues placed along a corridor (fractions of total path length). */
export function getFlowArrows(flow: HistoricalRiverFlow, fractions: number[] = [0.22, 0.5, 0.78]): RiverFlowArrow[] {
  const path = flow.path;
  if (path.length < 2) return [];

  const lengths: number[] = [];
  let total = 0;
  for (let index = 1; index < path.length; index += 1) {
    const length = Math.sqrt(approxDistanceSq(path[index - 1][0], path[index - 1][1], path[index][0], path[index][1]));
    lengths.push(length);
    total += length;
  }
  if (total <= 0) return [];

  const arrows: RiverFlowArrow[] = [];
  fractions.forEach((fraction, arrowIndex) => {
    const target = Math.min(Math.max(fraction, 0), 1) * total;
    let travelled = 0;
    for (let index = 0; index < lengths.length; index += 1) {
      const segment = lengths[index];
      if (travelled + segment >= target || index === lengths.length - 1) {
        const from = path[index];
        const to = path[index + 1];
        const t = segment > 0 ? Math.min(Math.max((target - travelled) / segment, 0), 1) : 0;
        arrows.push({
          id: `${flow.id}-arrow-${arrowIndex}`,
          latitude: from[0] + (to[0] - from[0]) * t,
          longitude: from[1] + (to[1] - from[1]) * t,
          bearing: bearingBetween(from, to),
        });
        break;
      }
      travelled += segment;
    }
  });
  return arrows;
}
