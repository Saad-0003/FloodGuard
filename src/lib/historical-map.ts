import { DEMO_LOCATIONS } from "@/data/locations";
import { PAKISTAN_CENTER } from "@/lib/map-config";
import type { HistoricalEvent, Province } from "@/lib/types";

export interface HistoricalMapPoint {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  primary?: boolean;
}

/** Approximate centres used only to frame sample records that have no coordinates. */
const PROVINCE_CENTERS: Record<Province | "Nationwide", [number, number]> = {
  Sindh: [26.0, 68.6],
  Punjab: [31.1, 72.6],
  "Khyber Pakhtunkhwa": [34.2, 71.9],
  Balochistan: [28.3, 65.8],
  "Islamabad Capital Territory": [33.68, 73.05],
  "Azad Jammu & Kashmir": [34.0, 74.0],
  "Gilgit-Baltistan": [35.8, 74.4],
  Nationwide: PAKISTAN_CENTER,
};

const DEFAULT_POINT = { lat: 30.375321, lng: 69.345116 };

function isUsableCoordinate(lat?: number, lng?: number): boolean {
  if (lat === undefined || lng === undefined) return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (lat < 23 || lat > 38 || lng < 60 || lng > 78) return false;
  if (Math.abs(lat - DEFAULT_POINT.lat) < 0.02 && Math.abs(lng - DEFAULT_POINT.lng) < 0.02) return false;
  return true;
}

/**
 * Markers for the comparison map. Archive records use their reported point;
 * bundled sample records reuse the demo city coordinates matching district names.
 */
export function getEventMapPoints(event: HistoricalEvent): HistoricalMapPoint[] {
  if (isUsableCoordinate(event.latitude, event.longitude)) {
    return [
      {
        id: `${event.id}-primary`,
        name: event.locationLabel ?? event.province,
        latitude: event.latitude!,
        longitude: event.longitude!,
        primary: true,
      },
    ];
  }

  const points = new Map<string, HistoricalMapPoint>();
  for (const district of event.affectedDistricts) {
    const needle = district.toLowerCase().replace(/\(.*?\)/g, "").trim();
    if (!needle) continue;
    const match = DEMO_LOCATIONS.find((location) => {
      const name = location.name.toLowerCase();
      const districtName = location.district?.toLowerCase() ?? "";
      return (
        name === needle ||
        districtName === needle ||
        name.includes(needle) ||
        needle.includes(name)
      );
    });
    if (match) {
      points.set(match.id, {
        id: match.id,
        name: match.name,
        latitude: match.latitude,
        longitude: match.longitude,
      });
    }
  }

  if (points.size) return Array.from(points.values()).slice(0, 8);

  const center = PROVINCE_CENTERS[event.province] ?? PAKISTAN_CENTER;
  return [
    {
      id: `${event.id}-province`,
      name: event.locationLabel ?? event.province,
      latitude: center[0],
      longitude: center[1],
      primary: true,
    },
  ];
}

export function getEventMapCenter(event: HistoricalEvent): [number, number] {
  if (isUsableCoordinate(event.latitude, event.longitude)) {
    return [event.latitude!, event.longitude!];
  }
  const points = getEventMapPoints(event);
  if (!points.length) return PAKISTAN_CENTER;
  if (points.length === 1) return [points[0].latitude, points[0].longitude];
  const latitude = points.reduce((sum, point) => sum + point.latitude, 0) / points.length;
  const longitude = points.reduce((sum, point) => sum + point.longitude, 0) / points.length;
  return [latitude, longitude];
}

export function getEventMapZoom(event: HistoricalEvent): number {
  if (isUsableCoordinate(event.latitude, event.longitude)) return 7;
  if (event.province === "Nationwide") return 5;
  const points = getEventMapPoints(event);
  return points.length > 3 ? 5 : 6;
}
