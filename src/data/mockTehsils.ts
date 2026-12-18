import type { TehsilLocation } from "@/lib/types";

export interface MockTehsil {
  tehsilCode: string;
  tehsilName: string;
  district: string;
  province: TehsilLocation["province"];
  latitude: number;
  longitude: number;
  /** Demo-only starting score for the deterministic mock adapter. */
  baseScore: number;
}

/**
 * Small hand-made lookup used ONLY by the mock adapter so demo mode returns
 * a plausible tehsil name in the real response shape. Not a real tehsil table.
 */
export const MOCK_TEHSILS: MockTehsil[] = [
  { tehsilCode: "MOCK-PB-LHR", tehsilName: "Lahore", district: "Lahore", province: "Punjab", latitude: 31.5204, longitude: 74.3587, baseScore: 0.38 },
  { tehsilCode: "MOCK-PB-MUL", tehsilName: "Multan", district: "Multan", province: "Punjab", latitude: 30.1575, longitude: 71.5249, baseScore: 0.72 },
  { tehsilCode: "MOCK-PB-DGK", tehsilName: "Dera Ghazi Khan", district: "Dera Ghazi Khan", province: "Punjab", latitude: 30.0561, longitude: 70.6348, baseScore: 0.81 },
  { tehsilCode: "MOCK-PB-FSD", tehsilName: "Faisalabad", district: "Faisalabad", province: "Punjab", latitude: 31.4187, longitude: 73.0791, baseScore: 0.34 },
  { tehsilCode: "MOCK-PB-ATT", tehsilName: "Attock", district: "Attock", province: "Punjab", latitude: 33.7463, longitude: 72.4, baseScore: 0.46 },
  { tehsilCode: "MOCK-SD-KHI", tehsilName: "Karachi", district: "Karachi Central", province: "Sindh", latitude: 24.8607, longitude: 67.0011, baseScore: 0.62 },
  { tehsilCode: "MOCK-SD-HYD", tehsilName: "Hyderabad", district: "Hyderabad", province: "Sindh", latitude: 25.396, longitude: 68.3578, baseScore: 0.68 },
  { tehsilCode: "MOCK-SD-SUK", tehsilName: "Sukkur", district: "Sukkur", province: "Sindh", latitude: 27.7052, longitude: 68.8574, baseScore: 0.78 },
  { tehsilCode: "MOCK-SD-LRK", tehsilName: "Larkana", district: "Larkana", province: "Sindh", latitude: 27.5589, longitude: 68.212, baseScore: 0.71 },
  { tehsilCode: "MOCK-KP-PEW", tehsilName: "Peshawar", district: "Peshawar", province: "Khyber Pakhtunkhwa", latitude: 34.0151, longitude: 71.5249, baseScore: 0.58 },
  { tehsilCode: "MOCK-KP-NSR", tehsilName: "Nowshera", district: "Nowshera", province: "Khyber Pakhtunkhwa", latitude: 34.0159, longitude: 71.9747, baseScore: 0.74 },
  { tehsilCode: "MOCK-KP-ABT", tehsilName: "Abbottabad", district: "Abbottabad", province: "Khyber Pakhtunkhwa", latitude: 34.1526, longitude: 73.1505, baseScore: 0.28 },
  { tehsilCode: "MOCK-BA-QTA", tehsilName: "Quetta", district: "Quetta", province: "Balochistan", latitude: 30.1798, longitude: 66.975, baseScore: 0.22 },
  { tehsilCode: "MOCK-BA-GWD", tehsilName: "Gwadar", district: "Gwadar", province: "Balochistan", latitude: 25.1264, longitude: 62.3217, baseScore: 0.47 },
];
