import { DEMO_LOCATIONS } from "@/data/locations";
import { MOCK_TEHSILS, type MockTehsil } from "@/data/mockTehsils";
import type { Location, Province } from "@/lib/types";

/** Roughly 13 km in degrees — enough for an intentional map click or near-city pick. */
const DEFAULT_MATCH_RADIUS_DEG = 0.12;

function distanceSquared(lat1: number, lng1: number, lat2: number, lng2: number): number {
  return (lat1 - lat2) ** 2 + (lng1 - lng2) ** 2;
}

function withinRange(lat: number, lng: number, candidateLat: number, candidateLng: number, maxDistanceDeg: number): boolean {
  return distanceSquared(lat, lng, candidateLat, candidateLng) <= maxDistanceDeg ** 2;
}

export function findNearestDemoLocation(
  latitude: number,
  longitude: number,
  maxDistanceDeg = DEFAULT_MATCH_RADIUS_DEG,
): Location | null {
  let best: Location | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const location of DEMO_LOCATIONS) {
    if (!withinRange(latitude, longitude, location.latitude, location.longitude, maxDistanceDeg)) continue;
    const distance = distanceSquared(latitude, longitude, location.latitude, location.longitude);
    if (distance < bestDistance) {
      best = location;
      bestDistance = distance;
    }
  }
  return best;
}

export function findNearestMockTehsil(
  latitude: number,
  longitude: number,
  maxDistanceDeg = DEFAULT_MATCH_RADIUS_DEG,
): MockTehsil | null {
  let best: MockTehsil | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const tehsil of MOCK_TEHSILS) {
    if (!withinRange(latitude, longitude, tehsil.latitude, tehsil.longitude, maxDistanceDeg)) continue;
    const distance = distanceSquared(latitude, longitude, tehsil.latitude, tehsil.longitude);
    if (distance < bestDistance) {
      best = tehsil;
      bestDistance = distance;
    }
  }
  return best;
}

export interface PlaceMatch {
  location?: Location;
  tehsilName?: string;
  province?: Province;
  district?: string;
}

/** Match a coordinate to the closest known demo city / tehsil, when close enough. */
export function matchPlace(
  latitude: number,
  longitude: number,
  maxDistanceDeg = DEFAULT_MATCH_RADIUS_DEG,
): PlaceMatch {
  const location = findNearestDemoLocation(latitude, longitude, maxDistanceDeg) ?? undefined;
  const tehsil = findNearestMockTehsil(latitude, longitude, maxDistanceDeg) ?? undefined;
  return {
    location,
    tehsilName: tehsil?.tehsilName ?? location?.name,
    province: location?.province ?? tehsil?.province,
    district: location?.district ?? tehsil?.district,
  };
}

/** Resolve the tehsil label for a demo location without confusing same-coordinate cities. */
export function tehsilForDemoLocation(location: Location): string {
  const tehsil = findNearestMockTehsil(location.latitude, location.longitude, 0.05);
  return tehsil?.tehsilName ?? location.name;
}
