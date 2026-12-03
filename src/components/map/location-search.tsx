"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Globe2, Loader2, MapPin, Search, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { DEMO_LOCATIONS } from "@/data/locations";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useDebounce } from "@/lib/hooks/use-debounce";
import { cn } from "@/lib/utils";
import type { Province, SearchResult } from "@/lib/types";

interface LocationSearchProps {
  onSelect: (result: SearchResult) => void;
  placeholder?: string;
  className?: string;
  compact?: boolean;
  showOnlineOption?: boolean;
}

const PROVINCE_HINTS: Province[] = [
  "Sindh", "Punjab", "Khyber Pakhtunkhwa", "Balochistan", "Islamabad Capital Territory",
];

/** Local-first city search with an optional, low-volume Nominatim lookup. */
export function LocationSearch({
  onSelect,
  placeholder = "Search Pakistan cities…",
  className,
  compact = false,
  showOnlineOption = false,
}: LocationSearchProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [onlineEnabled, setOnlineEnabled] = useState(false);
  const [onlineResults, setOnlineResults] = useState<SearchResult[]>([]);
  const [onlineLoading, setOnlineLoading] = useState(false);
  const [onlineError, setOnlineError] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const debouncedQuery = useDebounce(query.trim(), 700);

  const localResults = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return DEMO_LOCATIONS.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.province.toLowerCase().includes(q) ||
        (l.district ?? "").toLowerCase().includes(q),
    )
      .slice(0, 6)
      .map((l) => ({
        id: l.id,
        name: l.name,
        province: l.province,
        district: l.district,
        latitude: l.latitude,
        longitude: l.longitude,
        source: "local" as const,
        demoRisk: l.demoRisk,
        demoSusceptibility: l.demoSusceptibility,
      }));
  }, [query]);

  // Only fires when the user explicitly enabled online lookup and paused typing.
  useEffect(() => {
    if (!onlineEnabled || debouncedQuery.length < 3 || localResults.length >= 3) {
      setOnlineResults([]);
      return;
    }

    const controller = new AbortController();
    let active = true;
    setOnlineLoading(true);
    setOnlineError(false);

    fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=pk&q=${encodeURIComponent(debouncedQuery)}`,
      { signal: controller.signal, headers: { "Accept-Language": "en" } },
    )
      .then((r) => {
        if (!r.ok) throw new Error("Lookup unavailable");
        return r.json() as Promise<Array<{ display_name: string; lat: string; lon: string }>>;
      })
      .then((rows) => {
        if (!active) return;
        setOnlineResults(
          rows.map((row, i) => {
            const parts = row.display_name.split(",").map((p) => p.trim());
            const province = PROVINCE_HINTS.find((p) => row.display_name.includes(p)) ?? "Punjab";
            return {
              id: `nominatim-${i}-${Math.round(Number(row.lat) * 1000)}`,
              name: parts[0] || "Search result",
              province,
              district: parts[1],
              latitude: Number(row.lat),
              longitude: Number(row.lon),
              source: "nominatim" as const,
            };
          }),
        );
      })
      .catch((error: unknown) => {
        if (!active || (error instanceof DOMException && error.name === "AbortError")) return;
        setOnlineError(true);
      })
      .finally(() => {
        if (active) setOnlineLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [debouncedQuery, onlineEnabled, localResults.length]);

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const results = [...localResults, ...onlineResults].slice(0, 8);

  function handlePick(result: SearchResult) {
    onSelect(result);
    setOpen(false);
    setQuery(result.name);
    toast.success(`${result.name} selected`, {
      description: "Demo marker placed on the map.",
    });
  }

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
        <Input
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); setOnlineError(false); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && results[0]) handlePick(results[0]);
            if (e.key === "Escape") setOpen(false);
          }}
          placeholder={placeholder}
          className={cn("border-ops-600 bg-ops-700/60 pl-8 font-mono text-[11px] text-slate-100 placeholder:text-slate-500 focus-visible:border-signal-green", compact ? "h-8" : "")}
          aria-label="Search locations"
        />
      </div>

      {open && query.trim().length > 0 && (
        <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-[1200] overflow-hidden rounded-sm border border-ops-600 bg-ops-800 shadow-float">
          <div className="flex items-center justify-between border-b border-ops-700 px-2.5 py-1.5">
            <span className="fg-label">Local city dataset</span>
            {showOnlineOption && (
              <label className="flex cursor-pointer items-center gap-1.5 font-mono text-[9px] uppercase tracking-tech text-slate-500">
                <Globe2 className="h-3 w-3" /> Web
                <Switch
                  checked={onlineEnabled}
                  onCheckedChange={setOnlineEnabled}
                  className="h-4 w-7 scale-90"
                  aria-label="Enable online lookup"
                />
              </label>
            )}
          </div>

          <div className="max-h-72 overflow-y-auto p-1.5">
            {results.length > 0 ? (
              results.map((result) => (
                <button
                  key={`${result.source}-${result.id}`}
                  type="button"
                  onClick={() => handlePick(result)}
                  className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left transition-colors hover:bg-ops-700"
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-signal-green" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11px] font-medium text-slate-100">{result.name}</div>
                    <div className="truncate font-mono text-[9px] text-slate-500">
                      {result.province}{result.district ? ` · ${result.district}` : ""}
                    </div>
                  </div>
                  {result.source === "local" ? (
                    <span className="shrink-0 rounded-sm bg-ops-700 px-1 py-0.5 font-mono text-[8px] uppercase text-slate-500">LOCAL</span>
                  ) : (
                    <span className="shrink-0 rounded-sm bg-signal-blue/15 px-1 py-0.5 font-mono text-[8px] uppercase text-signal-blue">OSM</span>
                  )}
                </button>
              ))
            ) : (
              <div className="px-3 py-4 text-center font-mono text-[10px] text-slate-500">
                {onlineLoading ? (
                  <span className="inline-flex items-center gap-2"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Searching…</span>
                ) : (
                  "No local city matches. Try Karachi, Lahore, Sukkur or Quetta."
                )}
              </div>
            )}
            {onlineError && (
              <div className="mx-1 mb-1 flex items-center gap-2 rounded-sm border border-signal-amber/30 bg-signal-amber/10 px-2 py-1.5 font-mono text-[9px] text-signal-amber">
                <WifiOff className="h-3 w-3 shrink-0" /> Online lookup unavailable — local cities still work.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
