"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import {
  Circle, CircleMarker, GeoJSON, MapContainer, Marker, Popup, ScaleControl,
  TileLayer, Tooltip, useMap, useMapEvents,
} from "react-leaflet";
import type { GeoJsonObject } from "geojson";
import {
  X, Layers, Maximize2, Minus, Move3d, Plus,
} from "lucide-react";
import { toast } from "sonner";
import { ClusterLayer } from "@/components/map/cluster-layer";
import { FocusAreaMarker } from "@/components/map/focus-area-marker";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { RiskLegend } from "@/components/common/risk-legend";
import { FLOOD_CLASS_COLORS, FLOOD_CLASS_LABELS, TEHSIL_LAYER_SCOPE_WARNING } from "@/data/modelInfo";
import { TehsilAssessmentLayer, type MapAssessment } from "@/components/map/tehsil-assessment-layer";
import { IS_DEMO_MODE } from "@/lib/api";
import { DEMO_INFRASTRUCTURE, FOCUS_AREAS } from "@/data/focusAreas";
import {
  DEMO_BUILDINGS_LAYER, DEMO_HISTORICAL_EXTENTS, DEMO_POPULATION_LAYER, DEMO_RIVER_LAYER,
  DEMO_SUSCEPTIBILITY_ZONES, SCHEMATIC_PROVINCE_BOUNDARIES,
} from "@/data/geo";
import { DEMO_LOCATIONS } from "@/data/locations";
import { MAP_STYLES, MAP_STYLE_LABELS, PAKISTAN_CENTER, resolveTileProvider } from "@/lib/map-config";
import { RISK_COLORS, cn, scoreFromRisk } from "@/lib/utils";
import type {
  TehsilSummariesResult, ActiveSelection, FocusArea, GeoJSONFeature, Location, MapLayerId, MapMarker, MapStyle,
} from "@/lib/types";

export interface MapApi {
  flyTo: (lat: number, lng: number, zoom?: number) => void;
  fitPakistan: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  getContainer: () => HTMLElement | null;
  invalidate: () => void;
}

interface MapCanvasProps {
  highlightedProvince?: string | null;
  onTehsilSelect?: () => void;
  summaries?: TehsilSummariesResult | null;
  point?: [number, number];
  mapStyle: MapStyle;
  onStyleChange: (style: MapStyle) => void;
  layers: Record<MapLayerId, boolean>;
  focusAreas: FocusArea[];
  customMarkers: MapMarker[];
  drawnShapes: GeoJSONFeature[];
  selectedId: string | null;
  addMode: boolean;
  drawMode: "circle" | "polygon" | null;
  cluster: boolean;
  onClusterChange: (value: boolean) => void;
  compact?: boolean;
  initialCenter?: [number, number];
  initialZoom?: number;
  externalSelection?: ActiveSelection | null;
  mapApiRef: React.MutableRefObject<MapApi | null>;
  /** When true (preview picker), plain map clicks call onMapClick without addMode. */
  pickOnClick?: boolean;
  onMapClick: (latlng: { lat: number; lng: number }) => void;
  /** Full map only: plain clicks (not add/draw/pick) report a point to inspect. */
  onMapInspect?: (latlng: { lat: number; lng: number }) => void;
  onSelect: (item: ActiveSelection) => void;
  onShapeCreated: (feature: GeoJSONFeature) => void;
  onDrawComplete: () => void;
  onCustomEdit: (marker: MapMarker) => void;
  onCustomDelete: (id: string) => void;
}

function asGeoJson(features: GeoJSONFeature[]): GeoJsonObject {
  return { type: "FeatureCollection", features } as unknown as GeoJsonObject;
}

// The legend occupies the southwest corner, near the coast at national zoom.
function nationalPadding(map: L.Map, desktop: boolean, fallback: number): L.FitBoundsOptions {
  if (!desktop) return { padding: [fallback, fallback] };
  const left = Math.min(180, Math.round(map.getSize().x * 0.25));
  return { paddingTopLeft: [left, 24], paddingBottomRight: [52, 32] };
}

