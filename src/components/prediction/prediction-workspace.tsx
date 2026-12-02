"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Activity, Eraser, MapPinned, Play, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DemoDataBanner } from "@/components/common/demo-data-banner";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { PakistanMap } from "@/components/map/pakistan-map";
import { PredictionResult } from "@/components/prediction/prediction-result";
import { DEMO_LOCATIONS, PREDICTION_PRESETS } from "@/data/locations";
import { SAMPLE_PREDICTION_INPUTS } from "@/data/mockPredictions";
import { api } from "@/lib/api";
import type { ActiveSelection, PredictionInputs, RiskPrediction } from "@/lib/types";

const LAND_COVERS = ["Urban", "Agriculture", "Barren land", "Forest", "Water"] as const;

const schema = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  elevation: z.coerce.number().min(0).max(8000),
  slope: z.coerce.number().min(0).max(90),
  rainfall3d: z.coerce.number().min(0).max(2000),
  rainfall7d: z.coerce.number().min(0).max(3000),
  distanceFromRiver: z.coerce.number().min(0).max(100),
  flowAccumulation: z.coerce.number().min(0).max(100000),
  landCover: z.enum(LAND_COVERS),
  populationDensity: z.coerce.number().min(0).max(100000),
});

type FormValues = z.infer<typeof schema>;

const DEFAULT_VALUES: FormValues = {
  latitude: 27.7052,
  longitude: 68.8574,
  elevation: 45,
  slope: 2.4,
  rainfall3d: 92,
  rainfall7d: 188,
  distanceFromRiver: 1.2,
  flowAccumulation: 420,
  landCover: "Agriculture",
  populationDensity: 5400,
};

const FIELD_GROUPS: Array<Array<{
  name: keyof FormValues;
  label: string;
  unit?: string;
  step?: string;
  help?: string;
}>> = [
  [
    { name: "latitude", label: "Latitude", step: "0.0001", help: "From the demo location dataset" },
    { name: "longitude", label: "Longitude", step: "0.0001" },
    { name: "elevation", label: "Elevation", unit: "m" },
    { name: "slope", label: "Slope", unit: "°", step: "0.1" },
  ],
  [
    { name: "rainfall3d", label: "Rainfall (3-day)", unit: "mm" },
    { name: "rainfall7d", label: "Rainfall (7-day)", unit: "mm" },
    { name: "distanceFromRiver", label: "Distance from river", unit: "km", step: "0.1" },
    { name: "flowAccumulation", label: "Flow accumulation", help: "Demo proxy value" },
  ],
  [
    { name: "populationDensity", label: "Population density", unit: "people/km²" },
  ],
];

