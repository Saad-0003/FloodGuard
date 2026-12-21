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
  desktopLabel?: string;
  hint: string;
  icon: typeof Layers3;
}

const LAYERS: LayerDefinition[] = [
  { id: "tehsilAssessment", label: "Tehsil assessment (Level 1)", desktopLabel: "Tehsil assessment", hint: IS_DEMO_MODE ? "Demo" : "Model", icon: MapIcon },
  { id: "susceptibility", label: "Susceptibility heatmap", hint: "Demo", icon: Flame },
  { id: "historicalExtent", label: "Historical flood extent", hint: "Demo", icon: Waves },
  { id: "rivers", label: "River network", hint: "Demo", icon: Mountain },
  { id: "focusAreas", label: "Focus areas", desktopLabel: "Demo locations", hint: "Demo", icon: MapPinned },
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
        <p className="text-[13px] font-medium text-muted-foreground lg:text-sm lg:text-foreground">Map layers</p>
        <Layers3 className="h-3.5 w-3.5 text-muted-foreground" />
      </div>

      <div className="space-y-0.5">
        {LAYERS.map((layer) => {
          const Icon = layer.icon;
          const checked = settings.layerVisibility[layer.id] && (layer.id !== "customMarkers" || annotationsVisible);
          return (
            <label key={layer.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1.5 transition-colors hover:bg-accent/60 max-md:min-h-11 max-md:px-2 max-md:py-2.5 lg:min-h-10 lg:gap-3 lg:focus-within:bg-accent/60">
              <Icon className={cn("h-3.5 w-3.5 shrink-0 text-muted-foreground lg:size-4", checked && "lg:text-primary")} />
              <span id={`layer-label-${layer.id}`} className="min-w-0 flex-1 truncate text-[13px] font-medium text-foreground lg:text-sm">
                {layer.desktopLabel ? (
                  <>
                    <span className="sr-only">Toggle </span>
                    <span className="lg:hidden">{layer.label}</span>
                    <span className="hidden lg:inline">{layer.desktopLabel}</span>
                  </>
                ) : layer.label}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground/80 lg:text-muted-foreground">{layer.hint}</span>
              <Switch
                checked={checked}
                onCheckedChange={(value) => {
                  if (layer.id === "customMarkers") setAnnotationsVisible(value);
                  setLayerVisibility(layer.id, value);
                }}
                aria-label={`Toggle ${layer.label}`}
                aria-labelledby={layer.desktopLabel ? `layer-label-${layer.id}` : undefined}
                className="h-4 w-7 scale-90 max-md:scale-100 lg:h-5 lg:w-9 lg:scale-100"
              />
            </label>
          );
        })}
      </div>

      <div className="flex items-center justify-between rounded-lg border border-border bg-surface-3 px-2.5 py-2 text-xs text-muted-foreground">
        <span>User annotations</span>
        <span className="font-semibold text-foreground" data-telemetry>{customMarkers.length}</span>
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        {IS_DEMO_MODE
          ? "All overlays are schematic demo shapes — not observed extents or model outputs."
          : "Each ring counts tehsils. Orange shows the higher-frequency share and green shows the lower share. Zoom in for whole-tehsil assessments from 2022–2025. Other geographic overlays are illustrative."}
      </p>
    </div>
  );
}