/** Keep Leaflet in sync when the shell (sidebar, breakpoint) resizes the frame. */
function ResizeBridge({fit, desktop}: {fit: boolean; desktop: boolean}) {
  const map = useMap();
  const followExtent = useRef(fit);

  useEffect(() => {
    const container = map.getContainer();
    let sizing = false;
    const stopFollowing = () => { if (!sizing) followExtent.current = false; };
    function resize() {
      sizing = true;
      map.invalidateSize({animate: false});
      if (followExtent.current) {
        map.fitBounds([[23.5, 61], [37, 77]], {...nationalPadding(map, desktop, 16), maxZoom: 6, animate: false});
      }
      sizing = false;
    }
    resize();
    map.on("dragstart zoomstart", stopFollowing);
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    return () => {
      observer.disconnect();
      map.off("dragstart zoomstart", stopFollowing);
    };
  }, [map, desktop]);

  return null;
}

function MapBridge({
  mapApiRef, addMode, pickOnClick = false, onMapClick, onMapInspect, drawMode, externalSelection, desktop,
}: Pick<
  MapCanvasProps,
  "mapApiRef" | "addMode" | "pickOnClick" | "onMapClick" | "onMapInspect" | "drawMode" | "externalSelection"
> & {desktop: boolean}) {
  const map = useMap();
  const addModeRef = useRef(addMode);
  const pickOnClickRef = useRef(pickOnClick);
  const drawModeRef = useRef(drawMode);
  const clickRef = useRef(onMapClick);
  const inspectRef = useRef(onMapInspect);
  addModeRef.current = addMode;
  pickOnClickRef.current = pickOnClick;
  drawModeRef.current = drawMode;
  clickRef.current = onMapClick;
  inspectRef.current = onMapInspect;

  useMapEvents({
    click(event) {
      if (addModeRef.current || pickOnClickRef.current) {
        clickRef.current({ lat: event.latlng.lat, lng: event.latlng.lng });
      } else if (!drawModeRef.current && inspectRef.current) {
        inspectRef.current({ lat: event.latlng.lat, lng: event.latlng.lng });
      }
    },
  });

  useEffect(() => {
    mapApiRef.current = {
      flyTo: (lat, lng, zoom) => map.flyTo([lat, lng], zoom ?? Math.max(map.getZoom(), 7), { duration: 0.45, animate: !matchMedia("(prefers-reduced-motion: reduce)").matches }),
      fitPakistan: () => map.flyToBounds([[23.5, 61], [37, 77]], { duration: 0.45, animate: !matchMedia("(prefers-reduced-motion: reduce)").matches, ...nationalPadding(map, desktop, 20) }),
      zoomIn: () => map.zoomIn(),
      zoomOut: () => map.zoomOut(),
      getContainer: () => map.getContainer(),
      invalidate: () => map.invalidateSize(),
    };
    return () => { mapApiRef.current = null; };
  }, [map, mapApiRef, desktop]);

  useEffect(() => {
    if (!externalSelection) return;
    map.flyTo([externalSelection.latitude, externalSelection.longitude], Math.max(map.getZoom(), 7), { duration: 0.45, animate: !matchMedia("(prefers-reduced-motion: reduce)").matches });
  }, [map, externalSelection]);

  return null;
}

