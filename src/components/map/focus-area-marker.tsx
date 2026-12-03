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
    const label = variant === "focus" ? location.demoSusceptibility : "";
    return L.divIcon({
      className: "",
      html: `<div class="fg-marker fg-marker--${variant}${selected ? " fg-marker--selected" : ""}" style="background:${color}">${label}</div>`,
      iconSize: variant === "focus" ? [24, 24] : [16, 16],
      iconAnchor: variant === "focus" ? [12, 12] : [8, 8],
    });
  }, [location.demoRisk, location.demoSusceptibility, variant, selected]);

  return (
    <Marker
      position={[location.latitude, location.longitude]}
      icon={icon}
      eventHandlers={{ click: () => onClick(location) }}
      zIndexOffset={selected ? 1000 : 0}
    >
      <Popup>
        <div className="p-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[12px] font-semibold text-slate-100">{location.name}</p>
              <p className="mt-0.5 font-mono text-[9px] uppercase text-slate-500">{location.province}</p>
            </div>
            <RiskBadge risk={location.demoRisk} />
          </div>
          <div className="mt-2 grid grid-cols-2 gap-px bg-ops-700">
            <div className="bg-ops-800 p-2">
              <p className="fg-label">Demo score</p>
              <p className="mt-0.5 font-mono text-[12px] text-slate-100">{location.demoSusceptibility}/100</p>
            </div>
            <div className="bg-ops-800 p-2">
              <p className="fg-label">Demo buildings</p>
              <p className="mt-0.5 font-mono text-[12px] text-slate-100">{location.buildings.toLocaleString()}</p>
            </div>
          </div>
          <p className="mt-2 font-mono text-[9px] leading-relaxed text-slate-500">
            {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)} · demo value
          </p>
        </div>
      </Popup>
    </Marker>
  );
}
