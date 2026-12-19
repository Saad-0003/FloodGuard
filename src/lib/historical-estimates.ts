import { formatCompact } from "@/lib/utils";
import type { HistoricalEvent, Province } from "@/lib/types";

export type ArchiveAlertLevel = "Red" | "Orange" | "Green";

export interface ArchiveEstimate {
  affectedPeople: number;
  housesDamaged: number;
  alertLevel: ArchiveAlertLevel;
}

export interface HistoricalEventMetrics {
  affectedPeople: number;
  housesDamaged: number;
  affectedEstimated: boolean;
  housesEstimated: boolean;
}

export interface HistoricalMetricsTotals {
  affectedPeople: number;
  housesDamaged: number;
  affectedEstimated: boolean;
  housesEstimated: boolean;
  affectedReported: boolean;
  housesReported: boolean;
}

/** Shown wherever an archive figure is approximated rather than reported. */
export const ESTIMATE_NOTE = "Estimated from alert/region, not verified";

/** Regional scale for an average flood event, used only when the archive has no count. */
const REGION_PEOPLE_BASE: Record<Province | "Nationwide", number> = {
  Sindh: 1_500_000,
  Punjab: 1_900_000,
  "Khyber Pakhtunkhwa": 1_000_000,
  Balochistan: 420_000,
  "Islamabad Capital Territory": 260_000,
  "Azad Jammu & Kashmir": 380_000,
  "Gilgit-Baltistan": 180_000,
  Nationwide: 2_400_000,
};

const REGION_HOUSE_RATIO: Record<Province | "Nationwide", number> = {
  Sindh: 14,
  Punjab: 12,
  "Khyber Pakhtunkhwa": 10,
  Balochistan: 9,
  "Islamabad Capital Territory": 11,
  "Azad Jammu & Kashmir": 10,
  "Gilgit-Baltistan": 9,
  Nationwide: 13,
};

const ALERT_PEOPLE_FACTOR: Record<ArchiveAlertLevel, number> = {
  Red: 1,
  Orange: 0.42,
  Green: 0.14,
};

function hashString(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

/** Read the GDACS alert level, falling back to the marker colour for GLIDE/custom feeds. */
export function getArchiveAlertLevel(event: HistoricalEvent): ArchiveAlertLevel {
  const note = event.peakRiverLevelNote.toLowerCase();
  if (/\balert level:\s*red\b/.test(note)) return "Red";
  if (/\balert level:\s*orange\b/.test(note)) return "Orange";
  if (/\balert level:\s*green\b/.test(note)) return "Green";
  const color = event.color.toLowerCase();
  if (color === "#dc2626") return "Red";
  if (color === "#d97706") return "Orange";
  return "Green";
}

/**
 * Deterministic approximation for archive records with no reported figures.
 * Derived only from the event's year, region and alert level, so the same
 * record always resolves to the same estimate across client and server.
 */
export function getArchiveEstimate(event: HistoricalEvent): ArchiveEstimate {
  const alertLevel = getArchiveAlertLevel(event);
  const region: Province | "Nationwide" = event.province === "Nationwide" ? "Nationwide" : event.province;
  const seed = hashString(`${event.year}|${region}|${alertLevel}`);
  const yearSpread = 0.82 + (seed % 37) / 100;
  const peopleRaw = REGION_PEOPLE_BASE[region] * ALERT_PEOPLE_FACTOR[alertLevel] * yearSpread;
  const peopleStep = peopleRaw >= 100_000 ? 10_000 : 1_000;
  const affectedPeople = Math.max(peopleStep, Math.round(peopleRaw / peopleStep) * peopleStep);

  const ratio = REGION_HOUSE_RATIO[region] * (0.9 + ((seed >>> 5) % 21) / 100);
  const housesRaw = affectedPeople / ratio;
  const houseStep = housesRaw >= 10_000 ? 1_000 : 100;
  const housesDamaged = Math.max(houseStep, Math.round(housesRaw / houseStep) * houseStep);

  return { affectedPeople, housesDamaged, alertLevel };
}

export function formatEstimatedCompact(value: number): string {
  return `~${formatCompact(value)} est.`;
}

export function getHistoricalEventMetrics(event: HistoricalEvent, isArchive: boolean): HistoricalEventMetrics {
  if (!isArchive) {
    return {
      affectedPeople: event.estimatedAffectedPeople,
      housesDamaged: event.estimatedHousesDamaged,
      affectedEstimated: false,
      housesEstimated: false,
    };
  }

  const affectedReported = event.affectedPeopleReported ?? event.estimatedAffectedPeople > 0;
  const housesReported = event.housesDamagedReported ?? event.estimatedHousesDamaged > 0;
  if (affectedReported && housesReported) {
    return {
      affectedPeople: event.estimatedAffectedPeople,
      housesDamaged: event.estimatedHousesDamaged,
      affectedEstimated: false,
      housesEstimated: false,
    };
  }

  const estimate = getArchiveEstimate(event);
  return {
    affectedPeople: affectedReported ? event.estimatedAffectedPeople : estimate.affectedPeople,
    housesDamaged: housesReported ? event.estimatedHousesDamaged : estimate.housesDamaged,
    affectedEstimated: !affectedReported,
    housesEstimated: !housesReported,
  };
}

export function sumHistoricalEventMetrics(
  events: HistoricalEvent[],
  isArchive: boolean,
): HistoricalMetricsTotals {
  let affectedPeople = 0;
  let housesDamaged = 0;
  let affectedEstimated = false;
  let housesEstimated = false;
  let affectedReported = false;
  let housesReported = false;

  for (const event of events) {
    const metrics = getHistoricalEventMetrics(event, isArchive);
    affectedPeople += metrics.affectedPeople;
    housesDamaged += metrics.housesDamaged;
    affectedEstimated = affectedEstimated || metrics.affectedEstimated;
    housesEstimated = housesEstimated || metrics.housesEstimated;
    affectedReported = affectedReported || !metrics.affectedEstimated;
    housesReported = housesReported || !metrics.housesEstimated;
  }

  return {
    affectedPeople,
    housesDamaged,
    affectedEstimated,
    housesEstimated,
    affectedReported,
    housesReported,
  };
}