function DrawManager({
  drawMode, onShapeCreated, onDrawComplete,
}: Pick<MapCanvasProps, "drawMode" | "onShapeCreated" | "onDrawComplete">) {
  const map = useMap();
  const [ready, setReady] = useState(false);
  const handlerRef = useRef<L.Draw.Circle | L.Draw.Polygon | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const createdRef = useRef(onShapeCreated);
  const completeRef = useRef(onDrawComplete);
  const drawModeRef = useRef(drawMode);
  createdRef.current = onShapeCreated;
  completeRef.current = onDrawComplete;
  drawModeRef.current = drawMode;

  useEffect(() => {
    let cancelled = false;
    void import("leaflet-draw").then(() => {
      if (cancelled) return;
      const group = L.featureGroup().addTo(map);
      const handleCreated = (event: L.LeafletEvent) => {
        const created = event as L.DrawEvents.Created;
        const feature = created.layer.toGeoJSON() as GeoJSONFeature;
        const radius = typeof (created.layer as L.Circle).getRadius === "function"
          ? (created.layer as L.Circle).getRadius()
          : undefined;
        feature.id = `shape-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        feature.properties = {
          ...feature.properties,
          label: drawModeRef.current === "circle" ? "User demo circle" : "User demo polygon",
          userAnnotation: true,
          ...(radius !== undefined ? { radius } : {}),
        };
        createdRef.current(feature);
        group.removeLayer(created.layer);
        completeRef.current();
      };
      map.on("draw:created", handleCreated);
      cleanupRef.current = () => {
        map.off("draw:created", handleCreated);
        map.removeLayer(group);
      };
      setReady(true);
    });
    return () => {
      cancelled = true;
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, [map]);

  useEffect(() => {
    handlerRef.current?.disable();
    handlerRef.current = null;
    if (!ready || !drawMode) return;

    const options = { shapeOptions: { color: "#0d9488", weight: 2, fillOpacity: 0.14 } };
    const drawMap = map as L.DrawMap;
    const handler = drawMode === "circle"
      ? new L.Draw.Circle(drawMap, options)
      : new L.Draw.Polygon(drawMap, options);
    handler.enable();
    handlerRef.current = handler;

    return () => {
      handler.disable();
      if (handlerRef.current === handler) handlerRef.current = null;
    };
  }, [drawMode, ready, map]);

  return null;
}

function OverlayButton({
  label, onClick, children, active,
}: { label: string; onClick: () => void; children: React.ReactNode; active?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-lg border border-line-strong bg-surface-2/95 text-muted-foreground shadow-float backdrop-blur-sm transition-colors duration-150 hover:bg-surface-3 hover:text-foreground max-md:h-11 max-md:w-11",
        active && "border-primary/50 bg-primary/15 text-primary hover:bg-primary/20",
      )}
      style={{ zIndex: 900 }}
    >
      {children}
    </button>
  );
}

function SelectedPoint({latitude, longitude, wide}: {latitude: number; longitude: number; wide: boolean}) {
  const map = useMap();
  useEffect(() => {
    const timer = window.setTimeout(() => {
      map.flyTo([latitude, longitude], Math.max(7, map.getZoom()), {
        duration: 0.35, animate: !matchMedia("(prefers-reduced-motion: reduce)").matches,
      });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [latitude, longitude, map]);
  // Draw the chosen coordinate above demo markers, even at an exact match.
  // Keep the underlying location clickable and the popup pane unobstructed.
  if (wide) return <CircleMarker key="desktop" pane="tooltipPane" center={[latitude, longitude]}
    radius={10} interactive={false} pathOptions={{
      className: "atlas-picked-point", color: "#fff", weight: 3,
      fillColor: "#087cc1", fillOpacity: 1,
    }} />;
  return <CircleMarker center={[latitude, longitude]} radius={9} interactive={false}
    pathOptions={{color: "#fff", weight: 3, fillColor: "#087cc1", fillOpacity: 1}} />;
}

export default function MapCanvas({
  mapStyle, onStyleChange, layers, focusAreas, customMarkers, drawnShapes, highlightedProvince,
  selectedId, addMode, pickOnClick = false, drawMode, cluster, onClusterChange, compact = false,
  onTehsilSelect, summaries, point, initialCenter = PAKISTAN_CENTER, initialZoom = 5, externalSelection,
  mapApiRef, onMapClick, onMapInspect, onSelect, onShapeCreated, onDrawComplete, onCustomEdit, onCustomDelete,
}: MapCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(() => matchMedia("(min-width: 1024px)").matches);
  useEffect(() => {
    const query = matchMedia("(min-width: 1024px)");
    const sync = () => setWide(query.matches);
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  const desktop = wide && !pickOnClick;
  // Compare the two scales without persisting a different layer configuration.
  const [demoPreview, setDemoPreview] = useState(false);
  const [previewCluster, setPreviewCluster] = useState(true);
  const canCompare = desktop && layers.tehsilAssessment && (compact || !layers.focusAreas);
  const showTehsils = layers.tehsilAssessment && !(canCompare && demoPreview);
  const showLocations = canCompare ? demoPreview : layers.focusAreas;
  const groupLocations = wide && pickOnClick ? true : canCompare ? previewCluster : cluster;
  useEffect(() => { if (!canCompare) setDemoPreview(false); }, [canCompare]);
  const provider = useMemo(
    () => resolveTileProvider(mapStyle),
    [mapStyle],
  );

  const cities = useMemo(() => {
    if (!wide) return DEMO_LOCATIONS.filter(l => !FOCUS_AREAS.some(f => f.id === l.id));
    // Supplemental cities must not bypass an active focus-area filter.
    if (focusAreas.length !== FOCUS_AREAS.length) return [];
    const represented = new Set(FOCUS_AREAS.map(area => area.id.replace(/^focus-/, "loc-")));
    return DEMO_LOCATIONS.filter(city => !represented.has(city.id));
  }, [wide, focusAreas.length]);
  const groupedItems = useMemo(() => wide ? [...focusAreas, ...cities] : focusAreas,
    [wide, focusAreas, cities]);

  const selectFromLocation = useCallback(
    (location: Location | FocusArea) =>
      onSelect({
        id: location.id,
        name: location.name,
        province: location.province,
        latitude: location.latitude,
        longitude: location.longitude,
        demoRisk: location.demoRisk,
        demoScore: location.demoSusceptibility,
        source: "focus",
      }),
    [onSelect],
  );

  const [assessment, setAssessment] = useState<MapAssessment>();
  const tehsilCallback = useRef(onTehsilSelect);
  tehsilCallback.current = onTehsilSelect;
  const selectTehsil = useCallback((value: MapAssessment) => {
    tehsilCallback.current?.();
    setAssessment(value);
  }, []);
  const [legend, setLegend] = useState(true);
  useEffect(() => { if (!layers.tehsilAssessment) setAssessment(undefined); }, [layers.tehsilAssessment]);
  const boundaryStyle = useCallback<L.StyleFunction>(feature =>
    desktop && highlightedProvince && feature?.properties?.name === highlightedProvince + " (schematic)"
    ? {color: "hsl(var(--primary))", weight: 2, opacity: 1, fillColor: "hsl(var(--primary))", fillOpacity: 0.2, dashArray: ""}
    : ({
    color: "#64748b", weight: 1.2, opacity: 0.55, fillColor: "#94a3b8", fillOpacity: 0.025, dashArray: "5 5",
  }), [desktop, highlightedProvince]);

  const riverStyle = useCallback((): L.PathOptions => ({
    color: "#0284c7", weight: 2.5, opacity: 0.75,
  }), []);

  const extentStyle = useCallback((): L.PathOptions => ({
    color: "#7c3aed", weight: 2, opacity: 0.85, dashArray: "7 5", fillColor: "#8b5cf6", fillOpacity: 0.16,
  }), []);

  const zoneStyle = useCallback((): L.PathOptions => ({
    color: "#f97316", weight: 1, opacity: 0.5, fillColor: "#f97316", fillOpacity: 0.14,
  }), []);

  const onBoundaryEach = useCallback((feature: GeoJSON.Feature, layer: L.Layer) => {
    const name = feature.properties?.name;
    if (name) layer.bindTooltip(String(name), { sticky: true, className: "fg-tooltip", opacity: 0.9 });
  }, []);

  const onExtentEach = useCallback((feature: GeoJSON.Feature, layer: L.Layer) => {
    const name = feature.properties?.name ?? "DEMO extent";
    layer.bindPopup(`<div style="padding:10px 12px;font-size:12px"><strong>${String(name)}</strong><br/><span style="color:#C4B5FD;font-size:11px">Illustrative overlay — not observed flood extent</span></div>`);
  }, []);

  const polygonShapes = drawnShapes.filter((s) => s.geometry.type === "Polygon" || s.geometry.type === "MultiPolygon");
  const circleShapes = drawnShapes.filter((s) => s.geometry.type === "Point" && typeof s.properties.radius === "number");

  async function toggleFullscreen() {
    if (!wrapperRef.current) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await wrapperRef.current.requestFullscreen();
      window.setTimeout(() => mapApiRef.current?.invalidate(), 120);
    } catch {
      toast.error("Fullscreen unavailable in this browser");
    }
  }

  return (
    <div
      ref={wrapperRef}
      data-basemap={mapStyle}
      className={cn("fg-map-frame relative h-full w-full overflow-hidden bg-surface-2", compact && "rounded-xl border border-border")}
    >
      <MapContainer
        center={initialCenter}
        zoom={initialZoom}
        zoomSnap={0.5}
        minZoom={3}
        maxZoom={19}
        zoomControl={false}
        className="h-full w-full"
        scrollWheelZoom={!compact}
      >
        <TileLayer
          key={`${provider.id}-${provider.url}`}
          url={provider.url}
          attribution={provider.attribution}
          maxZoom={provider.maxZoom}
          subdomains={provider.subdomains ?? "abc"}
          detectRetina={false}
        />

        <ResizeBridge desktop={desktop} fit={initialCenter[0] === PAKISTAN_CENTER[0] && initialCenter[1] === PAKISTAN_CENTER[1] && initialZoom === 5} />
        <MapBridge desktop={desktop} mapApiRef={mapApiRef} addMode={addMode} pickOnClick={pickOnClick} onMapClick={onMapClick} onMapInspect={coords => { setAssessment(undefined); onMapInspect?.(coords); }} drawMode={drawMode} externalSelection={externalSelection} />
        <DrawManager drawMode={drawMode} onShapeCreated={onShapeCreated} onDrawComplete={onDrawComplete} />
        <ScaleControl position="bottomleft" metric imperial={false} />

        <GeoJSON data={asGeoJson(SCHEMATIC_PROVINCE_BOUNDARIES.features)} style={boundaryStyle} onEachFeature={onBoundaryEach} />

        {layers.tehsilAssessment && <TehsilAssessmentLayer desktop={desktop} visible={showTehsils} selected={assessment?.point} onSelect={selectTehsil} summaries={summaries} />}

        {layers.susceptibility && (
          <>
            <GeoJSON data={asGeoJson(DEMO_SUSCEPTIBILITY_ZONES.features)} style={zoneStyle} />
            {focusAreas.map((area) => (
              <Circle
                key={`heat-${area.id}`}
                center={[area.latitude, area.longitude]}
                radius={9000 + area.demoSusceptibility * 380}
                pathOptions={{ stroke: false, fillColor: RISK_COLORS[area.demoRisk], fillOpacity: 0.13 }}
              >
                <Tooltip direction="top" opacity={0.95}>
                  <span className="text-[11px]">{area.name}: demo score {area.demoSusceptibility}/100</span>
                </Tooltip>
              </Circle>
            ))}
          </>
        )}

        {layers.historicalExtent && (
          <GeoJSON data={asGeoJson(DEMO_HISTORICAL_EXTENTS.features)} style={extentStyle} onEachFeature={onExtentEach} />
        )}

        {layers.rivers && (
          <GeoJSON data={asGeoJson(DEMO_RIVER_LAYER.features)} style={riverStyle} onEachFeature={(feature, layer) => {
            layer.bindTooltip(`${String(feature.properties.name)} (schematic)`, { sticky: true, opacity: 0.9 });
          }} />
        )}

        {layers.population && DEMO_POPULATION_LAYER.features.map((feature) => {
          const [lng, lat] = (feature.geometry as { coordinates: [number, number] }).coordinates;
          const population = Number(feature.properties.demoPopulation);
          return (
            <CircleMarker
              key={feature.id}
              center={[lat, lng]}
              radius={Math.max(5, Math.min(22, population / 900000))}
              pathOptions={{ color: "#be185d", weight: 1.5, fillColor: "#db2777", fillOpacity: 0.28 }}
            >
              <Popup><div className="p-2 text-xs"><strong>{String(feature.properties.name)}</strong><br />Demo population: {population.toLocaleString()}</div></Popup>
            </CircleMarker>
          );
        })}

        {layers.buildings && DEMO_BUILDINGS_LAYER.features.map((feature) => {
          const [lng, lat] = (feature.geometry as { coordinates: [number, number] }).coordinates;
          const buildings = Number(feature.properties.demoBuildings);
          return (
            <CircleMarker
              key={feature.id}
              center={[lat, lng]}
              radius={Math.max(4, Math.min(18, buildings / 55000))}
              pathOptions={{ color: "#a16207", weight: 1.5, fillColor: "#eab308", fillOpacity: 0.4 }}
            >
              <Popup><div className="p-2 text-xs"><strong>{String(feature.properties.name)}</strong><br />Demo buildings: {buildings.toLocaleString()}</div></Popup>
            </CircleMarker>
          );
        })}

        {layers.infrastructure && DEMO_INFRASTRUCTURE.map((feature) => {
          const [lng, lat] = feature.geometry.coordinates as [number, number];
          const kind = String(feature.properties.kind);
          const icon = L.divIcon({
            className: "",
            html: `<div class="fg-marker fg-marker--infra" style="background:#4f46e5">${kind[0]}</div>`,
            iconSize: [18, 18], iconAnchor: [9, 9],
          });
          return (
            <Marker key={feature.id} position={[lat, lng]} icon={icon} eventHandlers={{
              click: () => onSelect({
                id: feature.id ?? "infra", name: String(feature.properties.name), province: "Sindh",
                latitude: lat, longitude: lng, demoRisk: "Moderate", demoScore: scoreFromRisk("Moderate"),
                notes: "Demo infrastructure point — no verified location or status.", source: "infrastructure",
              }),
            }}>
              <Popup><div className="p-2 text-xs"><strong>{String(feature.properties.name)}</strong><br /><span className="text-muted-foreground">Illustrative infrastructure marker</span></div></Popup>
            </Marker>
          );
        })}

        {showLocations && (
          groupLocations && focusAreas.length > 2 ? (
            <ClusterLayer desktop={wide} items={groupedItems} selectedId={selectedId} onSelect={selectFromLocation} />
          ) : (
            <>
              {focusAreas.map((area) => (
                <FocusAreaMarker
                  key={area.id}
                  location={area}
                  selected={selectedId === area.id}
                  onClick={selectFromLocation}
                />
              ))}
              {cities.map((city) => (
                <FocusAreaMarker key={city.id} location={city} variant="city" selected={selectedId === city.id} onClick={selectFromLocation} />
              ))}
            </>
          )
        )}

        {layers.customMarkers && customMarkers.map((marker) => {
          const icon = L.divIcon({
            className: "",
            html: `<div class="fg-marker fg-marker--custom${selectedId === marker.id ? " fg-marker--selected" : ""}" style="background:${RISK_COLORS[marker.demoRisk]}">✎</div>`,
            iconSize: [22, 22], iconAnchor: [11, 11],
          });
          return (
            <Marker
              key={marker.id}
              position={[marker.latitude, marker.longitude]}
              icon={icon}
              eventHandlers={{ click: () => onSelect({
                id: marker.id, name: marker.name, province: marker.province,
                latitude: marker.latitude, longitude: marker.longitude,
                demoRisk: marker.demoRisk, demoScore: scoreFromRisk(marker.demoRisk),
                notes: marker.notes, source: "custom",
              }) }}
            >
              <Popup>
                <div className="p-3 text-xs">
                  <p className="font-semibold text-foreground">{marker.name}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{marker.category} · {marker.province}</p>
                  <p className="mt-2 text-[11px] text-muted-foreground">{marker.notes || "No notes added."}</p>
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => onCustomEdit(marker)} className="rounded-md bg-primary px-2 py-1 text-[11px] font-medium text-primary-foreground max-md:min-h-11 max-md:flex-1 max-md:px-3">Edit</button>
                    <button type="button" onClick={() => onCustomDelete(marker.id)} className="rounded-md border border-line-strong px-2 py-1 text-[11px] font-medium text-foreground max-md:min-h-11 max-md:flex-1 max-md:px-3">Delete</button>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {externalSelection && (
          <Marker
            position={[externalSelection.latitude, externalSelection.longitude]}
            icon={L.divIcon({
              className: "",
              html: `<div class="fg-marker fg-marker--focus fg-marker--selected" style="background:${externalSelection.unassessed ? "#126899" : RISK_COLORS[externalSelection.demoRisk]}">S</div>`,
              iconSize: [24, 24],
              iconAnchor: [12, 12],
            })}
            eventHandlers={{ click: () => onSelect(externalSelection) }}
          >
            <Popup>
              <div className="p-3 text-xs">
                <p className="font-semibold text-foreground">{externalSelection.name}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">Selected search result · demo marker</p>
                <p className="mt-2 text-[11px] text-muted-foreground">{externalSelection.notes ?? "Illustrative value — not an official risk rating."}</p>
              </div>
            </Popup>
          </Marker>
        )}

        {layers.customMarkers && drawnShapes.length > 0 && (
          <>
            {polygonShapes.length > 0 && (
              <GeoJSON
                key={`shapes-${drawnShapes.length}`}
                data={asGeoJson(polygonShapes)}
                style={() => ({ color: "#0d9488", weight: 2, dashArray: "6 4", fillColor: "#14b8a6", fillOpacity: 0.14 })}
                onEachFeature={(feature, layer) => layer.bindPopup("<div style='padding:8px;font-size:12px'>User demo polygon — not an official boundary</div>")}
              />
            )}
            {circleShapes.map((shape) => {
              const [lng, lat] = (shape.geometry as { coordinates: [number, number] }).coordinates;
              return (
                <Circle
                  key={shape.id}
                  center={[lat, lng]}
                  radius={Number(shape.properties.radius)}
                  pathOptions={{ color: "#0d9488", weight: 2, dashArray: "6 4", fillColor: "#14b8a6", fillOpacity: 0.12 }}
                >
                  <Popup><div className="p-2 text-xs">User demo circle — not an official zone</div></Popup>
                </Circle>
              );
            })}
          </>
        )}
        {point && <SelectedPoint wide={wide} latitude={point[0]} longitude={point[1]} />}
      </MapContainer>

      {/* Map overlay controls */}
      {!compact && (
        <div className="absolute left-3 top-3 z-[900] flex flex-col gap-2 max-md:left-2 max-md:top-2">
          <div className="flex overflow-hidden rounded-lg border border-line-strong bg-surface-2/95 p-0.5 shadow-float backdrop-blur-sm">
            {MAP_STYLES.map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => onStyleChange(style)}
                aria-pressed={mapStyle === style}
                className={cn(
                  "rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors duration-150 max-md:inline-flex max-md:min-h-11 max-md:items-center max-md:px-3 lg:px-3 lg:py-2 lg:text-xs",
                  mapStyle === style ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-surface-3 hover:text-foreground",
                )}
                title={`${MAP_STYLE_LABELS[style]} basemap`}
              >
                {MAP_STYLE_LABELS[style]}
              </button>
            ))}
          </div>
          {(addMode || drawMode) && (
            <div className="rounded-lg border border-primary/35 bg-surface-2/95 px-2.5 py-1.5 text-[11px] font-medium text-primary shadow-float backdrop-blur-sm">
              {addMode ? "Click the map to place a demo marker" : `Click to draw a demo ${drawMode}`}
            </div>
          )}
        </div>
      )}

      <div className="absolute right-3 top-14 z-[900] flex flex-col gap-1.5 max-md:right-2 max-md:top-14 max-md:gap-1">
        <OverlayButton label="Zoom in" onClick={() => mapApiRef.current?.zoomIn()}><Plus className="h-4 w-4 max-md:h-5 max-md:w-5" /></OverlayButton>
        <OverlayButton label="Zoom out" onClick={() => mapApiRef.current?.zoomOut()}><Minus className="h-4 w-4 max-md:h-5 max-md:w-5" /></OverlayButton>
        <OverlayButton label="Fit Pakistan" onClick={() => mapApiRef.current?.fitPakistan()}><Move3d className="h-4 w-4 max-md:h-5 max-md:w-5" /></OverlayButton>
        {!compact && (
          <>
            {(!desktop || showLocations) && <OverlayButton label="Toggle demo marker clustering" active={groupLocations}
              onClick={() => canCompare ? setPreviewCluster(!previewCluster) : onClusterChange(!cluster)}><Layers className="h-4 w-4 max-md:h-5 max-md:w-5" /></OverlayButton>}
            <OverlayButton label="Fullscreen map" onClick={toggleFullscreen}><Maximize2 className="h-4 w-4 max-md:h-5 max-md:w-5" /></OverlayButton>
          </>
        )}
      </div>

      <div className={cn("pointer-events-none absolute bottom-8 left-3 z-[800] max-w-[calc(100%-5rem)] space-y-1 text-xs", compact && !pickOnClick && "max-sm:bottom-auto max-sm:top-16 max-sm:max-w-[45%]")}>
        {!compact && <button className="pointer-events-auto min-h-11 rounded-lg border bg-card px-3 md:hidden" aria-expanded={legend} onClick={() => setLegend(!legend)}>Legend {legend ? "−" : "+"}</button>}
        <div className={cn("space-y-1", !legend && "max-md:hidden")}>
        {showTehsils && <div className="rounded-lg border bg-card px-3 py-2 shadow-sm">
          <p className={cn("mb-1 font-medium", compact && "max-sm:sr-only")}>{IS_DEMO_MODE ? "Sample frequency" : "Historical frequency"}</p>
          {desktop && <p className="mb-2 text-muted-foreground">Ring count = tehsils</p>}
          <div className={cn("flex gap-4", compact && "max-sm:flex-col max-sm:gap-1")}>
            {([1, 0] as const).map(id => <span key={id} className="flex items-center gap-1.5">
              <i className="size-2.5 rounded-full" style={{ background: FLOOD_CLASS_COLORS[id] }} />{id ? "Higher" : "Lower"}
            </span>)}
          </div>
        </div>}
        {(showLocations || layers.susceptibility) && <div className="rounded-lg border bg-card p-2">Demo risk<RiskLegend compact /></div>}
        {canCompare && <button type="button"
          className="pointer-events-auto flex min-h-9 w-full items-center gap-2 rounded-lg border bg-card px-3 font-medium text-primary transition-colors hover:bg-accent"
          onClick={() => { setAssessment(undefined); setDemoPreview(!demoPreview); }}>
          <Layers className="size-3.5" aria-hidden />{demoPreview ? "Show frequency" : "Show demo risk"}
        </button>}
        {(layers.rivers || layers.population || layers.buildings || layers.infrastructure || layers.historicalExtent) &&
          <p className="rounded-lg bg-card p-2">Demo · {[
            layers.rivers && "Rivers", layers.population && "Population", layers.buildings && "Buildings",
            layers.infrastructure && "Infrastructure", layers.historicalExtent && "Historical extent",
          ].filter(Boolean).join(" · ")}</p>}
      </div>
      </div>
      {assessment && <AssessmentPanel value={assessment} close={() => setAssessment(undefined)} />}

      {(addMode || drawMode) && <div className="fg-map-crosshair pointer-events-none absolute inset-0 z-[600]" aria-hidden />}
    </div>
  );
}