export function PredictionWorkspace() {
  const searchParams = useSearchParams();
  const [result, setResult] = useState<RiskPrediction | null>(null);
  const [loading, setLoading] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [preset, setPreset] = useState(PREDICTION_PRESETS[0].id);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: DEFAULT_VALUES,
  });

  useEffect(() => {
    const lat = Number(searchParams.get("lat"));
    const lng = Number(searchParams.get("lng"));
    if (Number.isFinite(lat) && Number.isFinite(lng) && searchParams.has("lat")) {
      form.setValue("latitude", lat);
      form.setValue("longitude", lng);
      toast.info("Location loaded from map", { description: "Review the demo inputs before analysing." });
    }
  }, [searchParams, form]);

  function applyPreset(id: string) {
    setPreset(id);
    const presetItem = PREDICTION_PRESETS.find((p) => p.id === id);
    const location = DEMO_LOCATIONS.find((l) => l.id === presetItem?.locationId);
    if (!location) return;
    form.setValue("latitude", location.latitude);
    form.setValue("longitude", location.longitude);
    form.setValue("elevation", SAMPLE_PREDICTION_INPUTS.elevation);
    form.setValue("slope", SAMPLE_PREDICTION_INPUTS.slope);
    form.setValue("rainfall3d", SAMPLE_PREDICTION_INPUTS.rainfall3d);
    form.setValue("rainfall7d", SAMPLE_PREDICTION_INPUTS.rainfall7d);
    form.setValue("distanceFromRiver", SAMPLE_PREDICTION_INPUTS.distanceFromRiver);
    form.setValue("flowAccumulation", SAMPLE_PREDICTION_INPUTS.flowAccumulation);
    form.setValue("landCover", SAMPLE_PREDICTION_INPUTS.landCover as FormValues["landCover"]);
    form.setValue("populationDensity", location.population > 5000000 ? 12000 : 5400);
    toast.success(`${location.name} preset loaded`, { description: "Environmental values are demo samples." });
  }

  async function submit(values: FormValues) {
    setLoading(true);
    setResult(null);
    try {
      const prediction = await api.predict(values as PredictionInputs);
      setResult(prediction);
      toast.success("Demo analysis complete", { description: "Result generated by the frontend placeholder." });
    } catch {
      toast.error("Demo analysis failed", { description: "The local adapter could not produce a result." });
    } finally {
      setLoading(false);
    }
  }

  function clearForm() {
    form.reset(DEFAULT_VALUES);
    setResult(null);
    setPreset(PREDICTION_PRESETS[0].id);
    toast.info("Form cleared");
  }

  function pickFromMap(item: ActiveSelection) {
    form.setValue("latitude", Number(item.latitude.toFixed(4)));
    form.setValue("longitude", Number(item.longitude.toFixed(4)));
    setMapOpen(false);
    toast.success("Coordinates set from demo map", { description: `${item.name} selected.` });
  }

  return (
    <div className="fg-page">
      <div className="fg-page-header">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">AI Prediction</h1>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">DEMO WORKSPACE</span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">Provide demo environmental inputs to preview how prediction results will be presented.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setMapOpen(true)}><MapPinned className="h-4 w-4" /> Pick on map</Button>
          <Button variant="outline" onClick={clearForm}><Eraser className="h-4 w-4" /> Clear form</Button>
          <Button variant="brand" form="prediction-form" type="submit" disabled={loading}>
            <Play className="h-4 w-4" /> {loading ? "Analysing…" : "Analyze location"}
          </Button>
        </div>
      </div>

      <DemoDataBanner className="mb-6" message="The demo result is computed by a hand-written front-end heuristic. No Decision Tree or Logistic Regression model is trained or connected." />

      <div className="grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm"><Activity className="h-4 w-4 text-brand-600" /> Environmental inputs</CardTitle>
            <CardDescription className="text-xs">Values are editable demo samples, not live sensor readings.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-5 space-y-1.5">
              <Label className="text-[11px] text-muted-foreground">Sample location preset</Label>
              <Select value={preset} onValueChange={applyPreset}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PREDICTION_PRESETS.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <form id="prediction-form" onSubmit={form.handleSubmit(submit)} className="space-y-6">
              {FIELD_GROUPS.map((group, index) => (
                <div key={index}>
                  <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {index === 0 ? "Location & terrain" : index === 1 ? "Hydrology & rainfall" : "Exposure"}
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {group.map((field) => (
                      <div key={field.name} className="space-y-1.5">
                        <Label htmlFor={`field-${field.name}`} className="text-xs">
                          {field.label}{field.unit && <span className="ml-1 text-[10px] font-normal text-muted-foreground">({field.unit})</span>}
                        </Label>
                        <Input
                          id={`field-${field.name}`}
                          type="number"
                          step={field.step ?? "1"}
                          {...form.register(field.name)}
                          className="h-9"
                        />
                        {field.help && <p className="text-[10px] text-muted-foreground">{field.help}</p>}
                        {form.formState.errors[field.name] && (
                          <p className="text-[10px] text-destructive">Enter a valid {field.label.toLowerCase()} value.</p>
                        )}
                      </div>
                    ))}
                    {index === 2 && (
                      <div className="space-y-1.5">
                        <Label className="text-xs">Land cover</Label>
                        <Controller
                          control={form.control}
                          name="landCover"
                          render={({ field }) => (
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>
                                {LAND_COVERS.map((cover) => <SelectItem key={cover} value={cover}>{cover}</SelectItem>)}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </form>

            <div className="mt-6 flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-[11px] leading-relaxed text-muted-foreground">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
              When the FastAPI backend is connected, this form can post directly to <code className="font-mono">/api/predict</code> using the same typed payload.
            </div>
          </CardContent>
        </Card>

        <div className="xl:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Result panel</h2>
            {result && <span className="text-[11px] text-muted-foreground">Generated just now · demo</span>}
          </div>
          {loading ? (
            <div className="space-y-4">
              <LoadingSkeleton variant="card" className="h-48" />
              <LoadingSkeleton variant="card" className="h-32" />
              <LoadingSkeleton variant="table" />
            </div>
          ) : result ? (
            <PredictionResult prediction={result} />
          ) : (
            <Card className="min-h-[420px]">
              <EmptyState
                icon={Activity}
                title="No demo analysis yet"
                description="Fill in the environmental inputs and choose Analyze location to preview a simulated result."
                action={<Button variant="brand" form="prediction-form" type="submit"><Play className="h-4 w-4" /> Run demo analysis</Button>}
              />
            </Card>
          )}
        </div>
      </div>

      <Dialog open={mapOpen} onOpenChange={setMapOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Pick a location on the demo map</DialogTitle>
            <DialogDescription>Click any demo marker to copy its coordinates into the form.</DialogDescription>
          </DialogHeader>
          <Suspense fallback={<LoadingSkeleton variant="map" className="h-[420px]" />}>
            <PakistanMap variant="preview" heightClassName="h-[420px]" onPreviewSelect={pickFromMap} />
          </Suspense>
        </DialogContent>
      </Dialog>
    </div>
  );
}
