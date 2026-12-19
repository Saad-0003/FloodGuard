"use client";

import { useMemo } from "react";
import L from "leaflet";
import { Marker, Popup } from "react-leaflet";
import { RiskBadge } from "@/components/common/risk-badge";
import { RISK_COLORS } from "@/lib/utils";
import type { FocusArea, Location } from "@/lib/types";

interface FocusAreaMarkerProps {
  location: Location | FocusArea;
  variant?: "focus" | "city";
  selected?: boolean;
  onClick: (location: Location | FocusArea) => void;
}

export function FocusAreaMarker({ location, variant = "focus", selected = false, onClick }: FocusAreaMarkerProps) {
  const icon = useMemo(() => {
    const color = RISK_COLORS[location.demoRisk];
    const label = variant === "focus" ? location.demoSusceptibility : location.name.slice(0, 1).toUpperCase();
    return L.divIcon({
      className: "",
      html: `<div class="fg-marker fg-marker--${variant}${selected ? " fg-marker--selected" : ""}" style="background:${color}">${label}</div>`,
      iconSize: variant === "focus" ? [22, 22] : [16, 16],
      iconAnchor: variant === "focus" ? [11, 11] : [8, 8],
    });
  }, [location.demoRisk, location.demoSusceptibility, location.name, variant, selected]);

  return (
    <Marker
      position={[location.latitude, location.longitude]}
      icon={icon}
      eventHandlers={{ click: () => onClick(location) }}
      zIndexOffset={selected ? 1000 : 0}
    >
      <Popup>
        <div className="p-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[12px] font-semibold text-foreground">{location.name}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">{location.province}</p>
            </div>
            <RiskBadge risk={location.demoRisk} />
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border">
            <div className="bg-surface-2 p-2">
              <p className="text-[10px] text-muted-foreground">Demo score</p>
              <p className="mt-0.5 text-[12px] font-medium tabular text-foreground">{location.demoSusceptibility}/100</p>
            </div>
            <div className="bg-surface-2 p-2">
              <p className="text-[10px] text-muted-foreground">Demo buildings</p>
              <p className="mt-0.5 text-[12px] font-medium tabular text-foreground">{location.buildings.toLocaleString()}</p>
            </div>
          </div>
          <p className="mt-2 text-[10px] text-muted-foreground">
            {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)} · demo value
          </p>
        </div>
      </Popup>
    </Marker>
  );
}
