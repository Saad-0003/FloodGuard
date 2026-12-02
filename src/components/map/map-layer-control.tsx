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
  { id: "susceptibility", label: "Susceptibility heatmap", hint: "DEMO", icon: Flame, accent: "bg-orange-500" },
  { id: "historicalExtent", label: "Historical flood extent", hint: "DEMO", icon: Waves, accent: "bg-violet-500" },
  { id: "rivers", label: "River network", hint: "DEMO", icon: Mountain, accent: "bg-sky-500" },
  { id: "focusAreas", label: "Focus areas", hint: "DEMO", icon: MapPinned, accent: "bg-emerald-500" },
  { id: "customMarkers", label: "Custom markers", hint: "USER", icon: CircleDot, accent: "bg-brand-600" },
  { id: "population", label: "Population exposure", hint: "DEMO", icon: Users, accent: "bg-pink-600" },
  { id: "buildings", label: "Buildings", hint: "DEMO", icon: Building2, accent: "bg-amber-600" },
  { id: "infrastructure", label: "Critical infrastructure", hint: "DEMO", icon: Layers3, accent: "bg-indigo-600" },
];

export function MapLayerControl({ className }: { className?: string }) {
  const { settings, setLayerVisibility, annotationsVisible, setAnnotationsVisible, customMarkers } = useAppStore();

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Map layers</p>
        <Layers3 className="h-3.5 w-3.5 text-muted-foreground" />
      </div>

      <div className="space-y-1">
        {LAYERS.map((layer) => {
          const Icon = layer.icon;
          const checked = settings.layerVisibility[layer.id] && (layer.id !== "customMarkers" || annotationsVisible);
          return (
            <label
              key={layer.id}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-accent/70"
            >
              <span className={cn("h-2 w-2 shrink-0 rounded-full", layer.accent)} />
              <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate text-xs font-medium text-foreground">{layer.label}</span>
              <span className="shrink-0 text-[9px] font-semibold tracking-wide text-muted-foreground/70">{layer.hint}</span>
              <Switch
                checked={checked}
                onCheckedChange={(value) => {
                  if (layer.id === "customMarkers") setAnnotationsVisible(value);
                  setLayerVisibility(layer.id, value);
                }}
                aria-label={`Toggle ${layer.label}`}
                className="scale-90"
              />
            </label>
          );
        })}
      </div>

      <div className="rounded-lg border border-border bg-muted/40 p-3">
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>User-created annotations</span>
          <span className="font-semibold text-foreground">{customMarkers.length}</span>
        </div>
      </div>

      <RiskLegend />
      <p className="text-[10px] leading-relaxed text-muted-foreground">
        All overlays are locally authored schematic shapes for demonstration. They are not observed flood boundaries.
      </p>
    </div>
  );
}
