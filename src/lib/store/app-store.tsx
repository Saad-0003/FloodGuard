"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { IS_DEMO_MODE } from "@/lib/env";
import { DEMO_NOTIFICATIONS } from "@/data/analytics";
import { useLocalStorage } from "@/lib/hooks/use-local-storage";
import { DEFAULT_MAP_ZOOM, PAKISTAN_CENTER, normalizeMapStyle } from "@/lib/map-config";
import type {
  AppNotification,
  GeoJSONFeature,
  MapLayerId,
  MapMarker,
  MapSettings,
  RiskReport,
} from "@/lib/types";

export type ThemePreference = "light" | "dark" | "system";

export const DEFAULT_MAP_SETTINGS: MapSettings = {
  mapStyle: "standard",
  defaultCenter: PAKISTAN_CENTER,
  defaultZoom: DEFAULT_MAP_ZOOM,
  layerVisibility: {
    tehsilAssessment: true,
    susceptibility: false,
    historicalExtent: false,
    rivers: false,
    focusAreas: false,
    customMarkers: true,
    population: false,
    buildings: false,
    infrastructure: false,
  },
};

/** Merge saved settings with defaults and retire styles that no longer exist. */
function sanitizeMapSettings(value: unknown): MapSettings {
  if (!value || typeof value !== "object") return DEFAULT_MAP_SETTINGS;
  const raw = value as Partial<MapSettings>;
  const center = raw.defaultCenter;
  return {
    mapStyle: normalizeMapStyle(raw.mapStyle),
    defaultCenter:
      Array.isArray(center) &&
      center.length === 2 &&
      center.every((coordinate) => typeof coordinate === "number" && Number.isFinite(coordinate))
        ? [center[0], center[1]]
        : DEFAULT_MAP_SETTINGS.defaultCenter,
    defaultZoom:
      typeof raw.defaultZoom === "number" && Number.isFinite(raw.defaultZoom)
        ? raw.defaultZoom
        : DEFAULT_MAP_SETTINGS.defaultZoom,
    layerVisibility: {
      ...DEFAULT_MAP_SETTINGS.layerVisibility,
      ...(raw.layerVisibility && typeof raw.layerVisibility === "object" ? raw.layerVisibility : {}),
    },
  };
}

interface AppStore {
  settings: MapSettings;
  updateSettings: (patch: Partial<MapSettings>) => void;
  setLayerVisibility: (id: MapLayerId, visible: boolean) => void;
  theme: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
  customMarkers: MapMarker[];
  annotationsVisible: boolean;
  setAnnotationsVisible: (visible: boolean) => void;
  addCustomMarker: (marker: MapMarker) => void;
  updateCustomMarker: (marker: MapMarker) => void;
  deleteCustomMarker: (id: string) => void;
  resetCustomMarkers: () => void;
  clearCustomMarkers: () => void;
  drawnShapes: GeoJSONFeature[];
  addDrawnShape: (feature: GeoJSONFeature) => void;
  deleteDrawnShape: (id: string) => void;
  clearDrawnShapes: () => void;
  selectedLocationId: string | null;
  setSelectedLocationId: (id: string | null) => void;
  notifications: AppNotification[];
  markNotificationsRead: () => void;
  reports: RiskReport[];
  addReport: (report: RiskReport) => void;
}