function AssessmentPanel({value: {point, period, mock}, close}: {value: MapAssessment; close: () => void}) {
  const [expanded, setExpanded] = useState(true);
  const start = useRef(0);
  const query = new URLSearchParams({
    lat: String(point.latitude), lng: String(point.longitude), name: point.tehsilName,
    province: point.province, district: point.district,
  });
  return (
    <section aria-label="Tehsil details" aria-live="polite"
      onKeyDown={event => { if (event.key === "Escape") close(); }}
      className="absolute bottom-6 left-0 z-[980] max-h-[90%] w-full overflow-auto rounded-t-xl border bg-card p-4 text-sm shadow-float animate-in fade-in slide-in-from-bottom-2 duration-200 md:bottom-9 md:left-4 md:w-80 md:rounded-xl">
      <button className="mx-auto block h-10 w-24 touch-none md:hidden" aria-expanded={expanded} aria-label="Toggle details"
        onPointerDown={e => { start.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerUp={e => { if (Math.abs(e.clientY - start.current) > 25) setExpanded(e.clientY < start.current); }}
        onClick={e => { if (!e.detail || Math.abs(e.clientY - start.current) <= 25) setExpanded(!expanded); }}>
        <span className="mx-auto block h-1 w-10 rounded bg-muted-foreground" />
      </button>
      <button onClick={close} aria-label="Close tehsil details" className="absolute right-1 top-1 grid size-11 place-items-center"><X size={18} /></button>
      <h2 className="pr-8 text-lg font-semibold">{point.tehsilName}</h2>
      <div className={expanded ? "" : "max-md:hidden"}>
      <p>{point.district} · {point.province}</p>
      <p className="mt-1 font-mono text-xs text-muted-foreground">{point.latitude.toFixed(4)}° N · {point.longitude.toFixed(4)}° E</p>
      <p className="mt-3 flex items-center gap-2 font-semibold">
        <i className="size-3 rounded-full" style={{background: FLOOD_CLASS_COLORS[point.predictedClass]}} />
        {FLOOD_CLASS_LABELS[point.predictedClass]}
      </p>
      <p className="my-2 text-xs leading-relaxed text-muted-foreground">{mock && "Sample · "}{period} · Model score {point.modelScoreHighFrequency.toFixed(4)}. {TEHSIL_LAYER_SCOPE_WARNING}</p>
      <Button asChild className="w-full"><Link href={`/ai-prediction?${query}`}>View full assessment</Link></Button>
      <Button asChild variant="ghost" className="mt-1 w-full"><Link href={`/reports?${query}`}>Generate report</Link></Button>
      </div>
    </section>
  );
}
