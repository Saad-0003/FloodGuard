"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Globe2, Loader2, MapPin, Search, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { DEMO_LOCATIONS } from "@/data/locations";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { NOMINATIM_SEARCH_URL, NOMINATIM_TIMEOUT_MS } from "@/lib/env";
import { useDebounce } from "@/lib/hooks/use-debounce";
import { cn } from "@/lib/utils";
import type { Province, SearchResult } from "@/lib/types";

interface LocationSearchProps {
  onSelect: (result: SearchResult) => void;
  placeholder?: string;
  className?: string;
  compact?: boolean;
  showOnlineOption?: boolean;
  headerSearch?: boolean;
}

const PROVINCE_HINTS: Array<[RegExp, Province]> = [
  [/islamabad/i, "Islamabad Capital Territory"],
  [/sindh/i, "Sindh"],
  [/punjab/i, "Punjab"],
  [/khyber|pakhtunkhwa|nwfp|north[-\s]?west frontier/i, "Khyber Pakhtunkhwa"],
  [/baloch|baluch/i, "Balochistan"],
  [/azad|kashmir|\bajk\b/i, "Azad Jammu & Kashmir"],
  [/gilgit|baltistan/i, "Gilgit-Baltistan"],
];

function provinceFromText(text: string): Province | undefined {
  for (const [pattern, province] of PROVINCE_HINTS) {
    if (pattern.test(text)) return province;
  }
  return undefined;
}

/** Approximate regional boxes used only when Nominatim returns no recognizable province name. */
function provinceFromCoords(latitude: number, longitude: number): Province | undefined {
  const inBox = (minLat: number, maxLat: number, minLng: number, maxLng: number) =>
    latitude >= minLat && latitude <= maxLat && longitude >= minLng && longitude <= maxLng;
  if (inBox(33.3, 33.9, 72.6, 73.5)) return "Islamabad Capital Territory";
  if (inBox(32.5, 35.2, 73.2, 75.6)) return "Azad Jammu & Kashmir";
  if (inBox(34.5, 37.5, 71.5, 78.0)) return "Gilgit-Baltistan";
  if (inBox(31.0, 37.1, 69.0, 74.6)) return "Khyber Pakhtunkhwa";
  if (inBox(27.5, 34.6, 69.4, 75.6)) return "Punjab";
  if (inBox(23.4, 28.6, 66.4, 71.6)) return "Sindh";
  if (inBox(23.4, 32.3, 60.0, 70.9)) return "Balochistan";
  return undefined;
}

