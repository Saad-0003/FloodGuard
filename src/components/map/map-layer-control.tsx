"use client";

import { Building2, CircleDot, Flame, Layers3, MapPinned, Mountain, Users, Waves } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { RiskLegend } from "@/components/common/risk-legend";
import { useAppStore } from "@/lib/store/app-store";
import { cn } from "@/lib/utils";
import type { MapLayerId } from "@/lib/types";

interface LayerDefinition {
  id: MapLayerId;
  label: string;
  hint: string;
  icon: typeof Layers3;
  accent: string;
}

const LAYERS: LayerDefinition[] = [
  { id: "susceptibility", label: "Susceptibility heatmap", hint: "DEMO", icon: Flame, accent: "bg-signal-orange" },
  { id: "historicalExtent", label: "Historical flood extent", hint: "DEMO", icon: Waves, accent: "bg-violet-400" },
  { id: "rivers", label: "River network", hint: "DEMO", icon: Mountain, accent: "bg-signal-blue" },
  { id: "focusAreas", label: "Focus areas", hint: "DEMO", icon: MapPinned, accent: "bg-signal-green" },
  { id: "customMarkers", label: "Custom markers", hint: "USER", icon: CircleDot, accent: "bg-brand-300" },
  { id: "population", label: "Population exposure", hint: "DEMO", icon: Users, accent: "bg-pink-500" },
  { id: "buildings", label: "Buildings", hint: "DEMO", icon: Building2, accent: "bg-signal-amber" },
  { id: "infrastructure", label: "Critical infrastructure", hint: "DEMO", icon: Layers3, accent: "bg-indigo-400" },
];

export function MapLayerControl({ className }: { className?: string }) {
  const { settings, setLayerVisibility, annotationsVisible, setAnnotationsVisible, customMarkers } = useAppStore();

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between border-b border-border pb-2">
        <p className="fg-label">Map layers</p>
        <Layers3 className="h-3 w-3 text-muted-foreground" />
      </div>

      <div className="space-y-0.5">
        {LAYERS.map((layer) => {
          const Icon = layer.icon;
          const checked = settings.layerVisibility[layer.id] && (layer.id !== "customMarkers" || annotationsVisible);
          return (
            <label key={layer.id} className="flex cursor-pointer items-center gap-2 rounded-sm px-1.5 py-1.5 transition-colors hover:bg-accent/60">
              <span className={cn("h-1.5 w-1.5 shrink-0", layer.accent)} />
              <Icon className="h-3 w-3 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-foreground">{layer.label}</span>
              <span className="shrink-0 font-mono text-[8px] uppercase text-muted-foreground/70">{layer.hint}</span>
              <Switch
                checked={checked}
                onCheckedChange={(value) => {
                  if (layer.id === "customMarkers") setAnnotationsVisible(value);
                  setLayerVisibility(layer.id, value);
                }}
                aria-label={`Toggle ${layer.label}`}
                className="h-4 w-7 scale-90"
              />
            </label>
          );
        })}
      </div>

      <div className="flex items-center justify-between border border-border bg-muted/30 px-2 py-1.5 font-mono text-[9px] text-muted-foreground">
        <span>USER ANNOTATIONS</span>
        <span className="text-foreground" data-telemetry>{customMarkers.length}</span>
      </div>

      <RiskLegend />
      <p className="font-mono text-[8px] leading-relaxed text-muted-foreground">
        OVERLAYS ARE SCHEMATIC DEMO SHAPES — NOT OBSERVED EXTENTS.
      </p>
    </div>
  );
}