const AppStoreContext = createContext<AppStore | null>(null);

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useLocalStorage<MapSettings>(
    "floodguard.settings.v1",
    DEFAULT_MAP_SETTINGS,
    sanitizeMapSettings,
  );
  const [theme, setTheme] = useLocalStorage<ThemePreference>("floodguard.theme.v1", "dark");
  const [customMarkers, setCustomMarkers] = useLocalStorage<MapMarker[]>("floodguard.markers.v1", []);
  const [drawnShapes, setDrawnShapes] = useLocalStorage<GeoJSONFeature[]>("floodguard.shapes.v1", []);
  const [annotationsVisible, setAnnotationsVisible] = useLocalStorage<boolean>("floodguard.annotations-visible.v1", true);
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>(IS_DEMO_MODE ? DEMO_NOTIFICATIONS : []);
  const [reports, setReports] = useState<RiskReport[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    const dark =
      theme === "dark" ||
      (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    root.classList.toggle("dark", dark);
  }, [theme]);

  const updateSettings = useCallback(
    (patch: Partial<MapSettings>) => setSettings((prev) => ({ ...prev, ...patch })),
    [setSettings],
  );

  const setLayerVisibility = useCallback(
    (id: MapLayerId, visible: boolean) =>
      setSettings((prev) => ({
        ...prev,
        layerVisibility: { ...prev.layerVisibility, [id]: visible },
      })),
    [setSettings],
  );

  const addCustomMarker = useCallback(
    (marker: MapMarker) => setCustomMarkers((prev) => [...prev, marker]),
    [setCustomMarkers],
  );
  const updateCustomMarker = useCallback(
    (marker: MapMarker) =>
      setCustomMarkers((prev) => prev.map((m) => (m.id === marker.id ? marker : m))),
    [setCustomMarkers],
  );
  const deleteCustomMarker = useCallback(
    (id: string) => setCustomMarkers((prev) => prev.filter((m) => m.id !== id)),
    [setCustomMarkers],
  );
  const resetCustomMarkers = useCallback(() => setCustomMarkers([]), [setCustomMarkers]);
  const clearCustomMarkers = useCallback(() => {
    setCustomMarkers([]);
    setDrawnShapes([]);
  }, [setCustomMarkers, setDrawnShapes]);

  const addDrawnShape = useCallback(
    (feature: GeoJSONFeature) => setDrawnShapes((prev) => [...prev, feature]),
    [setDrawnShapes],
  );
  const deleteDrawnShape = useCallback(
    (id: string) => setDrawnShapes((prev) => prev.filter((s) => s.id !== id)),
    [setDrawnShapes],
  );
  const clearDrawnShapes = useCallback(() => setDrawnShapes([]), [setDrawnShapes]);

  const markNotificationsRead = useCallback(
    () => setNotifications((prev) => prev.map((n) => ({ ...n, read: true }))),
    [],
  );
  const addReport = useCallback((report: RiskReport) => {
    setReports(prev => [report, ...prev]);
    const region = [...new Set([report.locationName, report.district, report.province])]
      .filter(part => part && part !== "\u2014").join(", ");
    setNotifications(prev => [{
      id: report.id,
      title: "Report generated",
      description: `Your report for ${region} is ready to review.`,
      time: report.generatedAt,
      type: "success",
      read: false,
    }, ...prev]);
  }, []);

  const value = useMemo<AppStore>(
    () => ({
      settings,
      updateSettings,
      setLayerVisibility,
      theme,
      setTheme,
      customMarkers,
      annotationsVisible,
      setAnnotationsVisible,
      addCustomMarker,
      updateCustomMarker,
      deleteCustomMarker,
      resetCustomMarkers,
      clearCustomMarkers,
      drawnShapes,
      addDrawnShape,
      deleteDrawnShape,
      clearDrawnShapes,
      selectedLocationId,
      setSelectedLocationId,
      notifications,
      markNotificationsRead,
      reports,
      addReport,
    }),
    [
      settings,
      updateSettings,
      setLayerVisibility,
      theme,
      setTheme,
      customMarkers,
      annotationsVisible,
      setAnnotationsVisible,
      addCustomMarker,
      updateCustomMarker,
      deleteCustomMarker,
      resetCustomMarkers,
      clearCustomMarkers,
      drawnShapes,
      addDrawnShape,
      deleteDrawnShape,
      clearDrawnShapes,
      selectedLocationId,
      notifications,
      markNotificationsRead,
      reports,
      addReport,
    ],
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

export function useAppStore(): AppStore {
  const ctx = useContext(AppStoreContext);
  if (!ctx) throw new Error("useAppStore must be used inside AppStoreProvider");
  return ctx;
}
