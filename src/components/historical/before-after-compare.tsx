"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import {
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  ScaleControl,
  TileLayer,
  Tooltip,
  useMap,
} from "react-leaflet";
import { MoveHorizontal, Waves, WifiOff } from "lucide-react";
import { getEventMapCenter, getEventMapPoints, getEventMapZoom } from "@/lib/historical-map";
import { getEventRiverFlows, getFlowArrows } from "@/lib/historical-river-flows";
import { cn } from "@/lib/utils";
import type { HistoricalEvent } from "@/lib/types";

const ESRI_SATELLITE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const ESRI_ATTRIBUTION =
  'Tiles &copy; <a href="https://www.esri.com/" target="_blank" rel="noreferrer">Esri</a> &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community';
const OSM_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors';

type CompareMode = "compare" | "satellite" | "street";

const MODES: Array<{ id: CompareMode; label: string }> = [
  { id: "compare", label: "Compare" },
  { id: "satellite", label: "Satellite" },
  { id: "street", label: "Street" },
];

function createFlowArrowIcon(bearing: number): L.DivIcon {
  return L.divIcon({
    className: "fg-river-arrow",
    html: `<svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true" style="transform: rotate(${bearing.toFixed(1)}deg)"><path d="M7 1.2 12.4 12.4 7 9.6 1.6 12.4Z" fill="#38bdf8" stroke="#0b1220" stroke-width="0.9" stroke-linejoin="round"/></svg>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}

/** Keep Leaflet measured when the card or sidebar resizes. */
function MapResizeBridge() {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    const raf = window.requestAnimationFrame(() => map.invalidateSize());
    if (typeof ResizeObserver === "undefined") {
      return () => window.cancelAnimationFrame(raf);
    }
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(container);
    return () => {
      window.cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [map]);

  return null;
}

function MapFocus({ event }: { event: HistoricalEvent }) {
  const map = useMap();

  useEffect(() => {
    const center = getEventMapCenter(event);
    map.flyTo(center, getEventMapZoom(event), { duration: 0.6 });
  }, [event, map]);

  return null;
}

function LayerClipper({
  layer,
  position,
  mode,
  ready,
}: {
  layer: L.TileLayer | null;
  position: number;
  mode: CompareMode;
  ready: boolean;
}) {
  useEffect(() => {
    const container = layer?.getContainer();
    if (!container) return;
    if (mode === "compare") {
      // Street layer sits above the satellite layer; keep only the right slice.
      container.style.clipPath = `inset(0 0 0 ${position}%)`;
    } else if (mode === "street") {
      container.style.clipPath = "none";
    } else {
      container.style.clipPath = "inset(0 0 0 100%)";
    }
  }, [layer, mode, position, ready]);

  return null;
}

export function BeforeAfterCompare({
  event,
  isArchive = false,
}: {
  event: HistoricalEvent;
  isArchive?: boolean;
}) {
  const [position, setPosition] = useState(50);
  const [mode, setMode] = useState<CompareMode>("compare");
  const [showFlows, setShowFlows] = useState(true);
  const [online, setOnline] = useState(true);
  const [tileErrors, setTileErrors] = useState(0);
  const [streetReady, setStreetReady] = useState(false);
  const streetLayerRef = useRef<L.TileLayer | null>(null);

  const center = useMemo(() => getEventMapCenter(event), [event]);
  const zoom = useMemo(() => getEventMapZoom(event), [event]);
  const points = useMemo(() => getEventMapPoints(event), [event]);
  const flows = useMemo(() => getEventRiverFlows(event), [event]);
  const flowArrows = useMemo(
    () =>
      flows
        .flatMap((flow) => getFlowArrows(flow))
        .map((arrow) => ({ ...arrow, icon: createFlowArrowIcon(arrow.bearing) })),
    [flows],
  );
  const markerColor = event.color || "#6FA9C9";

  useEffect(() => {
    const syncOnline = () => setOnline(navigator.onLine);
    syncOnline();
    window.addEventListener("online", syncOnline);
    window.addEventListener("offline", syncOnline);
    return () => {
      window.removeEventListener("online", syncOnline);
      window.removeEventListener("offline", syncOnline);
    };
  }, []);

  useEffect(() => {
    setPosition(50);
    setTileErrors(0);
  }, [event.id]);

  useEffect(() => {
    setTileErrors(0);
  }, [mode]);

  const handleTileError = useCallback(() => {
    setTileErrors((count) => count + 1);
  }, []);

  const showTileNotice = !online || tileErrors >= 3;

  return (
    <div className="space-y-3">
      <div className="relative h-[340px] w-full overflow-hidden rounded-xl border border-border bg-surface-3 sm:h-[430px]">
        <MapContainer
          center={center}
          zoom={zoom}
          minZoom={4}
          maxZoom={18}
          zoomControl={false}
          scrollWheelZoom={false}
          className="h-full w-full"
        >
          <TileLayer
            url={ESRI_SATELLITE_URL}
            attribution={ESRI_ATTRIBUTION}
            maxZoom={18}
            maxNativeZoom={18}
            detectRetina={false}
            eventHandlers={{ tileerror: handleTileError }}
          />

          {mode !== "satellite" && (
            <TileLayer
              url={OSM_URL}
              attribution={OSM_ATTRIBUTION}
              maxZoom={19}
              detectRetina={false}
              eventHandlers={{
                add: (layerEvent) => {
                  streetLayerRef.current = layerEvent.target as L.TileLayer;
                  setStreetReady(true);
                },
                remove: () => {
                  streetLayerRef.current = null;
                  setStreetReady(false);
                },
                tileerror: handleTileError,
              }}
            />
          )}

          <LayerClipper layer={streetLayerRef.current} position={position} mode={mode} ready={streetReady} />
          <MapFocus event={event} />
          <MapResizeBridge />
          <ScaleControl position="bottomleft" metric imperial={false} />

          {showFlows &&
            flows.map((flow) => (
              <Polyline
                key={`${event.id}-${flow.id}-halo`}
                positions={flow.path}
                interactive={false}
                pathOptions={{ color: "#38bdf8", weight: 6, opacity: 0.18, lineCap: "round", lineJoin: "round" }}
              />
            ))}
          {showFlows &&
            flows.map((flow) => (
              <Polyline
                key={`${event.id}-${flow.id}-flow`}
                positions={flow.path}
                ref={(layer) => {
                  const element = layer?.getElement();
                  if (element && !element.classList.contains("fg-river-flow")) {
                    element.classList.add("fg-river-flow");
                  }
                }}
                pathOptions={{
                  color: "#3b82f6",
                  weight: 2.5,
                  opacity: 0.95,
                  dashArray: "10 8",
                  lineCap: "round",
                  lineJoin: "round",
                  className: "fg-river-flow",
                }}
              >
                <Tooltip sticky opacity={0.95} className="fg-tooltip">
                  {flow.name} · upstream → downstream
                </Tooltip>
              </Polyline>
            ))}
          {showFlows &&
            flowArrows.map((arrow) => (
              <Marker
                key={`${event.id}-${arrow.id}`}
                position={[arrow.latitude, arrow.longitude]}
                icon={arrow.icon}
                interactive={false}
                keyboard={false}
              />
            ))}

          {points.map((point) => (
            <CircleMarker
              key={point.id}
              center={[point.latitude, point.longitude]}
              radius={point.primary ? 8 : 5}
              pathOptions={{
                color: "#ffffff",
                weight: 2,
                fillColor: markerColor,
                fillOpacity: 1,
              }}
            >
              <Popup>
                <div className="p-2.5 text-xs">
                  <p className="font-semibold text-foreground">{point.name}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {isArchive ? "Archive location" : "Sample event location"} · {event.year}
                  </p>
                </div>
              </Popup>
              {!point.primary && (
                <Tooltip direction="top" opacity={0.92} className="fg-tooltip">
                  {point.name}
                </Tooltip>
              )}
            </CircleMarker>
          ))}
        </MapContainer>

        {mode !== "street" && (
          <span className="pointer-events-none absolute left-3 top-3 z-[900] rounded-md border border-border bg-surface-2/90 px-2 py-1 text-[10px] font-medium text-foreground shadow-float backdrop-blur-sm">
            Satellite · Esri World Imagery
          </span>
        )}
        {mode !== "satellite" && (
          <span className="pointer-events-none absolute right-3 top-3 z-[900] rounded-md border border-border bg-surface-2/90 px-2 py-1 text-[10px] font-medium text-foreground shadow-float backdrop-blur-sm">
            Street · OpenStreetMap
          </span>
        )}

        {showTileNotice && (
          <div
            role="status"
            className="pointer-events-none absolute bottom-3 left-1/2 z-[900] flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-1.5 rounded-md border border-border bg-surface-2/95 px-2.5 py-1.5 text-[10px] font-medium text-muted-foreground shadow-float backdrop-blur-sm"
          >
            <WifiOff className="h-3 w-3 shrink-0 text-primary" />
            <span className="truncate">Map tiles unavailable offline — frame kept.</span>
          </div>
        )}

        {mode === "compare" && (
          <>
            <div
              className="pointer-events-none absolute inset-y-0 z-[850] w-0.5 bg-foreground/80 shadow-[0_0_0_1px_rgba(0,0,0,0.4)]"
              style={{ left: `${position}%` }}
            >
              <div className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-line-strong bg-surface-2 text-foreground shadow-md">
                <MoveHorizontal className="h-4 w-4" />
              </div>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={position}
              onChange={(rangeEvent) => setPosition(Number(rangeEvent.target.value))}
              aria-label="Satellite and OpenStreetMap comparison slider"
              className="absolute inset-0 z-[860] h-full w-full cursor-ew-resize opacity-0"
            />
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span className="font-medium text-foreground">
          {isArchive ? "Archive event markers" : "Sample event markers"}
          <span className="font-normal text-muted-foreground">
            {" "}· {points.length} shown
            {showFlows && flows.length > 0 ? ` · ${flows.length} river ${flows.length === 1 ? "flow" : "flows"}` : ""}
          </span>
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex overflow-hidden rounded-lg border border-line-strong bg-surface-2 p-0.5">
            {MODES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                aria-pressed={mode === item.id}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  mode === item.id
                    ? "bg-primary/15 text-primary"
                    : "text-muted-foreground hover:bg-surface-3 hover:text-foreground",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowFlows((visible) => !visible)}
            aria-pressed={showFlows}
            title="Show upstream-to-downstream river flow paths"
            className={cn(
              "inline-flex items-center gap-1 rounded-lg border border-line-strong px-2.5 py-1 text-[11px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              showFlows
                ? "bg-primary/15 text-primary"
                : "bg-surface-2 text-muted-foreground hover:bg-surface-3 hover:text-foreground",
            )}
          >
            <Waves className="h-3 w-3" />
            River flow
          </button>
        </div>
        <span>
          {mode === "compare"
            ? `Slide to compare · ${position}%`
            : mode === "satellite"
              ? "Satellite basemap"
              : "OpenStreetMap basemap"}
        </span>
      </div>
    </div>
  );
}
