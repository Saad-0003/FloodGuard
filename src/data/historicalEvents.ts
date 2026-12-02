import type { HistoricalEvent } from "@/lib/types";

/**
 * DEMO HISTORICAL EVENTS.
 * Years and general narratives reference widely reported Pakistan flood events,
 * but all figures, captions and map shapes here are sample/illustrative content
 * for interface demonstration — not authoritative disaster records.
 */
export const HISTORICAL_EVENTS: HistoricalEvent[] = [
  {
    id: "event-2010",
    year: 2010,
    name: "Indus basin floods — 2010",
    province: "Nationwide",
    affectedDistricts: ["Sukkur", "Larkana", "Hyderabad", "Dera Ghazi Khan", "Nowshera"],
    estimatedAffectedPeople: 18000000,
    estimatedHousesDamaged: 1900000,
    peakRiverLevelNote: "Sample note: prolonged Indus basin swelling along the main stem.",
    description:
      "Sample narrative: a long-duration monsoon event affecting the Indus corridor. Figures shown here are illustrative placeholders for the interface and must be replaced with verified sources before any operational use.",
    sourceNote: "Sample/demo content — verify against official post-disaster assessments.",
    color: "#7c3aed",
    beforeImageLabel: "Sample: pre-event corridor view",
    afterImageLabel: "Sample: illustrative extent overlay",
  },
  {
    id: "event-2011",
    year: 2011,
    name: "Southern Sindh floods — 2011",
    province: "Sindh",
    affectedDistricts: ["Karachi", "Hyderabad", "Larkana", "Thatta (sample)"],
    estimatedAffectedPeople: 4300000,
    estimatedHousesDamaged: 260000,
    peakRiverLevelNote: "Sample note: intense short-duration rainfall in lower Sindh.",
    description:
      "Sample narrative: heavy monsoon rainfall in southern Sindh with urban and rural exposure. Numbers are demo values, not verified measurements.",
    sourceNote: "Sample/demo content — verify against official post-disaster assessments.",
    color: "#2563eb",
    beforeImageLabel: "Sample: pre-event urban view",
    afterImageLabel: "Sample: illustrative extent overlay",
  },
  {
    id: "event-2014",
    year: 2014,
    name: "Punjab & KP monsoon floods — 2014",
    province: "Punjab",
    affectedDistricts: ["Multan", "Dera Ghazi Khan", "Peshawar", "Nowshera"],
    estimatedAffectedPeople: 2100000,
    estimatedHousesDamaged: 170000,
    peakRiverLevelNote: "Sample note: flash flooding in hill-adjacent districts.",
    description:
      "Sample narrative: monsoon flooding affecting Punjab and Khyber Pakhtunkhwa. All values are illustrative demo entries.",
    sourceNote: "Sample/demo content — verify against official post-disaster assessments.",
    color: "#0891b2",
    beforeImageLabel: "Sample: pre-event river view",
    afterImageLabel: "Sample: illustrative extent overlay",
  },
  {
    id: "event-2022",
    year: 2022,
    name: "Pakistan monsoon floods — 2022",
    province: "Nationwide",
    affectedDistricts: ["Sukkur", "Larkana", "Hyderabad", "Multan", "Dera Ghazi Khan", "Nowshera"],
    estimatedAffectedPeople: 33000000,
    estimatedHousesDamaged: 2200000,
    peakRiverLevelNote: "Sample note: extreme monsoon rainfall across multiple river basins.",
    description:
      "Sample narrative: a multi-province monsoon event used here to demonstrate timeline, filtering and map comparison components. Figures are demo placeholders.",
    sourceNote: "Sample/demo content — verify against official post-disaster assessments.",
    color: "#dc2626",
    beforeImageLabel: "Sample: pre-event corridor view",
    afterImageLabel: "Sample: illustrative extent overlay",
  },
];

export const EVENT_YEARS = [2010, 2011, 2014, 2022];
