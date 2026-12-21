"use client";

import { useState } from "react";
import { ChevronDown, Database, ExternalLink, Info, Layers, Map, Monitor, RotateCcw, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Logo } from "@/components/brand/logo";
import { DEMO_LOCATIONS } from "@/data/locations";
import {
  FEATURE_IMPORTANCES, FLOOD_CLASS_LABELS, MODEL_ATTRIBUTION, MODEL_INFO, MODEL_LIMITATIONS,
  MODEL_METRICS_NOTE, MODEL_TEST_METRICS, REMAINING_FEATURES_NOTE, getFeatureMeta,
} from "@/data/modelInfo";
import { MAP_STYLE_LABELS } from "@/lib/map-config";
import { DEFAULT_MAP_SETTINGS, useAppStore, type ThemePreference } from "@/lib/store/app-store";
import type { MapLayerId, MapStyle } from "@/lib/types";
import { cn } from "@/lib/utils";

const SECTIONS = [
  { id: "settings-map", label: "Map preferences", icon: Map },
  { id: "settings-layers", label: "Layer visibility", icon: Layers },
  { id: "settings-theme", label: "Appearance", icon: Monitor },
  { id: "settings-data", label: "Local demo data", icon: Trash2 },
  { id: "settings-about", label: "About FloodGuard AI", icon: Info },
];

const LAYER_LABELS: Array<{ id: MapLayerId; label: string }> = [
  { id: "tehsilAssessment", label: "Tehsil assessment (Level 1)" },
  { id: "susceptibility", label: "Susceptibility heatmap (DEMO)" },
  { id: "historicalExtent", label: "Historical flood extent (DEMO)" },
  { id: "rivers", label: "River network (DEMO)" },
  { id: "focusAreas", label: "Focus areas" },
  { id: "customMarkers", label: "Custom markers" },
  { id: "population", label: "Population exposure (DEMO)" },
  { id: "buildings", label: "Buildings (DEMO)" },
  { id: "infrastructure", label: "Critical infrastructure (DEMO)" },
];

