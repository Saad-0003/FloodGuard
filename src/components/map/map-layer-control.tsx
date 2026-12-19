"use client";

import { Building2, CircleDot, Flame, Layers3, Map as MapIcon, MapPinned, Mountain, Users, Waves } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { IS_DEMO_MODE } from "@/lib/api";
import { useAppStore } from "@/lib/store/app-store";
import { cn } from "@/lib/utils";
import type { MapLayerId } from "@/lib/types";

interface LayerDefinition {
  id: MapLayerId;
  label: string;
  hint: string;
  icon: typeof Layers3;
}

const LAYERS: LayerDefinition[] = [
  { id: "tehsilAssessment", label: "Tehsil assessment (Level 1)", hint: IS_DEMO_MODE ? "Demo" : "Model", icon: MapIcon },
  { id: "susceptibility", label: "Susceptibility heatmap", hint: "Demo", icon: Flame },
  { id: "historicalExtent", label: "Historical flood extent", hint: "Demo", icon: Waves },
  { id: "rivers", label: "River network", hint: "Demo", icon: Mountain },
  { id: "focusAreas", label: "Focus areas", hint: "Demo", icon: MapPinned },
  { id: "customMarkers", label: "Custom markers", hint: "User", icon: CircleDot },
  { id: "population", label: "Population exposure", hint: "Demo", icon: Users },
  { id: "buildings", label: "Buildings", hint: "Demo", icon: Building2 },
  { id: "infrastructure", label: "Critical infrastructure", hint: "Demo", icon: Layers3 },
];

export function MapLayerControl({ className }: { className?: string }) {
  const { settings, setLayerVisibility, annotationsVisible, setAnnotationsVisible, customMarkers } = useAppStore();

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between border-b border-border pb-2">
        <p className="text-[11px] font-medium text-muted-foreground">Map layers</p>
        <Layers3 className="h-3.5 w-3.5 text-muted-foreground" />
      </div>

      <div className="space-y-0.5">
        {LAYERS.map((layer) => {
          const Icon = layer.icon;
          const checked = settings.layerVisibility[layer.id] && (layer.id !== "customMarkers" || annotationsVisible);
          return (
            <label key={layer.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1.5 transition-colors hover:bg-accent/60 max-sm:min-h-11 max-sm:px-2 max-sm:py-2.5">
              <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-foreground">{layer.label}</span>
              <span className="shrink-0 text-[10px] text-muted-foreground/80">{layer.hint}</span>
              <Switch
                checked={checked}
                onCheckedChange={(value) => {
                  if (layer.id === "customMarkers") setAnnotationsVisible(value);
                  setLayerVisibility(layer.id, value);
                }}
                aria-label={`Toggle ${layer.label}`}
                className="h-4 w-7 scale-90 max-sm:scale-100"
              />
            </label>
          );
        })}
      </div>

      <div className="flex items-center justify-between rounded-lg border border-border bg-surface-3 px-2.5 py-2 text-[10px] text-muted-foreground">
        <span>User annotations</span>
        <span className="font-semibold text-foreground" data-telemetry>{customMarkers.length}</span>
      </div>

      <p className="text-[10px] leading-relaxed text-muted-foreground">
        {IS_DEMO_MODE
          ? "All overlays are schematic demo shapes — not observed extents or model outputs."
          : "Tehsil layer colours tehsil centroids with Level 1 Decision Tree predictions (historical 2022–2025 observed frequency, whole-tehsil scope). Other overlays are schematic demo shapes."}
      </p>
    </div>
  );
}
