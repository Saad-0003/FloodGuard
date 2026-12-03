import type { AppNotification, FloodObservation, ProvinceSummary } from "@/lib/types";

/** All figures below are illustrative demo statistics. */
export const DEMO_KPIS = {
  monitoredLocations: 12,
  highRiskAreas: 4,
  exposedBuildings: 187400,
  exposedPopulation: 4120000,
};

/** Colours mirror RISK_COLORS in src/lib/utils.ts — one ramp for map, charts and badges. */
export const DEMO_SUSCEPTIBILITY_DISTRIBUTION = [
  { band: "Very Low", count: 18, color: "#4EAE8C" },
  { band: "Low", count: 31, color: "#9ACB5E" },
  { band: "Moderate", count: 44, color: "#E5B94E" },
  { band: "High", count: 26, color: "#E8834A" },
  { band: "Very High", count: 11, color: "#DE5B5B" },
];

export const DEMO_PROVINCE_SUMMARY: ProvinceSummary[] = [
  { province: "Sindh", veryLow: 2, low: 3, moderate: 4, high: 6, veryHigh: 3, total: 18 },
  { province: "Punjab", veryLow: 3, low: 5, moderate: 7, high: 5, veryHigh: 2, total: 22 },
  { province: "Khyber Pakhtunkhwa", veryLow: 2, low: 4, moderate: 4, high: 3, veryHigh: 1, total: 14 },
  { province: "Balochistan", veryLow: 6, low: 4, moderate: 2, high: 1, veryHigh: 0, total: 13 },
  { province: "ICT", veryLow: 1, low: 2, moderate: 1, high: 0, veryHigh: 0, total: 4 },
];

export const DEMO_MONTHLY_TREND = [
  { month: "Jan", demoScore: 22, demoEvents: 1 },
  { month: "Feb", demoScore: 28, demoEvents: 2 },
  { month: "Mar", demoScore: 34, demoEvents: 3 },
  { month: "Apr", demoScore: 41, demoEvents: 4 },
  { month: "May", demoScore: 49, demoEvents: 6 },
  { month: "Jun", demoScore: 58, demoEvents: 8 },
  { month: "Jul", demoScore: 71, demoEvents: 11 },
  { month: "Aug", demoScore: 76, demoEvents: 12 },
  { month: "Sep", demoScore: 64, demoEvents: 9 },
  { month: "Oct", demoScore: 47, demoEvents: 5 },
  { month: "Nov", demoScore: 33, demoEvents: 3 },
  { month: "Dec", demoScore: 26, demoEvents: 2 },
];

export const DEMO_TIMELINE = [
  { year: 2010, title: "Indus basin event", subtitle: "Sample record", tone: "violet" },
  { year: 2011, title: "Southern Sindh event", subtitle: "Sample record", tone: "blue" },
  { year: 2014, title: "Punjab / KP event", subtitle: "Sample record", tone: "cyan" },
  { year: 2022, title: "Multi-province event", subtitle: "Sample record", tone: "red" },
];

export const DEMO_OBSERVATIONS: FloodObservation[] = [
  { id: "obs-1", locationName: "Sukkur", province: "Sindh", date: "2026-12-02T08:14:00Z", demoRisk: "Very High", score: 86, status: "Completed" },
  { id: "obs-2", locationName: "Nowshera", province: "Khyber Pakhtunkhwa", date: "2026-12-01T16:42:00Z", demoRisk: "High", score: 77, status: "Completed" },
  { id: "obs-3", locationName: "Dera Ghazi Khan", province: "Punjab", date: "2026-11-30T11:05:00Z", demoRisk: "Very High", score: 83, status: "Completed" },
  { id: "obs-4", locationName: "Larkana", province: "Sindh", date: "2026-11-29T13:31:00Z", demoRisk: "High", score: 79, status: "Completed" },
  { id: "obs-5", locationName: "Quetta", province: "Balochistan", date: "2026-11-28T14:50:00Z", demoRisk: "Low", score: 21, status: "Completed" },
];

export const DEMO_NOTIFICATIONS: AppNotification[] = [
  {
    id: "n1",
    title: "Demo analysis complete",
    description: "Sukkur corridor sample result is ready to review.",
    time: "2026-12-02T08:15:00Z",
    type: "success",
    read: false,
  },
  {
    id: "n2",
    title: "Demo data notice",
    description: "All scores in this workspace are illustrative, not live measurements.",
    time: "2026-12-02T07:30:00Z",
    type: "warning",
    read: false,
  },
  {
    id: "n3",
    title: "Report template updated",
    description: "The demo comprehensive template now includes preparedness notes.",
    time: "2026-12-01T12:00:00Z",
    type: "info",
    read: true,
  },
];

export const PREPAREDNESS_RECOMMENDATIONS = [
  "Identify safe shelter routes for low-lying neighbourhoods in the selected demo zone.",
  "Review drainage and culvert capacity during heavy rainfall periods.",
  "Keep an updated contact list for local disaster management offices.",
  "Prepare an evacuation checklist for schools and hospitals in the area.",
  "Verify all demo figures against official sources before operational decisions.",
];
