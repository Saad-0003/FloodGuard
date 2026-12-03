"use client";

import { useState } from "react";
import { MoveHorizontal } from "lucide-react";
import type { HistoricalEvent } from "@/lib/types";

function SchematicMap({ highlight, color }: { highlight: boolean; color: string }) {
  return (
    <svg viewBox="0 0 800 400" className="h-full w-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Schematic sample map view">
      <rect width="800" height="400" fill="#0d151b" />
      <g opacity="0.5" stroke="#3a4b57" fill="none" strokeWidth="1.5">
        <path d="M60 40 L300 30 L360 130 L250 210 L80 180 Z" />
        <path d="M360 130 L620 40 L760 110 L700 250 L470 270 L250 210 Z" />
        <path d="M250 210 L470 270 L430 370 L120 350 Z" />
      </g>
      <path d="M390 20 C360 90 420 130 400 190 C380 250 430 300 410 390" stroke="#4b93b8" strokeWidth="9" fill="none" opacity="0.75" />
      <path d="M600 30 C560 110 590 170 545 230 C510 280 540 330 520 390" stroke="#6fa9c9" strokeWidth="6" fill="none" opacity="0.6" />
      {highlight && (
        <>
          <path d="M300 120 C380 100 460 140 470 220 C480 300 430 350 350 340 C280 330 260 250 280 180 Z" fill={color} opacity="0.34" stroke={color} strokeWidth="3" strokeDasharray="9 6" />
          <path d="M520 190 C580 170 640 200 650 260 C660 320 600 350 550 330 C500 310 490 240 520 190 Z" fill={color} opacity="0.22" stroke={color} strokeWidth="2" strokeDasharray="7 6" />
        </>
      )}
      {[[190, 150], [330, 250], [560, 140], [620, 300], [250, 330]].map(([cx, cy], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r="6" fill={highlight ? color : "#7b8c98"} stroke="#0d151b" strokeWidth="2" />
        </g>
      ))}
      <text x="20" y="385" fontSize="15" fill="#7b8c98" fontFamily="sans-serif">Schematic demo view · not satellite imagery</text>
    </svg>
  );
}

export function BeforeAfterCompare({ event }: { event: HistoricalEvent }) {
  const [position, setPosition] = useState(50);

  return (
    <div className="space-y-3">
      <div className="relative aspect-[16/8] w-full overflow-hidden rounded-xl border border-border bg-surface-3">
        <SchematicMap highlight={false} color="hsl(var(--primary))" />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}>
          <SchematicMap highlight color="hsl(var(--primary))" />
        </div>

        <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-foreground/80 shadow-[0_0_0_1px_rgba(0,0,0,0.4)]" style={{ left: `${position}%` }}>
          <div className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-line-strong bg-surface-2 text-foreground shadow-md">
            <MoveHorizontal className="h-4 w-4" />
          </div>
        </div>

        <span className="pointer-events-none absolute left-3 top-3 rounded-md border border-border bg-surface-2/90 px-2 py-1 text-[10px] font-medium text-foreground backdrop-blur-sm">{event.beforeImageLabel}</span>
        <span className="pointer-events-none absolute right-3 top-3 rounded-md border border-border bg-surface-2/90 px-2 py-1 text-[10px] font-medium text-foreground backdrop-blur-sm">{event.afterImageLabel}</span>

        <input
          type="range"
          min={0}
          max={100}
          value={position}
          onChange={(e) => setPosition(Number(e.target.value))}
          aria-label="Before and after comparison slider"
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>Before (sample)</span>
        <span className="font-medium text-foreground">Slide to compare · {position}%</span>
        <span>After (illustrative extent)</span>
      </div>
    </div>
  );
}