/** Local-first city search with an optional, low-volume Nominatim lookup. */
export function LocationSearch({
  onSelect,
  placeholder = "Search Pakistan cities…",
  className,
  compact = false,
  showOnlineOption = false,
  headerSearch = false,
}: LocationSearchProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [onlineEnabled, setOnlineEnabled] = useState(false);
  const [onlineResults, setOnlineResults] = useState<SearchResult[]>([]);
  const [onlineLoading, setOnlineLoading] = useState(false);
  const [onlineError, setOnlineError] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [desktopHeader, setDesktopHeader] = useState(false);
  const debouncedQuery = useDebounce(query.trim(), 700);

  useEffect(() => {
    if (!headerSearch) return;
    const wide = window.matchMedia("(min-width: 1024px)");
    const sync = () => setDesktopHeader(wide.matches);
    sync();
    wide.addEventListener("change", sync);
    return () => wide.removeEventListener("change", sync);
  }, [headerSearch]);

  useEffect(() => {
    if (!desktopHeader) return;
    function focusSearch(event: KeyboardEvent) {
      // Leave the browser's Ctrl/Cmd+K and unmodified typing alone.
      if (event.code !== "KeyK" || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          event.defaultPrevented || event.isComposing || document.querySelector('[role="dialog"], [role="listbox"], [role="menu"]')) return;
      event.preventDefault();
      inputRef.current?.focus();
      inputRef.current?.select();
      setOpen(true);
    }
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, [desktopHeader]);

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
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, NOMINATIM_TIMEOUT_MS);
    setOnlineLoading(true);
    setOnlineError(false);

    const querySeparator = NOMINATIM_SEARCH_URL.includes("?") ? "&" : "?";
    fetch(
      `${NOMINATIM_SEARCH_URL}${querySeparator}format=jsonv2&addressdetails=1&limit=5&countrycodes=pk&q=${encodeURIComponent(debouncedQuery)}`,
      { signal: controller.signal, headers: { "Accept-Language": "en" } },
    )
      .then((r) => {
        if (!r.ok) throw new Error("Lookup unavailable");
        return r.json() as Promise<Array<{
          name?: string;
          display_name: string;
          lat: string;
          lon: string;
          address?: Record<string, string>;
        }>>;
      })
      .then((rows) => {
        if (!active) return;
        setOnlineResults(
          rows.map((row, i) => {
            const latitude = Number(row.lat);
            const longitude = Number(row.lon);
            const parts = row.display_name.split(",").map((p) => p.trim());
            const address = row.address ?? {};
            const addressText = [
              address.state,
              address.province,
              address.region,
              address.county,
              row.display_name,
            ]
              .filter(Boolean)
              .join(", ");
            const province =
              provinceFromText(addressText) ??
              provinceFromCoords(latitude, longitude) ??
              "Punjab";
            return {
              id: `nominatim-${i}-${Math.round(latitude * 1000)}`,
              name: row.name || parts[0] || "Search result",
              province,
              district: address.county || address.city || address.town || parts[1],
              latitude,
              longitude,
              source: "nominatim" as const,
            };
          }),
        );
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (timedOut) {
          setOnlineError(true);
          return;
        }
        if (error instanceof DOMException && error.name === "AbortError") return;
        setOnlineError(true);
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
        if (active) setOnlineLoading(false);
      });

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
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
      description:
        result.source === "nominatim"
          ? "OpenStreetMap result placed on the map — demo risk label only, not a model assessment."
          : "Demo marker placed on the map.",
    });
  }

  return (
    <div
      ref={containerRef}
      className={cn("relative", className)}
      onBlur={desktopHeader ? (event) => {
        // Safari can report a null target when clicking a result. Outside
        // pointer events are already covered by handleClick.
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      } : undefined}
      onKeyDown={desktopHeader ? (event) => {
        if (event.key === "Escape" && open) {
          inputRef.current?.focus();
          setOpen(false);
          return;
        }
        if (!open || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;
        const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("[data-location-result]"));
        if (!buttons.length) return;
        event.preventDefault();
        const current = buttons.indexOf(event.target as HTMLButtonElement);
        const next = event.key === "ArrowDown" ? current + 1 : current < 0 ? buttons.length - 1 : current - 1;
        (buttons[next] ?? inputRef.current)?.focus();
      } : undefined}
    >
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={inputRef}
          aria-keyshortcuts={desktopHeader ? "Alt+K" : undefined}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); setOnlineError(false); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && results[0] && (!desktopHeader || open)) handlePick(results[0]);
            if (e.key === "Escape") setOpen(false);
          }}
          placeholder={placeholder}
          className={cn("border-line-strong bg-surface-2 pl-8 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-ring", compact && "h-9", headerSearch && "lg:pr-16 lg:hover:border-primary/60 lg:focus-visible:border-ring")}
          aria-label={desktopHeader ? "Search locations on Risk Map" : "Search locations"}
        />
        {desktopHeader && !query && (
          <kbd aria-hidden className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-border bg-surface-1 px-1.5 py-0.5 font-sans text-xs text-muted-foreground">Alt K</kbd>
        )}
      </div>

      {open && query.trim().length > 0 && (
        <div className={cn("absolute left-0 right-0 top-[calc(100%+6px)] z-[1200] overflow-hidden rounded-xl border border-border bg-popover shadow-float", desktopHeader && "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1 duration-150")}>
          <div className="flex items-center justify-between border-b border-border px-3 py-2 max-md:px-2.5">
            <span className={cn("text-[11px] font-medium text-muted-foreground", desktopHeader && "text-xs")}>{desktopHeader ? "Open on Risk Map" : "Local city dataset"}</span>
            {showOnlineOption && (
              <label className="flex cursor-pointer items-center gap-1.5 text-[10px] text-muted-foreground max-md:min-h-11 max-md:gap-2 max-md:px-1 max-md:text-[12px]">
                <Globe2 className="h-3 w-3" /> Web
                <Switch
                  checked={onlineEnabled}
                  onCheckedChange={setOnlineEnabled}
                  className="h-4 w-7 scale-90 max-md:scale-100"
                  aria-label="Enable online lookup"
                />
              </label>
            )}
          </div>

          <div className="max-h-72 overflow-y-auto p-1.5 max-md:max-h-[min(18rem,45dvh)]">
            {results.length > 0 ? (
              results.map((result) => (
                <button
                  key={`${result.source}-${result.id}`}
                  data-location-result={desktopHeader || undefined}
                  type="button"
                  onClick={() => handlePick(result)}
                  className={cn("flex w-full items-center gap-2 rounded-md px-2 py-2 text-left transition-colors duration-150 hover:bg-surface-3 max-md:min-h-11 max-md:px-2.5 max-md:py-2.5", desktopHeader && "gap-3 px-3 focus-visible:bg-primary/10 focus-visible:outline-offset-[-2px] [&>span]:text-xs")}
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    <div className={cn("truncate text-[12px] font-medium text-foreground", desktopHeader && "text-sm")}>{result.name}</div>
                    <div className={cn("truncate text-[11px] text-muted-foreground", desktopHeader && "text-xs")}>
                      {result.province}{result.district ? ` · ${result.district}` : ""}
                    </div>
                  </div>
                  {result.source === "local" ? (
                    <span className="shrink-0 rounded-md bg-surface-3 px-1.5 py-0.5 text-[9px] font-medium text-muted-foreground">Local</span>
                  ) : (
                    <span className="shrink-0 rounded-md bg-primary/15 px-1.5 py-0.5 text-[9px] font-medium text-primary">OSM</span>
                  )}
                </button>
              ))
            ) : (
              <div className="px-3 py-4 text-center text-[11px] text-muted-foreground">
                {onlineLoading ? (
                  <span className="inline-flex items-center gap-2"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Searching…</span>
                ) : (
                  "No local city matches. Try Karachi, Lahore, Sukkur or Quetta."
                )}
              </div>
            )}
            {onlineError && (
              <div className="mx-1 mb-1 flex items-center gap-2 rounded-md border border-border bg-surface-3 px-2 py-1.5 text-[10px] text-muted-foreground">
                <WifiOff className="h-3 w-3 shrink-0" /> Online lookup unavailable — local cities still work.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
