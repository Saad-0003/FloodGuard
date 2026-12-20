"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Activity, AlertCircle, Eraser, LocateFixed, MapPin, MapPinned, Play, RotateCcw } from "lucide-react";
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
import { OutsideCoverageCard } from "@/components/prediction/outside-coverage-card";
import { PredictionResult } from "@/components/prediction/prediction-result";
import { DEMO_LOCATIONS, PREDICTION_PRESETS } from "@/data/locations";
import { api, API_BASE_URL, IS_DEMO_MODE } from "@/lib/api";
import { ApiError, type ActiveSelection, type AssessmentOutcome, type AssessmentRequest } from "@/lib/types";
import { formatCoordinatePair } from "@/lib/utils";

const coordinateField = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .refine((value) => {
      const parsed = Number(value);
      return Number.isFinite(parsed) && parsed >= min && parsed <= max;
    }, `${label} must be a number between ${min} and ${max}.`);

const schema = z.object({
  latitude: coordinateField("Latitude", -90, 90),
  longitude: coordinateField("Longitude", -180, 180),
});

type FormValues = z.infer<typeof schema>;

const EMPTY_VALUES: FormValues = { latitude: "", longitude: "" };

interface AssessmentFailure {
  title: string;
  message: string;
}

function parseFinite(value: string | undefined | null): number | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseCoordinateParam(raw: string | null, min: number, max: number): number | null {
  const parsed = parseFinite(raw);
  if (parsed === null || parsed < min || parsed > max) return null;
  return parsed;
}

function backendHint(): string {
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(?::\d+)?(?:\/|$)/i.test(API_BASE_URL);
  if (isLocal) {
    return `Make sure the backend is running on ${API_BASE_URL}.`;
  }
  return "The hosted backend may be waking up from sleep or temporarily offline. Wait a moment and press Retry.";
}

function backendUnreachableMessage(): string {
  return `The FloodGuard backend isn't reachable. ${backendHint()}`;
}

function backendTimeoutMessage(): string {
  return `The FloodGuard backend did not respond in time. ${backendHint()}`;
}

function classifyFailure(error: unknown): AssessmentFailure {
  if (error instanceof ApiError) {
    const code = error.code.toUpperCase();
    if (code === "TIMEOUT") {
      return {
        title: "Request timed out",
        message: backendTimeoutMessage(),
      };
    }
    if (code === "NETWORK_ERROR") {
      return {
        title: "Network error",
        message: backendUnreachableMessage(),
      };
    }
    if (code === "MODEL_UNAVAILABLE") {
      return {
        title: "Model unavailable",
        message: `${backendUnreachableMessage()} The model service reported that its assets are unavailable.`,
      };
    }
    if (code === "RATE_LIMITED" || error.httpStatus === 429) {
      return {
        title: "Too many requests",
        message: "Too many requests, try again in a moment.",
      };
    }
    if (code === "BAD_RESPONSE") {
      return {
        title: "Unexpected response",
        message:
          error.message ||
          "The backend returned a response FloodGuard AI could not read. Try again.",
      };
    }
    if (error.httpStatus === 400 || error.httpStatus === 422) {
      return {
        title: "Invalid coordinates",
        message:
          error.message ||
          "The coordinates were rejected as invalid. Use latitude between -90 and 90 and longitude between -180 and 180.",
      };
    }
    if (code === "INTERNAL_ERROR" || (error.httpStatus ?? 0) >= 500) {
      return {
        title: "Backend error",
        message:
          error.message ||
          `The assessment service returned an error (${error.httpStatus ?? 500}). Try again in a moment.`,
      };
    }
    return {
      title: "Server error",
      message:
        error.message ||
        (error.httpStatus
          ? `The assessment service returned an error (${error.httpStatus}). Try again in a moment.`
          : "The assessment service returned an error. Try again in a moment."),
    };
  }
  if (error instanceof TypeError) {
    return {
      title: "Network error",
      message: backendUnreachableMessage(),
    };
  }
  return {
    title: "Assessment failed",
    message: error instanceof Error ? error.message : "Something went wrong while running the assessment.",
  };
}