export default function SettingsPage() {
  const { settings, updateSettings, setLayerVisibility, theme, setTheme, customMarkers, drawnShapes, clearCustomMarkers } = useAppStore();
  const [confirmClear, setConfirmClear] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const defaultLocationId = DEMO_LOCATIONS.find(
    (l) => Math.abs(l.latitude - settings.defaultCenter[0]) < 0.001 && Math.abs(l.longitude - settings.defaultCenter[1]) < 0.001,
  )?.id ?? "pakistan-overview";

  function resetPreferences() {
    updateSettings({
      mapStyle: "standard",
      defaultCenter: DEFAULT_MAP_SETTINGS.defaultCenter,
      defaultZoom: DEFAULT_MAP_SETTINGS.defaultZoom,
      layerVisibility: { ...DEFAULT_MAP_SETTINGS.layerVisibility },
    });
    setTheme("dark");
    toast.success("Preferences reset to default map settings");
  }

  return (
    <div className="fg-page max-w-5xl xl:max-w-6xl">
      <div className="fg-page-header">
        <div className="min-w-0">
          <h1 className="text-[20px] font-semibold tracking-tight text-foreground">Settings</h1>
          <p className="mt-1 text-[12px] text-muted-foreground max-md:leading-snug">
            <span className="lg:hidden">Stored in this browser · no account · Level 1 predictions call the local Flask backend when demo mode is off</span>
            <span className="hidden lg:inline">Preferences are saved automatically in this browser.</span>
          </p>
        </div>
        <Button variant="outline" size="sm" className="max-md:h-11 max-md:w-full" onClick={resetPreferences}><RotateCcw className="h-3.5 w-3.5" /> Reset preferences</Button>
      </div>

      <div className="xl:grid xl:grid-cols-[216px_minmax(0,1fr)] xl:items-start xl:gap-8">
      <nav aria-label="Settings sections" className="sticky top-20 hidden space-y-1 xl:block">
        {SECTIONS.map(({id, label, icon: Icon}) => (
          <button key={id} type="button" aria-controls={id}
            onClick={() => {
              if (id === "settings-about") setAboutOpen(true);
              const section = document.getElementById(id);
              section?.focus({ preventScroll: true });
              section?.scrollIntoView({
                block: "start",
                behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
              });
            }}
            className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-surface-2 hover:text-foreground focus-visible:text-primary">
            <Icon aria-hidden size={17} />{label}
          </button>
        ))}
      </nav>
      <div className="space-y-4 max-md:space-y-3 lg:space-y-5 xl:[&>div]:scroll-mt-3 xl:[&>div]:transition-colors xl:[&>div:focus]:border-primary/60">
        <Card id="settings-map" tabIndex={-1} aria-label="Map preferences" role="region">
          <CardHeader className="max-md:p-3 max-md:pb-2">
            <CardTitle className="flex items-center gap-2 max-md:text-[14px]"><Map className="h-4 w-4 text-muted-foreground" /> Map preferences</CardTitle>
            <CardDescription className="max-md:hidden">Applied when the interactive demo map opens.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-x-3 gap-y-4 max-md:gap-x-2.5 max-md:gap-y-3 max-md:p-3 max-md:pt-0 sm:grid-cols-2 sm:gap-4 md:gap-6">
            <div className="min-w-0 space-y-2 max-md:space-y-1">
              <Label htmlFor="settings-default-map-style">Default map style</Label>
              <Select value={settings.mapStyle} onValueChange={(value) => updateSettings({ mapStyle: value as MapStyle })}>
                <SelectTrigger id="settings-default-map-style" className="max-md:h-auto max-md:min-h-11 max-md:gap-2 max-md:text-left max-md:[&>span]:whitespace-normal"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(MAP_STYLE_LABELS) as MapStyle[]).map((style) => <SelectItem key={style} value={style}>{MAP_STYLE_LABELS[style]}</SelectItem>)}
                </SelectContent>
              </Select>
              <p className="text-[10px] lg:text-xs text-muted-foreground max-md:hidden">Standard uses OpenStreetMap tiles with visible attribution.</p>
            </div>

            <div className="min-w-0 space-y-2 max-md:space-y-1">
              <Label htmlFor="settings-default-location">Default location</Label>
              <Select value={defaultLocationId} onValueChange={(id) => {
                if (id === "pakistan-overview") {
                  updateSettings({ defaultCenter: [30.3753, 69.3451] });
                  return;
                }
                const location = DEMO_LOCATIONS.find((l) => l.id === id);
                if (location) updateSettings({ defaultCenter: [location.latitude, location.longitude] });
              }}>
                <SelectTrigger id="settings-default-location" className="max-md:h-auto max-md:min-h-11 max-md:gap-2 max-md:text-left max-md:[&>span]:whitespace-normal"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pakistan-overview">Pakistan overview (default)</SelectItem>
                  {DEMO_LOCATIONS.map((location) => <SelectItem key={location.id} value={location.id}>{location.name} · {location.province}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="sm:col-span-2 min-w-0 space-y-3 max-md:space-y-2">
              <div className="flex items-center justify-between">
                <Label>Default map zoom</Label>
                <span className="text-xs font-semibold text-foreground lg:text-sm lg:tabular-nums lg:text-primary">Level {settings.defaultZoom}</span>
              </div>
              <Slider aria-label="Default map zoom" value={[settings.defaultZoom]} min={3} max={12} step={1} onValueChange={([value]) => updateSettings({ defaultZoom: value })} />
              <div className="flex justify-between text-[10px] lg:text-xs text-muted-foreground"><span>Country view (3)</span><span>City view (12)</span></div>
            </div>
          </CardContent>
        </Card>

        <Card id="settings-layers" tabIndex={-1} aria-label="Layer visibility" role="region">
          <CardHeader className="max-md:p-3 max-md:pb-2">
            <CardTitle className="max-md:text-[14px]">Layer visibility preferences</CardTitle>
            <CardDescription className="max-md:hidden">Default on/off state for each map overlay.</CardDescription>
          </CardHeader>
          <CardContent className="max-md:p-3 max-md:pt-0">
            <div className="grid gap-2 max-md:gap-1.5 sm:grid-cols-2 lg:gap-x-6 lg:gap-y-0">
              {LAYER_LABELS.map((layer) => (
                <label key={layer.id} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-3 px-3 py-2 text-[11px] lg:min-h-12 lg:cursor-pointer lg:rounded-none lg:border-x-0 lg:border-b-0 lg:bg-transparent lg:px-0 lg:text-sm lg:transition-colors lg:hover:text-primary max-md:min-h-11 max-md:py-1.5 max-md:text-[13px]">
                  <span className="max-md:min-w-0">{layer.label}</span>
                  <Switch checked={settings.layerVisibility[layer.id]} onCheckedChange={(value) => setLayerVisibility(layer.id, value)} />
                </label>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card id="settings-theme" tabIndex={-1} aria-label="Appearance" role="region">
          <CardHeader className="max-md:p-3 max-md:pb-2">
            <CardTitle className="max-md:text-[14px]">Appearance</CardTitle>
            <CardDescription className="max-md:hidden"><span className="lg:hidden">The sidebar stays dark in both themes for a consistent brand presence.</span><span className="hidden lg:inline">Choose a theme or use your system preference. Changes apply immediately.</span></CardDescription>
          </CardHeader>
          <CardContent className="max-md:p-3 max-md:pt-0">
            <RadioGroup value={theme} onValueChange={(value) => setTheme(value as ThemePreference)} className="flex flex-wrap gap-x-4 gap-y-1 max-md:grid max-md:grid-cols-3 max-md:gap-2">
              {(["light", "dark", "system"] as ThemePreference[]).map((option) => (
                <label key={option} className={cn("flex cursor-pointer items-center gap-2 text-xs capitalize max-md:min-h-11 max-md:gap-2 max-md:px-1 max-md:text-[13px] lg:min-h-11 lg:flex-1 lg:gap-3 lg:rounded-lg lg:border lg:px-4 lg:text-sm lg:transition-colors", theme === option ? "lg:border-primary/50 lg:bg-primary/10" : "lg:hover:bg-surface-3")}>
                  <RadioGroupItem value={option} /> {option}
                </label>
              ))}
            </RadioGroup>
          </CardContent>
        </Card>

        <Card id="settings-data" tabIndex={-1} aria-label="Local demo data" role="region">
          <CardHeader className="max-md:p-3 max-md:pb-2">
            <CardTitle className="flex items-center gap-2 max-md:text-[14px]"><Trash2 className="h-4 w-4 text-muted-foreground" /> Local demo data</CardTitle>
            <CardDescription className="max-md:hidden">Remove annotations you created in this browser.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between max-md:gap-2 max-md:p-3 max-md:pt-0">
            <div className="text-xs text-muted-foreground lg:text-sm">
              <p>{customMarkers.length} custom markers and {drawnShapes.length} drawn shapes saved locally.</p>
              <p className="mt-1 max-md:mt-0.5">This does not affect the built-in demo dataset.</p>
            </div>
            <Button variant="destructive" className="max-md:h-11 max-md:w-full" onClick={() => setConfirmClear(true)} disabled={customMarkers.length === 0 && drawnShapes.length === 0}>
              Clear demo annotations
            </Button>
          </CardContent>
        </Card>

        <Card id="settings-about" tabIndex={-1} aria-label="About FloodGuard AI" role="region" className="overflow-hidden">
          <button
            type="button"
            aria-expanded={aboutOpen}
            aria-controls="about-floodguard-content"
            onClick={() => setAboutOpen((prev) => !prev)}
            className="flex w-full items-center justify-between gap-3 p-5 text-left transition-colors hover:bg-surface-3/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring max-md:p-3"
          >
            <CardHeader className="min-w-0 p-0">
              <CardTitle className="flex items-center gap-2 max-md:text-[14px]"><Info className="h-4 w-4 text-muted-foreground" /> About FloodGuard AI</CardTitle>
              <CardDescription className="max-md:hidden">Model facts, evaluation metrics, data attribution and limitations.</CardDescription>
            </CardHeader>
            <ChevronDown
              aria-hidden="true"
              className={cn(
                "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-out",
                aboutOpen && "rotate-180",
              )}
            />
          </button>
          <div
            id="about-floodguard-content"
            aria-hidden={!aboutOpen}
            inert={!aboutOpen}
            className={cn(
              "grid transition-[grid-template-rows] duration-200 ease-out",
              aboutOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
            )}
          >
            <div className="min-h-0 overflow-hidden">
          <CardContent className="space-y-5 max-md:space-y-4 max-md:px-4 max-md:pb-4 lg:space-y-6 lg:[&_p.font-semibold]:text-base">
            <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-surface-3 p-4 max-md:gap-3 max-md:p-3">
              <Logo />
              <Badge variant="brand">Academic CCA project</Badge>
            </div>
            <p className="text-[13px] font-medium text-foreground">AI-powered flood intelligence for Pakistan</p>
            <p className="text-[12px] leading-relaxed text-muted-foreground max-md:text-[13px] max-md:break-words lg:text-sm lg:leading-relaxed">
              FloodGuard AI combines a geospatial workspace with a shipped Level 1 tehsil-level Decision Tree
              model. When <code className="font-mono text-[11px] lg:text-xs">NEXT_PUBLIC_DEMO_MODE=false</code>, the AI
              prediction page sends a GPS point to a local Flask API that looks up the containing tehsil and
              classifies it using historical observed flood frequency (2022–2025) from 14 stored terrain,
              rainfall and vegetation features. Report layouts, exposure figures, map overlays and other
              workspace flows remain illustrative demo content. The output is not a live flood warning.
            </p>
            <div className="rounded-lg border border-border bg-surface-3 p-3 text-[11px] lg:text-xs leading-relaxed text-muted-foreground">
              <span className="font-semibold text-foreground">Prediction output:</span>{" "}
              {FLOOD_CLASS_LABELS[1]} (class 1) or {FLOOD_CLASS_LABELS[0]} (class 0) for the whole tehsil.
              The model score is a Decision Tree class probability, not a calibrated real-world flood
              probability, and an assessment covers the entire tehsil rather than a property or exact GPS point.
            </div>
            <Separator />

            <div>
              <p className="flex items-center gap-2 text-[12px] font-semibold">
                <Database className="h-4 w-4 text-muted-foreground" /> Level 1 Decision Tree model
              </p>
              <div className="mt-3 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
                {[
                  ["Model", MODEL_INFO.name],
                  ["Assessment level", MODEL_INFO.level],
                  ["Observation period", MODEL_INFO.observationPeriod],
                  ["Coverage", `${MODEL_INFO.coverageTehsils} tehsils · ${MODEL_INFO.coverageProvinces.join(", ")}`],
                  ["Training records", `${MODEL_INFO.trainingTehsils} tehsils`],
                  ["Evaluation holdout", `${MODEL_INFO.holdoutTehsils} tehsils`],
                  ["Predictors", `${MODEL_INFO.predictorCount} features (in a fixed order)`],
                  ["Scope", "Tehsil-level; excluded: Islamabad Capital Territory, Gilgit-Baltistan, Azad Jammu & Kashmir and areas outside Pakistan"],
                ].map(([label, value]) => (
                  <div key={label} className="bg-card px-3 py-2.5">
                    <p className="text-[10px] lg:text-xs text-muted-foreground">{label}</p>
                    <p className="mt-0.5 text-[11px] lg:text-xs font-medium leading-relaxed text-foreground">{value}</p>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[10px] lg:text-xs leading-relaxed text-muted-foreground">{MODEL_INFO.splitNote}</p>
            </div>

            <div>
              <p className="text-[12px] font-semibold">Held-out test metrics</p>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {MODEL_TEST_METRICS.map((entry) => (
                  <div key={entry.metric} className="rounded-lg border border-border bg-card px-3 py-2">
                    <p className="text-[10px] lg:text-xs text-muted-foreground">{entry.metric}</p>
                    <p className="mt-0.5 text-[13px] font-semibold tabular text-foreground">{entry.value.toFixed(2)}%</p>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[10px] lg:text-xs leading-relaxed text-muted-foreground">{MODEL_METRICS_NOTE}</p>
            </div>

            <div>
              <p className="text-[12px] font-semibold">Global feature importance</p>
              <div className="mt-2 space-y-1.5">
                {FEATURE_IMPORTANCES.map((entry) => {
                  const meta = getFeatureMeta(entry.feature);
                  return (
                    <div key={entry.feature} className="flex items-center gap-3 max-md:gap-2">
                      <span className="w-44 shrink-0 truncate lg:w-52 lg:whitespace-normal text-[11px] lg:text-xs text-muted-foreground max-md:w-28 max-md:text-[12px]" title={entry.feature}>{meta.label}</span>
                      <span className="h-1.5 flex-1 overflow-hidden rounded-sm bg-surface-4">
                        <span
                          className="block h-full rounded-sm bg-primary"
                          style={{ width: `${Math.max(2, entry.importance * 100)}%` }}
                        />
                      </span>
                      <span className="w-12 shrink-0 text-right text-[11px] lg:text-xs font-medium tabular text-foreground">
                        {(entry.importance * 100).toFixed(1)}%
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="mt-2 text-[10px] lg:text-xs leading-relaxed text-muted-foreground">
                {REMAINING_FEATURES_NOTE}. Tree feature importance describes how this fitted Decision Tree uses
                inputs; it is not evidence of causation.
              </p>
            </div>

            <Separator />

            <div className="grid grid-cols-1 gap-4 text-[12px] lg:text-sm">
              <div>
                <p className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-4 w-4 text-muted-foreground" /> Limitations & disclaimer</p>
                <ul className="mt-2 max-w-3xl space-y-1.5 leading-relaxed text-muted-foreground">
                  {MODEL_LIMITATIONS.map((limitation) => (
                    <li key={limitation}>· {limitation}</li>
                  ))}
                  <li>· No live disaster monitoring, sensor feed or official alert is provided.</li>
                  <li>· No city is labelled as currently flooded; verify any decision against official sources.</li>
                </ul>
              </div>
              <Separator />
              <div>
                <p className="flex items-center gap-2 font-semibold"><Database className="h-4 w-4 text-muted-foreground" /> Data attribution</p>
                <ul className="mt-2 max-w-3xl space-y-2 leading-relaxed text-muted-foreground">
                  <li>
                    <span className="font-medium text-foreground">{MODEL_ATTRIBUTION.floodLabels.title}.</span>{" "}
                    {MODEL_ATTRIBUTION.floodLabels.citation}{" "}
                    <a
                      href={MODEL_ATTRIBUTION.floodLabels.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline max-md:min-h-11"
                    >
                      DOI {MODEL_ATTRIBUTION.floodLabels.doi} <ExternalLink className="h-3 w-3" />
                    </a>
                  </li>
                  <li>
                    <span className="font-medium text-foreground">{MODEL_ATTRIBUTION.rasterFeatures.title}.</span>{" "}
                    {MODEL_ATTRIBUTION.rasterFeatures.citation}{" "}
                    <a
                      href={MODEL_ATTRIBUTION.rasterFeatures.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline max-md:min-h-11"
                    >
                      DOI {MODEL_ATTRIBUTION.rasterFeatures.doi} <ExternalLink className="h-3 w-3" />
                    </a>
                  </li>
                  <li className="text-[10px] lg:text-xs">{MODEL_ATTRIBUTION.note}</li>
                  <li>· Basemap: © OpenStreetMap contributors. Optional terrain: OpenTopoMap (OSM/SRTM).</li>
                  <li>· Other overlays, exposure figures and historical event cards: locally authored demo content.</li>
                </ul>
              </div>
            </div>
          </CardContent>
            </div>
          </div>
        </Card>
      </div>
      </div>

      <Dialog open={confirmClear} onOpenChange={setConfirmClear}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear locally saved annotations?</DialogTitle>
            <DialogDescription>All custom markers and drawn shapes stored in this browser will be removed. The built-in demo dataset is unaffected.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="max-md:flex-row max-md:[&>*]:h-11 max-md:[&>*]:min-w-0 max-md:[&>*]:flex-1 max-[339px]:flex-col-reverse">
            <Button variant="outline" onClick={() => setConfirmClear(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => {
              clearCustomMarkers();
              setConfirmClear(false);
              toast.success("Local demo annotations cleared");
            }}>Clear annotations</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
