"use client";

import { useState } from "react";
import { Database, Info, KeyRound, Map, RotateCcw, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Logo } from "@/components/brand/logo";
import { DEMO_LOCATIONS } from "@/data/locations";
import { MAP_STYLE_LABELS } from "@/lib/map-config";
import { useAppStore, type ThemePreference } from "@/lib/store/app-store";
import type { MapLayerId, MapStyle } from "@/lib/types";

const LAYER_LABELS: Array<{ id: MapLayerId; label: string }> = [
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
  const [apiKey, setApiKey] = useState(settings.cartoApiKey);
  const [confirmClear, setConfirmClear] = useState(false);
  const defaultLocationId = DEMO_LOCATIONS.find(
    (l) => Math.abs(l.latitude - settings.defaultCenter[0]) < 0.001 && Math.abs(l.longitude - settings.defaultCenter[1]) < 0.001,
  )?.id ?? "pakistan-overview";

  function saveKey() {
    updateSettings({ cartoApiKey: apiKey.trim() });
    toast.success(apiKey.trim() ? "CARTO key saved locally" : "CARTO key cleared", {
      description: "Dark basemap can use CARTO with your key.",
    });
  }

  function resetPreferences() {
    updateSettings({
      mapStyle: "standard",
      defaultCenter: [30.3753, 69.3451],
      defaultZoom: 5,
      cartoApiKey: "",
    });
    setApiKey("");
    LAYER_LABELS.forEach((layer, index) => setLayerVisibility(layer.id, index === 3 || index === 4));
    setTheme("dark");
    toast.success("Preferences reset to demo defaults");
  }

  return (
    <div className="fg-page max-w-5xl">
      <div className="fg-page-header">
        <div className="min-w-0">
          <h1 className="text-[20px] font-semibold tracking-tight text-foreground">Settings</h1>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Stored in this browser · no account · backend not connected
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={resetPreferences}><RotateCcw className="h-3.5 w-3.5" /> Reset preferences</Button>
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Map className="h-4 w-4 text-muted-foreground" /> Map preferences</CardTitle>
            <CardDescription>Applied when the interactive demo map opens.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Default map style</Label>
              <Select value={settings.mapStyle} onValueChange={(value) => updateSettings({ mapStyle: value as MapStyle })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(MAP_STYLE_LABELS) as MapStyle[]).map((style) => <SelectItem key={style} value={style}>{MAP_STYLE_LABELS[style]}</SelectItem>)}
                </SelectContent>
              </Select>
              <p className="text-[10px] text-muted-foreground">Standard uses OpenStreetMap tiles with visible attribution.</p>
            </div>

            <div className="space-y-2">
              <Label>Default location</Label>
              <Select value={defaultLocationId} onValueChange={(id) => {
                if (id === "pakistan-overview") {
                  updateSettings({ defaultCenter: [30.3753, 69.3451] });
                  return;
                }
                const location = DEMO_LOCATIONS.find((l) => l.id === id);
                if (location) updateSettings({ defaultCenter: [location.latitude, location.longitude] });
              }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pakistan-overview">Pakistan overview (default)</SelectItem>
                  {DEMO_LOCATIONS.map((location) => <SelectItem key={location.id} value={location.id}>{location.name} · {location.province}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3 sm:col-span-2">
              <div className="flex items-center justify-between">
                <Label>Default map zoom</Label>
                <span className="text-xs font-semibold text-foreground">Level {settings.defaultZoom}</span>
              </div>
              <Slider value={[settings.defaultZoom]} min={3} max={12} step={1} onValueChange={([value]) => updateSettings({ defaultZoom: value })} />
              <div className="flex justify-between text-[10px] text-muted-foreground"><span>Country view (3)</span><span>City view (12)</span></div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><KeyRound className="h-4 w-4 text-muted-foreground" /> Basemap provider</CardTitle>
            <CardDescription>Optional CARTO API key for the dark basemap. Leave empty for low-volume demo usage.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="Optional CARTO API key" />
              <Button variant="outline" onClick={saveKey}>Save key</Button>
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
              Stored in localStorage only. No tile prefetching or bulk downloads are performed — Leaflet requests only visible tiles.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Layer visibility preferences</CardTitle>
            <CardDescription>Default on/off state for each map overlay.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 sm:grid-cols-2">
              {LAYER_LABELS.map((layer) => (
                <label key={layer.id} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-3 px-3 py-2 text-[11px]">
                  <span>{layer.label}</span>
                  <Switch checked={settings.layerVisibility[layer.id]} onCheckedChange={(value) => setLayerVisibility(layer.id, value)} />
                </label>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>The sidebar stays dark in both themes for a consistent brand presence.</CardDescription>
          </CardHeader>
          <CardContent>
            <RadioGroup value={theme} onValueChange={(value) => setTheme(value as ThemePreference)} className="flex flex-wrap gap-4">
              {(["light", "dark", "system"] as ThemePreference[]).map((option) => (
                <label key={option} className="flex cursor-pointer items-center gap-2 text-xs capitalize">
                  <RadioGroupItem value={option} /> {option}
                </label>
              ))}
            </RadioGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Trash2 className="h-4 w-4 text-muted-foreground" /> Local demo data</CardTitle>
            <CardDescription>Remove annotations you created in this browser.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs text-muted-foreground">
              <p>{customMarkers.length} custom markers and {drawnShapes.length} drawn shapes saved locally.</p>
              <p className="mt-1">This does not affect the built-in demo dataset.</p>
            </div>
            <Button variant="destructive" onClick={() => setConfirmClear(true)} disabled={customMarkers.length === 0 && drawnShapes.length === 0}>
              Clear demo annotations
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Info className="h-4 w-4 text-muted-foreground" /> About FloodGuard AI</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-surface-3 p-4">
              <Logo />
              <Badge variant="brand">Academic CCA project</Badge>
            </div>
            <p className="text-[13px] font-medium text-foreground">AI-powered flood intelligence for Pakistan</p>
            <p className="text-[12px] leading-relaxed text-muted-foreground">
              FloodGuard AI is a frontend demonstration of a geospatial flood susceptibility and property exposure workspace. The interface is designed to connect later to a FastAPI backend with Decision Tree and Logistic Regression models trained separately by the team. This build intentionally contains no trained models, no live data and no operational predictions.
            </p>
            <Separator />
            <div className="grid gap-4 text-[12px] sm:grid-cols-2">
              <div>
                <p className="flex items-center gap-2 font-semibold"><Database className="h-4 w-4 text-muted-foreground" /> Data sources</p>
                <ul className="mt-2 space-y-1 leading-relaxed text-muted-foreground">
                  <li>· Basemap: © OpenStreetMap contributors.</li>
                  <li>· Optional terrain: OpenTopoMap with OSM/SRTM attribution.</li>
                  <li>· Optional dark: CARTO basemaps.</li>
                  <li>· All overlays, scores and events: locally authored demo content.</li>
                </ul>
              </div>
              <div>
                <p className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-4 w-4 text-muted-foreground" /> Attribution & disclaimer</p>
                <ul className="mt-2 space-y-1 leading-relaxed text-muted-foreground">
                  <li>· No live disaster monitoring is provided.</li>
                  <li>· No city is labelled as currently flooded.</li>
                  <li>· Demo risk labels are not official rankings.</li>
                  <li>· Verify any decision against official sources.</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={confirmClear} onOpenChange={setConfirmClear}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear locally saved annotations?</DialogTitle>
            <DialogDescription>All custom markers and drawn shapes stored in this browser will be removed. The built-in demo dataset is unaffected.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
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