export function PredictionWorkspace() {
  const searchParams = useSearchParams();
  const [outcome, setOutcome] = useState<AssessmentOutcome | null>(null);
  const [error, setError] = useState<AssessmentFailure | null>(null);
  const [loading, setLoading] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [preset, setPreset] = useState("");

  const mapButtonRef = useRef<HTMLButtonElement>(null);
  const activeRequestRef = useRef(0);
  const inFlightRef = useRef(false);
  const lastRequestRef = useRef<AssessmentRequest | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY_VALUES,
  });

  const latitudeRaw = form.watch("latitude");
  const longitudeRaw = form.watch("longitude");
  const latNumber = parseFinite(latitudeRaw);
  const lngNumber = parseFinite(longitudeRaw);

  const outsidePakistanHint =
    latNumber !== null &&
    lngNumber !== null &&
    (latNumber < 23 || latNumber > 37.5 || lngNumber < 60 || lngNumber > 77.5);
  const swappedHint = latNumber !== null && lngNumber !== null && latNumber > 60 && lngNumber < 40;
  const hasCoordinateHints = outsidePakistanHint || swappedHint;

  const latitudeError = form.formState.errors.latitude?.message;
  const longitudeError = form.formState.errors.longitude?.message;
  const latitudeDescribedBy =
    [latitudeError ? "latitude-error" : null, hasCoordinateHints ? "coordinate-hints" : null]
      .filter(Boolean)
      .join(" ") || undefined;
  const longitudeDescribedBy =
    [longitudeError ? "longitude-error" : null, hasCoordinateHints ? "coordinate-hints" : null]
      .filter(Boolean)
      .join(" ") || undefined;

  useEffect(() => {
    const lat = parseCoordinateParam(searchParams.get("lat"), -90, 90);
    const lng = parseCoordinateParam(searchParams.get("lng"), -180, 180);
    if (lat === null || lng === null) return;
    form.setValue("latitude", String(lat), { shouldValidate: true });
    form.setValue("longitude", String(lng), { shouldValidate: true });
    setPreset("");
    toast.info("Location loaded from map", {
      description: "Coordinates loaded. Choose Analyze location to run the assessment.",
    });
  }, [searchParams, form]);

  function cancelPending() {
    activeRequestRef.current += 1;
    inFlightRef.current = false;
    setLoading(false);
  }

  async function runAssessment(req: AssessmentRequest) {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    const requestId = activeRequestRef.current + 1;
    activeRequestRef.current = requestId;
    lastRequestRef.current = req;
    setLoading(true);
    setOutcome(null);
    setError(null);
    form.clearErrors(["latitude", "longitude"]);
    try {
      const result = await api.assess(req);
      if (requestId !== activeRequestRef.current) return;
      setOutcome(result);
      if (result.status === "success") {
        toast.success(result.meta.isMock ? "Demo assessment complete" : "Assessment complete", {
          description: `${result.location.tehsilName} · tehsil-level historical flood frequency.`,
        });
      } else {
        toast.info("Outside current coverage", {
          description: "This point is not inside a covered tehsil.",
        });
      }
    } catch (err) {
      if (requestId !== activeRequestRef.current) return;
      if (
        err instanceof ApiError &&
        (err.field === "latitude" || err.field === "longitude") &&
        (err.httpStatus === 400 || err.httpStatus === 422)
      ) {
        form.setError(err.field, { type: "server", message: err.message });
        setError({ title: "Invalid coordinates", message: err.message });
        toast.error("Invalid coordinates", { description: err.message });
      } else {
        setError(classifyFailure(err));
        toast.error("Assessment failed", { description: "See the result panel for details." });
      }
    } finally {
      if (requestId === activeRequestRef.current) {
        inFlightRef.current = false;
        setLoading(false);
      }
    }
  }

  async function submit(values: FormValues) {
    const latitude = Number(values.latitude);
    const longitude = Number(values.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;
    await runAssessment({ latitude, longitude });
  }

  function retry() {
    if (lastRequestRef.current) void runAssessment(lastRequestRef.current);
  }

  function applyPreset(id: string) {
    setPreset(id);
    const presetItem = PREDICTION_PRESETS.find((p) => p.id === id);
    const location = DEMO_LOCATIONS.find((l) => l.id === presetItem?.locationId);
    if (!location) return;
    form.setValue("latitude", String(location.latitude), { shouldValidate: true });
    form.setValue("longitude", String(location.longitude), { shouldValidate: true });
    toast.success(`${location.name} sample point loaded`, {
      description: "Sample points only fill latitude and longitude.",
    });
  }

  function trySampleLocation() {
    const presetItem = PREDICTION_PRESETS[0];
    const location = DEMO_LOCATIONS.find((l) => l.id === presetItem.locationId);
    if (!location) return;
    setPreset(presetItem.id);
    form.setValue("latitude", String(location.latitude), { shouldValidate: true });
    form.setValue("longitude", String(location.longitude), { shouldValidate: true });
    void runAssessment({ latitude: location.latitude, longitude: location.longitude });
  }

  function useMyLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error("Location not supported", {
        description: "This browser does not support geolocation. Enter coordinates or pick on the map.",
      });
      return;
    }
    if (typeof window !== "undefined" && !window.isSecureContext) {
      toast.error("Location unavailable", {
        description: "Geolocation requires a secure (HTTPS) connection or localhost.",
      });
      return;
    }
    try {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          form.setValue("latitude", latitude.toFixed(5), { shouldValidate: true });
          form.setValue("longitude", longitude.toFixed(5), { shouldValidate: true });
          setPreset("");
          toast.success("Coordinates set from your device");
        },
        (geoError) => {
          if (geoError.code === 1) {
            toast.error("Location permission denied", {
              description: "Allow location access in your browser, or enter coordinates manually.",
            });
          } else if (geoError.code === 3) {
            toast.error("Location request timed out", {
              description: "Try again, or enter coordinates manually.",
            });
          } else if (geoError.code === 2) {
            toast.error("Location unavailable", {
              description: "Your position could not be determined. Enter coordinates manually.",
            });
          } else {
            toast.error("Location unavailable", {
              description: "Could not read your location. Enter coordinates manually.",
            });
          }
        },
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
      );
    } catch {
      toast.error("Location unavailable", {
        description: "Could not read your location in this browser. Enter coordinates manually.",
      });
    }
  }

  function clearForm() {
    cancelPending();
    form.reset(EMPTY_VALUES);
    setOutcome(null);
    setError(null);
    setPreset("");
    lastRequestRef.current = null;
    toast.info("Form cleared");
  }

  function pickFromMap(item: ActiveSelection) {
    form.setValue("latitude", item.latitude.toFixed(5), { shouldValidate: true });
    form.setValue("longitude", item.longitude.toFixed(5), { shouldValidate: true });
    setPreset("");
    setMapOpen(false);
    toast.success("Coordinates set from map", {
      description: `${item.name} selected (${formatCoordinatePair(item.latitude, item.longitude)}).`,
    });
  }

  function pickFromPoint(coords: { latitude: number; longitude: number }) {
    form.setValue("latitude", coords.latitude.toFixed(5), { shouldValidate: true });
    form.setValue("longitude", coords.longitude.toFixed(5), { shouldValidate: true });
    setPreset("");
    setMapOpen(false);
    toast.success("Coordinates set from map", {
      description: formatCoordinatePair(coords.latitude, coords.longitude),
    });
  }

  const isMockData = outcome?.status === "success" ? outcome.meta.isMock : IS_DEMO_MODE;
  const subtitle = isMockData
    ? "Tehsil-level assessment · demo data"
    : "Tehsil-level historical flood-frequency assessment";

  return (
    <div className="fg-page">
      <div className="fg-page-header">
        <div className="min-w-0">
          <h1 className="text-[20px] font-semibold tracking-tight text-foreground">AI prediction</h1>
          <p className="mt-1 text-[12px] text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 max-md:grid max-md:w-full max-md:grid-cols-2 max-md:gap-2 max-[339px]:grid-cols-1">
          <Button
            ref={mapButtonRef}
            variant="outline"
            size="sm"
            onClick={() => setMapOpen(true)}
            className="max-md:w-full max-md:px-2"
          >
            <MapPinned className="h-3.5 w-3.5" /> Pick on map
          </Button>
          <Button variant="outline" size="sm" onClick={useMyLocation} className="max-md:w-full max-md:px-2">
            <LocateFixed className="h-3.5 w-3.5" /> Use my location
          </Button>
          <Button variant="outline" size="sm" onClick={clearForm} className="max-md:order-last max-md:w-full max-md:px-2">
            <Eraser className="h-3.5 w-3.5" /> Clear form
          </Button>
          <Button size="sm" form="prediction-form" type="submit" disabled={loading} className="max-md:order-first max-md:w-full max-md:px-2">
            <Play className="h-3.5 w-3.5" /> {loading ? "Assessing…" : "Analyze location"}
          </Button>
        </div>
      </div>

      {isMockData && <DemoDataBanner compact variant="model-output" className="mb-3" />}

      <div className="grid gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-2">
          <CardHeader className="max-md:p-3 max-md:pb-2">
            <CardTitle className="flex items-center gap-2 max-md:text-[14px]">
              <MapPin className="h-4 w-4 text-muted-foreground" /> GPS point
            </CardTitle>
            <CardDescription className="max-md:hidden">
              Enter a latitude and longitude. The containing tehsil is looked up automatically — no
              environmental values are entered here.
            </CardDescription>
          </CardHeader>
          <CardContent className="max-md:p-3 max-md:pt-0">
            <div className="mb-5 space-y-1.5 max-md:mb-3 max-md:space-y-1">
              <Label className="text-[11px] text-muted-foreground">Sample point</Label>
              <Select value={preset} onValueChange={applyPreset}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a sample point" />
                </SelectTrigger>
                <SelectContent>
                  {PREDICTION_PRESETS.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[10px] text-muted-foreground">
                Sample points only fill latitude and longitude.
              </p>
            </div>

            <form id="prediction-form" onSubmit={form.handleSubmit(submit)} className="space-y-4 max-md:space-y-3" noValidate>
              <div className="grid grid-cols-2 gap-3 max-[339px]:grid-cols-1 max-md:gap-2">
                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="field-latitude" className="text-xs">
                    Latitude
                  </Label>
                  <Input
                    id="field-latitude"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="e.g. 27.7052"
                    aria-invalid={Boolean(latitudeError)}
                    aria-describedby={latitudeDescribedBy}
                    {...form.register("latitude")}
                    className="h-9 font-mono text-[12px]"
                  />
                  {latitudeError && (
                    <p id="latitude-error" className="text-[10px] text-destructive">
                      {latitudeError}
                    </p>
                  )}
                </div>
                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="field-longitude" className="text-xs">
                    Longitude
                  </Label>
                  <Input
                    id="field-longitude"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="e.g. 68.8574"
                    aria-invalid={Boolean(longitudeError)}
                    aria-describedby={longitudeDescribedBy}
                    {...form.register("longitude")}
                    className="h-9 font-mono text-[12px]"
                  />
                  {longitudeError && (
                    <p id="longitude-error" className="text-[10px] text-destructive">
                      {longitudeError}
                    </p>
                  )}
                </div>
              </div>

              {hasCoordinateHints && (
                <div id="coordinate-hints" className="space-y-1">
                  {outsidePakistanHint && (
                    <p className="text-[11px] font-medium text-signal-amber">
                      This point looks outside Pakistan.
                    </p>
                  )}
                  {swappedHint && (
                    <p className="text-[11px] font-medium text-signal-amber">
                      Latitude and longitude may be swapped.
                    </p>
                  )}
                </div>
              )}
            </form>

            <div className="mt-6 rounded-lg border border-border bg-surface-3 p-3.5 max-md:mt-3 max-md:p-3">
              <p className="text-[11px] font-semibold text-foreground max-md:text-[12px]">How this works</p>
              <ol className="mt-2 list-decimal space-y-1 pl-4 text-[11px] leading-relaxed text-muted-foreground max-md:mt-1 max-md:leading-snug">
                <li>You give a GPS point (latitude and longitude).</li>
                <li>FloodGuard finds the tehsil that contains it.</li>
                <li>
                  The Decision Tree classifies that tehsil from 14 stored terrain, rainfall and vegetation
                  features.
                </li>
              </ol>
            </div>
          </CardContent>
        </Card>

        <div className="xl:col-span-3">
          <div className="mb-3 flex items-center justify-between gap-3 max-md:mb-2 max-md:flex-wrap max-md:gap-1">
            <h2 className="fg-section-title">Assessment result</h2>
            {outcome?.status === "success" && (
              <span className="text-[11px] text-muted-foreground">
                {outcome.meta.isMock ? "Demo result" : "Tehsil-level result"} · {outcome.meta.observationPeriod}
              </span>
            )}
          </div>
          <div aria-live="polite" aria-busy={loading}>
            {loading ? (
              <div className="space-y-4">
                <LoadingSkeleton variant="card" className="h-48" />
                <LoadingSkeleton variant="card" className="h-32" />
                <LoadingSkeleton variant="table" />
              </div>
            ) : error ? (
              <Card className="p-5 max-md:p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-foreground max-md:text-[15px]">{error.title}</p>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">{error.message}</p>
                    <Button variant="outline" size="sm" className="mt-4 max-md:w-full" onClick={retry} disabled={loading}>
                      <RotateCcw className="h-3.5 w-3.5" /> Retry
                    </Button>
                  </div>
                </div>
              </Card>
            ) : outcome?.status === "success" ? (
              <PredictionResult assessment={outcome} />
            ) : outcome?.status === "outside_coverage" ? (
              <OutsideCoverageCard
                outcome={outcome}
                onPickAnother={() => setMapOpen(true)}
                onTrySample={trySampleLocation}
              />
            ) : (
              <Card className="min-h-[420px] max-md:min-h-[160px]">
                <EmptyState
                  icon={Activity}
                  title="No assessment yet"
                  description="Enter latitude and longitude, pick a point on the map, or choose a sample point, then choose Analyze location."
                  action={
                    <Button variant="outline" form="prediction-form" type="submit">
                      <Play className="h-4 w-4" /> Analyze location
                    </Button>
                  }
                />
              </Card>
            )}
          </div>
        </div>
      </div>

      <Dialog open={mapOpen} onOpenChange={setMapOpen}>
        <DialogContent
          className="max-w-4xl"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            mapButtonRef.current?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>Pick a location on the map</DialogTitle>
            <DialogDescription>
              Click anywhere on the map to use that point, or click a marker to copy its coordinates.
            </DialogDescription>
          </DialogHeader>
          <Suspense fallback={<LoadingSkeleton variant="map" className="h-[420px] max-md:h-[min(52svh,420px)] max-md:min-h-[240px]" />}>
            <PakistanMap
              variant="preview"
              heightClassName="h-[420px] max-md:h-[min(52svh,420px)] max-md:min-h-[240px]"
              onPreviewSelect={pickFromMap}
              onMapClick={pickFromPoint}
            />
          </Suspense>
        </DialogContent>
      </Dialog>
    </div>
  );
}
