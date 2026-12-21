"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Circle, Crosshair, MapPin, Pencil, Plus, RotateCcw, Search, SlidersHorizontal,
  Sparkles, Trash2, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { MapLayerControl } from "@/components/map/map-layer-control";
import { CustomMarkerForm } from "@/components/map/custom-marker-form";
import { LocationSearch } from "@/components/map/location-search";
import { RiskBadge } from "@/components/common/risk-badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RiskLegend } from "@/components/common/risk-legend";
import { FOCUS_AREAS } from "@/data/focusAreas";
import { DEMO_LOCATIONS, DISTRICTS_BY_PROVINCE, PROVINCES } from "@/data/locations";
import { useAppStore } from "@/lib/store/app-store";
import { RISK_ORDER, RISK_COLORS, cn, scoreFromRisk } from "@/lib/utils";
import type {
  TehsilSummariesResult, ActiveSelection, GeoJSONFeature, MapLayerId, MapMarker, MapStyle, Province, SearchResult,
} from "@/lib/types";
import type { MapApi } from "@/components/map/map-canvas";

const MapCanvas = dynamic(() => import("@/components/map/map-canvas"), {
  ssr: false,
  loading: () => <LoadingSkeleton variant="map" className="h-full w-full rounded-none border-0" />,
});

interface PakistanMapProps {
  variant?: "full" | "preview";
  className?: string;
  heightClassName?: string;
  point?: [number, number];
  summaries?: TehsilSummariesResult | null;
  highlightedProvince?: string | null;
  /** Optional preview override: called instead of navigating to the full map. */
  onPreviewSelect?: (item: ActiveSelection) => void;
  /** Preview-only click-to-pick handler. Ignored by the full map. */
  onMapClick?: (coords: { latitude: number; longitude: number }) => void;
}

const ALL_RISKS = "All levels";
const ALL_PROVINCES = "All provinces";
const ALL_DISTRICTS = "All districts";

export function PakistanMap({ variant = "full", className, heightClassName = "h-[560px]", onPreviewSelect, onMapClick, point, summaries, highlightedProvince }: PakistanMapProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    settings, updateSettings, setLayerVisibility, customMarkers, addCustomMarker, updateCustomMarker,
    deleteCustomMarker, resetCustomMarkers, drawnShapes, addDrawnShape, deleteDrawnShape,
    clearDrawnShapes, selectedLocationId, setSelectedLocationId,
  } = useAppStore();

  const mapApiRef = useRef<MapApi | null>(null);
  const layersButton = useRef<HTMLButtonElement>(null);
  const toolsButton = useRef<HTMLButtonElement>(null);
  const [province, setProvince] = useState(ALL_PROVINCES);
  const [district, setDistrict] = useState(ALL_DISTRICTS);
  const [risk, setRisk] = useState(ALL_RISKS);
  const [showAll, setShowAll] = useState(true);
  const [selection, setSelection] = useState<ActiveSelection | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [layersExpanded, setLayersExpanded] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [addMode, setAddMode] = useState(false);
  const [drawMode, setDrawMode] = useState<"circle" | "polygon" | null>(null);
  const [cluster, setCluster] = useState(false);
  const [highlightMode, setHighlightMode] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [formCoords, setFormCoords] = useState<[number, number]>([30.3753, 69.3451]);
  const [editingMarker, setEditingMarker] = useState<MapMarker | null>(null);
  const [externalSelection, setExternalSelection] = useState<ActiveSelection | null>(null);
  const [pickedPoint, setPickedPoint] = useState<{ lat: number; lng: number } | null>(null);

  /* ---------- URL-driven selection (header search / cross-page links) ---------- */
  useEffect(() => {
    if (variant === "preview") return;
    const id = searchParams.get("loc");
    const hasCoords = searchParams.has("lat") && searchParams.has("lng");
    const lat = Number(searchParams.get("lat"));
    const lng = Number(searchParams.get("lng"));
    if (!id && !hasCoords) return;
    const local = FOCUS_AREAS.find((f) => f.id === id) ?? DEMO_LOCATIONS.find((l) => l.id === id);
    const selectionFromUrl: ActiveSelection = local
      ? {
          id: local.id, name: local.name, province: local.province,
          latitude: local.latitude, longitude: local.longitude,
          demoRisk: local.demoRisk, demoScore: local.demoSusceptibility, source: "search",
        }
      : {
          id: id ?? "search-result",
          name: searchParams.get("name") ?? "Searched location",
          province: (searchParams.get("province") as Province) ?? "Punjab",
          latitude: Number.isFinite(lat) ? lat : 30.3753,
          longitude: Number.isFinite(lng) ? lng : 69.3451,
          demoRisk: "Moderate", demoScore: 50,
          unassessed: true,
          notes: "External search result. Analyze this location to check coverage.",
          source: "search",
        };
    setExternalSelection(selectionFromUrl);
    setSelection(selectionFromUrl);
    setSelectedLocationId(selectionFromUrl.id);
    setDrawerOpen(true);
  }, [searchParams, setSelectedLocationId, variant]);

  const filteredFocusAreas = useMemo(
    () => FOCUS_AREAS.filter((area) => {
      if (!showAll) {
        if (province !== ALL_PROVINCES && area.province !== province) return false;
        if (district !== ALL_DISTRICTS && area.district !== district) return false;
        if (risk !== ALL_RISKS && area.demoRisk !== risk) return false;
      }
      return true;
    }),
    [province, district, risk, showAll],
  );

  const districts = useMemo(
    () => (province === ALL_PROVINCES ? Array.from(new Set(Object.values(DISTRICTS_BY_PROVINCE).flat())) : DISTRICTS_BY_PROVINCE[province] ?? []),
    [province],
  );

  const handleSelect = useCallback((item: ActiveSelection) => {
    setPickedPoint(null);
    setSelection(item);
    setSelectedLocationId(item.id);
    if (highlightMode) {
      toast.info(`Highlighted ${item.name}`, { description: "Selection ring enabled on the map." });
    } else {
      setDrawerOpen(true);
    }
  }, [highlightMode, setSelectedLocationId]);

  const handleSearchSelect = useCallback((result: SearchResult) => {
    const item: ActiveSelection = {
      id: result.id,
      name: result.name,
      province: result.province,
      latitude: result.latitude,
      longitude: result.longitude,
      demoRisk: result.demoRisk ?? "Moderate",
      demoScore: result.demoSusceptibility ?? scoreFromRisk("Moderate"),
      unassessed: result.source === "nominatim",
      notes: result.source === "nominatim" ? "External search result. Analyze this location to check coverage." : undefined,
      source: "search",
    };
    setExternalSelection({ ...item, id: `${item.id}-${Date.now()}` });
    handleSelect(item);
    mapApiRef.current?.flyTo(item.latitude, item.longitude, 8);
  }, [handleSelect]);

  const handleMapClick = useCallback((latlng: { lat: number; lng: number }) => {
    setFormCoords([latlng.lat, latlng.lng]);
    setEditingMarker(null);
    setFormOpen(true);
    setAddMode(false);
  }, []);

  const handleSaveMarker = useCallback((marker: MapMarker) => {
    if (editingMarker) {
      updateCustomMarker(marker);
      toast.success("Demo marker updated", { description: marker.name });
    } else {
      addCustomMarker(marker);
      toast.success("Demo marker added", { description: `${marker.name} saved in this browser.` });
    }
    setLayerVisibility("customMarkers", true);
    handleSelect({
      id: marker.id, name: marker.name, province: marker.province,
      latitude: marker.latitude, longitude: marker.longitude,
      demoRisk: marker.demoRisk, demoScore: scoreFromRisk(marker.demoRisk),
      notes: marker.notes, source: "custom",
    });
  }, [editingMarker, addCustomMarker, updateCustomMarker, setLayerVisibility, handleSelect]);

  const handleShapeCreated = useCallback((feature: GeoJSONFeature) => {
    addDrawnShape(feature);
    toast.success("Demo annotation drawn", { description: "Saved locally — not an official flood boundary." });
  }, [addDrawnShape]);

  function openEdit(marker: MapMarker) {
    setEditingMarker(marker);
    setFormCoords([marker.latitude, marker.longitude]);
    setFormOpen(true);
  }

  function clearSelection() {
    setSelection(null);
    setExternalSelection(null);
    setSelectedLocationId(null);
    setDrawerOpen(false);
    toast.info("Selection cleared");
  }

  const layerProps = {
    initialCenter: settings.defaultCenter,
    initialZoom: settings.defaultZoom,
    mapStyle: settings.mapStyle,
    onStyleChange: (style: MapStyle) => {
      updateSettings({ mapStyle: style });
      toast.info(`Basemap: ${style}`, { description: "Applied to the interactive map." });
    },
    layers: settings.layerVisibility,
    focusAreas: filteredFocusAreas,
    customMarkers,
    drawnShapes,
    selectedId: selectedLocationId,
    externalSelection,
    addMode,
    drawMode,
    cluster,
    onClusterChange: setCluster,
    mapApiRef,
    onMapClick: handleMapClick,
    onMapInspect:
      variant === "full"
        ? (latlng: { lat: number; lng: number }) => setPickedPoint({ lat: latlng.lat, lng: latlng.lng })
        : undefined,
    onSelect: handleSelect,
    onShapeCreated: handleShapeCreated,
    onDrawComplete: () => setDrawMode(null),
    onCustomEdit: openEdit,
    onCustomDelete: (id: string) => {
      deleteCustomMarker(id);
      if (selection?.id === id) clearSelection();
      toast.success("Demo marker removed");
    },
  };

  /* --------------------------- Preview variant --------------------------- */
  if (variant === "preview") {
    return (
      <div className={cn("fg-map-frame relative overflow-hidden bg-card", heightClassName, className)}>
        <MapCanvas
          {...layerProps}
          compact
          point={point}
          summaries={summaries}
          highlightedProvince={highlightedProvince}
          layers={onMapClick ? {...layerProps.layers, tehsilAssessment: false} : layerProps.layers}
          focusAreas={FOCUS_AREAS}
          pickOnClick={Boolean(onMapClick)}
          onMapClick={(latlng) => {
            if (onMapClick) onMapClick({ latitude: latlng.lat, longitude: latlng.lng });
          }}
          onSelect={(item) => {
            if (onPreviewSelect) onPreviewSelect(item);
            else router.push(`/risk-map?loc=${item.id}&lat=${item.latitude}&lng=${item.longitude}&name=${encodeURIComponent(item.name)}&province=${encodeURIComponent(item.province)}`);
          }}
        />
      </div>
    );
  }

  /* ----------------------------- Full variant ---------------------------- */
  const activeTool = addMode ? "Add marker" : drawMode === "circle" ? "Draw circle" :
    drawMode === "polygon" ? "Draw polygon" : highlightMode ? "Highlight" : null;

  return (
    <div className={cn("fg-map-frame fg-risk-map-fill flex h-[calc(100vh-3.5rem)] min-h-[450px] flex-col", className)}>
      <div className="relative z-10 flex flex-wrap items-center gap-2 border-b bg-surface-1 p-2 md:px-4">
        <div className="w-full md:hidden">
          <LocationSearch onSelect={handleSearchSelect} placeholder="Search city or district…" compact showOnlineOption />
        </div>
        <span className="mr-auto hidden text-sm text-muted-foreground md:block lg:pl-1">
          <span className="lg:font-medium lg:text-foreground">Historical flood frequency</span> · 2022–2025
        </span>
        {activeTool && (
          <button
            type="button"
            className="hidden h-9 items-center gap-2 rounded-md px-3 text-sm font-medium text-primary transition-colors hover:bg-primary/10 lg:inline-flex"
            aria-label={`Exit ${activeTool} mode`}
            onClick={() => {
              if (addMode || drawMode) { setAddMode(false); setDrawMode(null); }
              else setHighlightMode(false);
              toolsButton.current?.focus();
            }}
          >
            {activeTool} <X className="size-4" />
          </button>
        )}
        <Button ref={layersButton} aria-haspopup="dialog" aria-expanded={sidebarOpen} variant="outline" size="sm" onClick={() => setSidebarOpen(true)} className="max-md:flex-1 lg:h-9 lg:px-4 lg:text-sm">
          <SlidersHorizontal /> Layers
        </Button>
        <Popover open={toolsOpen} onOpenChange={setToolsOpen}>
          <PopoverTrigger asChild>
            <Button ref={toolsButton} variant={addMode || drawMode ? "default" : "outline"} size="sm" className="max-md:flex-1 lg:h-9 lg:px-4 lg:text-sm lg:data-[state=open]:border-primary"><Pencil /> Tools</Button>
          </PopoverTrigger>
          <PopoverContent onClick={() => setToolsOpen(false)} align="end" className="grid grid-cols-2 gap-2 p-2 lg:w-80 lg:p-3 lg:duration-150 lg:[&>button]:h-10 lg:[&>button]:justify-start lg:[&>button]:text-sm">
          <Button aria-pressed={addMode} variant="default" size="sm" onClick={() => { setAddMode((v) => !v); setDrawMode(null); setPickedPoint(null); }} className={addMode ? "ring-2 ring-ring/40 ring-offset-2 ring-offset-card" : "lg:border lg:border-line-strong lg:bg-surface-2 lg:text-foreground lg:hover:bg-surface-3"}>
            <Plus className="h-3.5 w-3.5" /> {addMode ? "Click map" : "Add marker"}
          </Button>
          <Button aria-pressed={drawMode === "circle"} variant={drawMode === "circle" ? "default" : "outline"} size="sm" onClick={() => { setDrawMode(drawMode === "circle" ? null : "circle"); setAddMode(false); setPickedPoint(null); }}>
            <Circle className="h-3.5 w-3.5" /> Circle
          </Button>
          <Button aria-pressed={drawMode === "polygon"} variant={drawMode === "polygon" ? "default" : "outline"} size="sm" onClick={() => { setDrawMode(drawMode === "polygon" ? null : "polygon"); setAddMode(false); setPickedPoint(null); }}>
            <Crosshair className="h-3.5 w-3.5" /> Polygon
          </Button>
          <Button aria-pressed={highlightMode} variant={highlightMode ? "default" : "outline"} size="sm" onClick={() => setHighlightMode((v) => !v)} title="Highlight mode selects without opening the detail drawer" aria-label={highlightMode ? "Disable highlight mode" : "Enable highlight mode"}>
            <Sparkles className="h-3.5 w-3.5" /> <span className="inline">Highlight</span>
          </Button>
          <Button variant="outline" size="sm" onClick={() => mapApiRef.current?.fitPakistan()} aria-label="Fit Pakistan to view" title="Fit Pakistan to view">
            <MapPin className="h-3.5 w-3.5" /> <span className="inline">Fit Pakistan</span>
          </Button>
          <Button variant="outline" size="sm" onClick={clearSelection} disabled={!selection} aria-label="Clear selection" title="Clear selection">
            <X className="h-3.5 w-3.5" /> <span className="inline">Clear</span>
          </Button>
          </PopoverContent>
        </Popover>
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="relative min-w-0 flex-1">
          <MapCanvas {...layerProps} onTehsilSelect={() => setPickedPoint(null)} />
          {pickedPoint && (
            <div className="absolute bottom-8 left-1/2 z-[950] w-[min(92%,380px)] -translate-x-1/2 rounded-xl border border-border bg-surface-2/95 p-3 shadow-float backdrop-blur-md lg:bg-surface-2 lg:p-4 lg:motion-safe:animate-in lg:motion-safe:fade-in lg:duration-150 max-md:bottom-6 max-md:left-2 max-md:right-2 max-md:w-auto max-md:translate-x-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] lg:text-sm font-semibold text-foreground">Point selected on map</p>
                  <p className="mt-0.5 font-mono text-[11px] lg:text-[13px] text-muted-foreground">
                    {pickedPoint.lat.toFixed(5)}, {pickedPoint.lng.toFixed(5)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPickedPoint(null)}
                  className="rounded-md p-1 lg:p-2 text-muted-foreground transition-colors hover:bg-surface-3 hover:text-foreground max-md:inline-flex max-md:h-11 max-md:w-11 max-md:items-center max-md:justify-center max-md:p-0"
                  aria-label="Dismiss picked point"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-2 max-md:grid max-md:grid-cols-1">
                <Button
                  size="sm"
                  className="max-md:w-full lg:h-9 lg:text-sm"
                  onClick={() => {
                    router.push(`/ai-prediction?lat=${pickedPoint.lat}&lng=${pickedPoint.lng}`);
                    setPickedPoint(null);
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5" /> Assess this point
                </Button>
                <span className="text-[10px] lg:text-xs leading-relaxed text-muted-foreground">
                  Runs the Level 1 tehsil-level Decision Tree for the containing tehsil.
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="right" overlayClassName="lg:bg-black/40" className="w-full lg:gap-0 lg:ease-survey lg:data-[state=open]:duration-200 max-md:top-auto max-md:h-auto max-md:max-h-[80dvh] max-md:rounded-t-xl md:max-w-md">
          <SheetHeader className="border-b border-border">
            <SheetTitle>Location dossier</SheetTitle>
            <p className="text-[11px] lg:text-[13px] text-muted-foreground">Demo annotation · {selection?.source ?? "—"}</p>
          </SheetHeader>
          {selection && (
            <div className="fg-scrollbar flex-1 space-y-5 overflow-y-auto p-5 lg:space-y-6 lg:p-6 max-md:p-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-lg lg:whitespace-normal lg:break-words lg:text-2xl font-semibold tracking-tight text-foreground">{selection.name}</h3>
                    <p className="mt-0.5 text-[11px] lg:text-[13px] text-muted-foreground">{selection.province}</p>
                  </div>
                  {!selection.unassessed && <RiskBadge risk={selection.demoRisk} />}
                </div>
                <p className="mt-2 font-mono text-[11px] lg:text-[13px] text-muted-foreground" data-telemetry>
                  {selection.latitude.toFixed(5)}°N / {selection.longitude.toFixed(5)}°E
                </p>
              </div>

              {!selection.unassessed && <div className="rounded-lg border border-border bg-surface-3 p-3 lg:p-4">
                <div className="flex items-center justify-between text-[11px] lg:text-sm">
                  <span className="text-muted-foreground">Demo susceptibility</span>
                  <span className="font-semibold lg:text-xl tabular text-foreground" data-telemetry>{selection.demoScore}/100</span>
                </div>
                <div className="mt-2 grid grid-cols-10 gap-0.5">
                  {Array.from({ length: 10 }, (_, i) => (
                    <span key={i} className={cn("h-1.5 rounded-sm", i < Math.round(selection.demoScore / 10) ? "bg-primary" : "bg-surface-4")} />
                  ))}
                </div>
                <p className="mt-2 text-[10px] lg:text-xs leading-relaxed text-muted-foreground">
                  {selection.source === "custom" ? "User-assigned demo value" : "Illustrative value — not a model output"}
                </p>
              </div>}

              {selection.notes && (
                <div className="rounded-lg border border-border bg-surface-3 p-3 text-[11px] lg:text-sm leading-relaxed text-muted-foreground">{selection.notes}</div>
              )}

              <div className="space-y-1.5">
                <p className="fg-label">Assessment actions</p>
                <Button className="w-full justify-start lg:h-10" onClick={() => {
                  router.push(`/ai-prediction?lat=${selection.latitude}&lng=${selection.longitude}&name=${encodeURIComponent(selection.name)}`);
                  setDrawerOpen(false);
                }}>
                  Analyze in AI prediction
                </Button>
                <Button variant="outline" className="w-full justify-start lg:h-10" onClick={() => {
                  router.push(`/property-exposure?loc=${selection.id}&name=${encodeURIComponent(selection.name)}`);
                  setDrawerOpen(false);
                }}>
                  Assess property exposure
                </Button>
                <Button variant="outline" className="w-full justify-start lg:h-10" onClick={() => {
                  setDrawerOpen(false);
                  mapApiRef.current?.flyTo(selection.latitude, selection.longitude, 9);
                }}>
                  Zoom to location
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent
          side="left"
          overlayClassName="lg:bg-black/40"
          onCloseAutoFocus={(event) => {
            if (window.matchMedia("(min-width: 1024px)").matches && !drawerOpen) {
              event.preventDefault();
              layersButton.current?.focus();
            }
          }}
          className={cn(layersExpanded && "max-md:!h-[94dvh]", "w-[350px] p-0 lg:w-[400px] lg:max-w-none lg:gap-0 lg:ease-survey lg:data-[state=open]:duration-200 max-md:inset-x-0 max-md:top-auto max-md:h-[78dvh] max-md:w-full max-md:max-w-none max-md:rounded-t-xl max-md:data-[state=open]:slide-in-from-bottom max-md:data-[state=open]:slide-in-from-left-0")}>
          <button className="absolute left-1/2 top-1 z-10 h-11 w-36 -translate-x-1/2 text-sm text-primary md:hidden"
            aria-expanded={layersExpanded} onClick={() => setLayersExpanded(!layersExpanded)}>
            {layersExpanded ? "Reduce panel" : "Expand panel"}
          </button>
          <SheetHeader className="sr-only lg:not-sr-only lg:shrink-0 lg:px-5 lg:py-4"><SheetTitle className="lg:text-lg">Map controls</SheetTitle></SheetHeader>
          <div className="fg-scrollbar h-full overflow-y-auto p-3 lg:min-h-0 lg:h-auto lg:overscroll-contain">
            <MapSidebarContent
              province={province} setProvince={setProvince}
              district={district} setDistrict={setDistrict}
              districts={districts}
              risk={risk} setRisk={setRisk}
              showAll={showAll} setShowAll={setShowAll}
              filteredFocusAreas={filteredFocusAreas}
              onFocusArea={(area) => {
                handleSelect({
                  id: area.id, name: area.name, province: area.province,
                  latitude: area.latitude, longitude: area.longitude,
                  demoRisk: area.demoRisk, demoScore: area.demoSusceptibility, source: "focus",
                });
                mapApiRef.current?.flyTo(area.latitude, area.longitude, 8);
                setSidebarOpen(false);
              }}
              onSearchSelect={(result) => { handleSearchSelect(result); setSidebarOpen(false); }}
              customMarkers={customMarkers}
              drawnShapes={drawnShapes}
              drawnCount={drawnShapes.length}
              onEditMarker={openEdit}
              onDeleteMarker={(id) => deleteCustomMarker(id)}
              onResetMarkers={() => { resetCustomMarkers(); clearDrawnShapes(); toast.success("Demo annotations reset"); }}
              onDeleteShape={deleteDrawnShape}
              onClearShapes={() => { clearDrawnShapes(); toast.success("Drawn shapes cleared"); }}
              onEnableLayer={(id) => setLayerVisibility(id, true)}
            />
          </div>
        </SheetContent>
      </Sheet>

      <CustomMarkerForm
        open={formOpen}
        onOpenChange={setFormOpen}
        coordinates={formCoords}
        initialMarker={editingMarker}
        onSave={handleSaveMarker}
      />
    </div>
  );
}

/* ------------------------------ Sidebar content ----------------------------- */
interface SidebarContentProps {
  province: string; setProvince: (v: string) => void;
  district: string; setDistrict: (v: string) => void;
  districts: string[];
  risk: string; setRisk: (v: string) => void;
  showAll: boolean; setShowAll: (v: boolean) => void;
  filteredFocusAreas: typeof FOCUS_AREAS;
  onFocusArea: (area: (typeof FOCUS_AREAS)[number]) => void;
  onSearchSelect: (result: SearchResult) => void;
  customMarkers: MapMarker[];
  drawnShapes: GeoJSONFeature[];
  drawnCount: number;
  onEditMarker: (marker: MapMarker) => void;
  onDeleteMarker: (id: string) => void;
  onResetMarkers: () => void;
  onDeleteShape: (id: string) => void;
  onClearShapes: () => void;
  onEnableLayer: (id: MapLayerId) => void;
}

function MapSidebarContent({
  province, setProvince, district, setDistrict, districts,
  risk, setRisk, showAll, setShowAll, filteredFocusAreas, onFocusArea, onSearchSelect,
  customMarkers, drawnShapes, drawnCount, onEditMarker, onDeleteMarker, onResetMarkers,
  onDeleteShape, onClearShapes, onEnableLayer,
}: SidebarContentProps) {
  const [markerQuery, setMarkerQuery] = useState("");
  const visibleMarkers = customMarkers.filter((m) => m.name.toLowerCase().includes(markerQuery.toLowerCase()));

  return (
    <div className="space-y-4 p-2 pt-9 lg:pt-1 lg:space-y-5">
      <MapLayerControl />
      <div>
        <div className="mb-2 flex items-center gap-2 text-[11px] font-medium text-muted-foreground lg:text-sm lg:text-foreground">
          <Search className="h-3.5 w-3.5" /> Search location
        </div>
        <LocationSearch onSelect={onSearchSelect} placeholder="Find a city…" compact showOnlineOption />
      </div>

      <div className="rounded-lg border border-border bg-surface-3 px-3 py-2.5">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-medium text-muted-foreground lg:text-sm lg:text-foreground">Illustrative risk bands</p>
          <span className="text-[10px] lg:text-xs text-muted-foreground">Demo</span>
        </div>
        <RiskLegend compact className="mt-2" />
      </div>

      <div className="space-y-3 rounded-lg border border-border bg-surface-3 p-3 max-md:grid max-md:grid-cols-2 max-md:gap-x-3 max-md:gap-y-3 max-md:space-y-0 max-[339px]:grid-cols-1">
        <div className="flex items-center justify-between max-md:col-span-2 max-[339px]:col-span-1">
          <p className="text-[11px] font-medium text-muted-foreground lg:text-sm lg:text-foreground">Filters</p>
          {!showAll && (
            <button type="button" className="text-[11px] font-medium text-primary hover:underline lg:text-sm" onClick={() => { setProvince(ALL_PROVINCES); setDistrict(ALL_DISTRICTS); setRisk(ALL_RISKS); }}>
              Reset
            </button>
          )}
        </div>

        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="filter-province" className="text-[11px] lg:text-[13px] text-muted-foreground">Province</Label>
          <Select value={province} onValueChange={(v) => { setProvince(v); setDistrict(ALL_DISTRICTS); setShowAll(false); }}>
            <SelectTrigger id="filter-province" className="h-8 text-xs lg:h-9 lg:text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_PROVINCES}>{ALL_PROVINCES}</SelectItem>
              {PROVINCES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="filter-district" className="text-[11px] lg:text-[13px] text-muted-foreground">District</Label>
          <Select value={district} onValueChange={(v) => { setDistrict(v); setShowAll(false); }}>
            <SelectTrigger id="filter-district" className="h-8 text-xs lg:h-9 lg:text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_DISTRICTS}>{ALL_DISTRICTS}</SelectItem>
              {districts.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div className="min-w-0 space-y-1.5 max-md:col-span-2 max-[339px]:col-span-1">
          <Label htmlFor="filter-risk" className="text-[11px] lg:text-[13px] text-muted-foreground">Demo risk level</Label>
          <Select value={risk} onValueChange={(v) => { setRisk(v); setShowAll(false); }}>
            <SelectTrigger id="filter-risk" className="h-8 text-xs lg:h-9 lg:text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_RISKS}>{ALL_RISKS}</SelectItem>
              {RISK_ORDER.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border bg-card px-2.5 py-2 text-[11px] lg:text-sm max-md:col-span-2 max-md:min-h-11 max-md:py-2.5 max-[339px]:col-span-1">
          <span>Show all focus areas</span>
          <Switch
            checked={showAll}
            onCheckedChange={(value) => {
              setShowAll(value);
              if (value) { setProvince(ALL_PROVINCES); setDistrict(ALL_DISTRICTS); setRisk(ALL_RISKS); onEnableLayer("focusAreas"); }
            }}
          />
        </label>
      </div>

      <div className="border-t border-border pt-5">

      </div>

      <div className="border-t border-border pt-5">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[11px] font-medium text-muted-foreground lg:text-sm lg:text-foreground">Focus areas ({filteredFocusAreas.length})</p>
        </div>
        {filteredFocusAreas.length > 0 ? (
          <div className="space-y-1">
            {filteredFocusAreas.map((area) => (
              <button
                key={area.id}
                type="button"
                onClick={() => onFocusArea(area)}
                className="flex w-full items-center gap-2 rounded-lg border border-transparent px-2 py-1.5 text-left transition-colors hover:border-border hover:bg-accent/60 max-md:min-h-11 max-md:py-2.5"
              >
                <span className="h-2 w-2 shrink-0 rounded-sm" style={{ backgroundColor: RISK_COLORS[area.demoRisk] }} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] lg:text-sm font-medium">{area.name}</span>
                  <span className="block truncate text-[10px] lg:text-xs text-muted-foreground">{area.province}</span>
                </span>
                <span className="shrink-0 text-[11px] lg:text-sm font-semibold tabular text-muted-foreground">{area.demoSusceptibility}</span>
              </button>
            ))}
          </div>
        ) : (
          <EmptyState icon={MapPin} title="No matching focus areas" description="Try a different province, district or risk level." className="py-8" />
        )}
      </div>

      <div className="border-t border-border pt-5">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[11px] font-medium text-muted-foreground lg:text-sm lg:text-foreground">My demo annotations</p>
          <span className="rounded-md border border-border bg-surface-3 px-1.5 py-0.5 text-[10px] font-medium">{customMarkers.length}</span>
        </div>
        <Input aria-label="Filter annotations" value={markerQuery} onChange={(e) => setMarkerQuery(e.target.value)} placeholder="Filter annotations" className="mb-2 h-8 text-xs lg:h-9 lg:text-sm" />
        {visibleMarkers.length > 0 ? (
          <div className="space-y-1.5">
            {visibleMarkers.map((marker) => (
              <div key={marker.id} className="flex items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-2 max-md:min-h-11 max-md:py-1.5">
                <span className="h-2 w-2 shrink-0 rounded-sm" style={{ backgroundColor: RISK_COLORS[marker.demoRisk] }} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] lg:text-sm font-medium">{marker.name}</p>
                  <p className="truncate text-[10px] lg:text-xs text-muted-foreground">{marker.category} · {marker.province}</p>
                </div>
                <button type="button" onClick={() => onEditMarker(marker)} className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground max-md:inline-flex max-md:h-11 max-md:w-11 max-md:items-center max-md:justify-center max-md:p-0" title="Edit marker" aria-label={`Edit marker ${marker.name}`}><Pencil className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={() => onDeleteMarker(marker.id)} className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive max-md:inline-flex max-md:h-11 max-md:w-11 max-md:items-center max-md:justify-center max-md:p-0" title="Delete marker" aria-label={`Delete marker ${marker.name}`}><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-lg border border-dashed border-border px-3 py-5 text-center text-[11px] lg:text-[13px] text-muted-foreground">
            No custom markers yet. Use “Add marker” then click the map.
          </p>
        )}
        <div className="mt-3 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] lg:text-[13px] text-muted-foreground">
            <span>Drawn shapes: <strong className="text-foreground">{drawnCount}</strong></span>
            {drawnCount > 0 && (
              <button type="button" onClick={onClearShapes} className="text-primary hover:underline max-md:inline-flex max-md:min-h-11 max-md:items-center max-md:px-1">
                Clear all
              </button>
            )}
          </div>
          {drawnShapes.map((shape) => (
            <div key={shape.id ?? String(shape.properties.label)} className="flex items-center justify-between rounded-lg border border-border bg-surface-3 px-2.5 py-1.5 text-[11px] max-md:min-h-11 max-md:py-2">
              <span className="truncate text-foreground">{String(shape.properties.label ?? "Demo annotation")}</span>
              <button type="button" onClick={() => shape.id && onDeleteShape(shape.id)} className="rounded-md p-0.5 text-muted-foreground transition-colors hover:text-destructive max-md:inline-flex max-md:h-11 max-md:w-11 max-md:shrink-0 max-md:items-center max-md:justify-center max-md:p-0" title="Delete shape" aria-label="Delete drawn shape">
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
        <Button variant="outline" size="sm" className="mt-3 w-full" onClick={onResetMarkers}>
          <RotateCcw className="h-3.5 w-3.5" /> Reset demo annotations
        </Button>
        <p className="mt-2 text-[10px] lg:text-xs leading-relaxed text-muted-foreground">
          Annotations are stored in your browser only and are never treated as official flood boundaries.
        </p>
      </div>
    </div>
  );
}
