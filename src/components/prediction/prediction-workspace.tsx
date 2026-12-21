"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, Eraser, Loader2, LocateFixed, MapPinned, Play, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DemoDataBanner } from "@/components/common/demo-data-banner";
import { LocationSearch } from "@/components/map/location-search";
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
  const [searchVersion, setSearchVersion] = useState(0);
  const [locating, setLocating] = useState(false);
  const locationRequest = useRef(0);

  // A manually picked point must not retain a previous city or be overwritten
  // by a delayed browser geolocation response.
  function resetDesktopSearch(clearSearch = true) {
    if (!window.matchMedia("(min-width: 1024px)").matches) return;
    locationRequest.current++;
    setLocating(false);
    if (clearSearch) setSearchVersion(version => version + 1);
  }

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
      const result = await api.assess({ ...req, includeExplanation: true });
      if (requestId !== activeRequestRef.current) return;
      setOutcome(result);
    } catch (err) {
      if (requestId !== activeRequestRef.current) return;
      if (
        err instanceof ApiError &&
        (err.field === "latitude" || err.field === "longitude") &&
        (err.httpStatus === 400 || err.httpStatus === 422)
      ) {
        form.setError(err.field, { type: "server", message: err.message });
        setError({ title: "Invalid coordinates", message: err.message });

      } else {
        setError(classifyFailure(err));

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
    resetDesktopSearch();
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
    const desktop = window.matchMedia("(min-width: 1024px)").matches;
    const request = ++locationRequest.current;
    if (desktop) setLocating(true);
    try {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (desktop && request !== locationRequest.current) return;
          if (desktop) {
            setLocating(false);
            setSearchVersion(version => version + 1);
          }
          const { latitude, longitude } = position.coords;
          form.setValue("latitude", latitude.toFixed(5), { shouldValidate: true });
          form.setValue("longitude", longitude.toFixed(5), { shouldValidate: true });
          setPreset("");
          toast.success("Coordinates set from your device");
        },
        (geoError) => {
          if (desktop && request !== locationRequest.current) return;
          setLocating(false);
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
      setLocating(false);
      toast.error("Location unavailable", {
        description: "Could not read your location in this browser. Enter coordinates manually.",
      });
    }
  }

  function clearForm() {
    resetDesktopSearch();
    cancelPending();
    form.reset(EMPTY_VALUES);
    setOutcome(null);
    setError(null);
    setPreset("");
    lastRequestRef.current = null;
    toast.info("Form cleared");
    if (window.matchMedia("(min-width: 1024px)").matches) form.setFocus("latitude");
  }

  function pickFromMap(item: ActiveSelection) {
    resetDesktopSearch();
    form.setValue("latitude", item.latitude.toFixed(5), { shouldValidate: true });
    form.setValue("longitude", item.longitude.toFixed(5), { shouldValidate: true });
    setPreset("");
    setMapOpen(false);
    toast.success("Coordinates set from map", {
      description: `${item.name} selected (${formatCoordinatePair(item.latitude, item.longitude)}).`,
    });
  }

  function pickFromPoint(coords: { latitude: number; longitude: number }, fromSearch = false) {
    resetDesktopSearch(!fromSearch);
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
    : "Historical flood frequency by tehsil";


  const resultRef = useRef<HTMLDivElement>(null);
  const [slow, setSlow] = useState(false);
  const point: [number, number] | undefined = latNumber !== null && lngNumber !== null &&
    Math.abs(latNumber) <= 90 && Math.abs(lngNumber) <= 180 ? [latNumber, lngNumber] : undefined;

  useEffect(() => {
    if (!loading) { setSlow(false); return; }
    const timer = window.setTimeout(() => setSlow(true), 5000);
    return () => window.clearTimeout(timer);
  }, [loading]);

  useEffect(() => {
    if (outcome || error) resultRef.current?.focus();
  }, [outcome, error]);

  useEffect(() => {
    const previous = lastRequestRef.current;
    if (previous && (latNumber !== previous.latitude || lngNumber !== previous.longitude)) {
      cancelPending();
      setOutcome(null);
      setError(null);
      lastRequestRef.current = null;
    }
  }, [latNumber, lngNumber]);

  function editLocation() {
    setOutcome(null);
    setError(null);
    requestAnimationFrame(() => form.setFocus("latitude"));
  }

  return (
    <div className="fg-page space-y-5 md:py-7">
      <div>
        <h1 className="atlas-title">AI Prediction</h1>
        <p className="atlas-caption">{subtitle} · 2022–2025</p>
      </div>
      {isMockData && <DemoDataBanner compact variant="model-output" />}
      {outcome ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-y py-2 lg:py-3">
          <span className="hidden text-sm text-muted-foreground lg:block">Selected point</span>
          <span className="fg-mono lg:mr-auto lg:pl-2 lg:text-sm">{latitudeRaw}, {longitudeRaw}</span>
          <Button variant="outline" onClick={editLocation}>Edit location</Button>
        </div>
      ) : (
        <div className="grid min-w-0 gap-4 md:grid-cols-[minmax(320px,36%)_1fr] md:grid-rows-[auto_1fr] md:gap-x-6 lg:grid-cols-[clamp(350px,36%,460px)_minmax(0,1fr)] lg:gap-y-5 xl:gap-x-8">
          <div className="relative z-10 min-w-0 space-y-3">
            <h2 className="fg-section-title">Select a location</h2>
            <LocationSearch key={searchVersion} onSelect={coords => pickFromPoint(coords, true)} placeholder="Search city or district…" className="lg:[&_input]:h-11" showOnlineOption />
          </div>
          <div className="relative isolate min-h-[clamp(250px,35dvh,380px)] md:col-start-2 md:row-span-2 md:row-start-1 md:min-h-[clamp(480px,58vh,720px)] lg:min-h-[clamp(480px,65dvh,720px)]">
            <PakistanMap variant="preview" heightClassName="!absolute inset-0 rounded-xl"
              point={point} onPreviewSelect={pickFromMap} onMapClick={pickFromPoint} />
            <Button variant="outline" className="absolute left-3 top-3 z-10" ref={mapButtonRef} onClick={() => setMapOpen(true)}>
              <MapPinned />Expand map
            </Button>
            <div className="pointer-events-none absolute right-3 top-3 z-10 hidden h-9 items-center rounded-lg border bg-card px-3 text-[13px] shadow-sm lg:flex">
              {point ? <span className="font-mono">{formatCoordinatePair(...point)}</span> : "Click the map to select a point"}
            </div>
          </div>
          <div className="min-w-0 space-y-4">

            <form id="prediction-form" onSubmit={form.handleSubmit(submit)} className="space-y-4 max-md:space-y-3" noValidate>
              <div className="grid grid-cols-2 gap-3 max-[339px]:grid-cols-1 max-md:gap-2">
                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="field-latitude" className="text-xs lg:text-sm">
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
                    {...form.register("latitude", { onChange: () => { resetDesktopSearch(); setPreset(""); } })}
                    className="h-11 font-mono text-sm"
                  />
                  {latitudeError && (
                    <p role="alert" id="latitude-error" className="text-xs text-destructive">
                      {latitudeError}
                    </p>
                  )}
                </div>
                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="field-longitude" className="text-xs lg:text-sm">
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
                    {...form.register("longitude", { onChange: () => { resetDesktopSearch(); setPreset(""); } })}
                    className="h-11 font-mono text-sm"
                  />
                  {longitudeError && (
                    <p role="alert" id="longitude-error" className="text-xs text-destructive">
                      {longitudeError}
                    </p>
                  )}
                </div>
              </div>

              {hasCoordinateHints && (
                <div id="coordinate-hints" className="space-y-1">
                  {outsidePakistanHint && (
                    <p className="text-sm font-medium text-signal-amber">
                      This point looks outside Pakistan.
                    </p>
                  )}
                  {swappedHint && (
                    <p className="text-sm font-medium text-signal-amber">
                      Latitude and longitude may be swapped.
                    </p>
                  )}
                </div>
              )}
            </form>

            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={useMyLocation} disabled={locating}>
                {locating ? <><Loader2 className="motion-safe:animate-spin" />Locating…</> : <><LocateFixed />Use my location</>}
              </Button>
              <Button variant="ghost" className="lg:ml-auto" onClick={clearForm}><Eraser />Clear</Button>
            </div>
            <div className="mb-5 space-y-1.5 max-md:mb-3 max-md:space-y-1 lg:space-y-2 lg:border-t lg:pt-4">
              <Label className="text-sm text-muted-foreground lg:text-foreground">Sample point</Label>
              <Select value={preset} onValueChange={applyPreset}>
                <SelectTrigger aria-label="Sample point" className="h-11">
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
              <p className="text-xs text-muted-foreground lg:text-[13px]">
                Sample points only fill latitude and longitude.
              </p>

            </div>
            <Button className="h-12 w-full" form="prediction-form" type="submit" disabled={loading}>
              {loading && <Loader2 className="hidden motion-safe:animate-spin lg:block" />}
              <Play className={loading ? "lg:hidden" : undefined} />{loading ? "Assessing…" : "Analyze location"}
            </Button>
            {slow && loading && <p role="status" className="hidden text-sm text-muted-foreground lg:block">Still waiting for the assessment service. Startup can take a moment.</p>}
            <p className="text-sm leading-relaxed text-muted-foreground">
              Choose a point on the map or enter coordinates. The Decision Tree uses 14 stored environmental features to classify the entire tehsil containing that point.
            </p>
          </div>
        </div>
      )}
      <div role="status" className="sr-only">
        {loading ? "Assessing location" : outcome?.status === "success" ? outcome.location.tehsilName + " · " + outcome.prediction.predictedCategory : outcome ? "Outside coverage" : ""}
      </div>
      {(loading || error || outcome) && (
        <div tabIndex={-1} ref={resultRef} className={loading ? "scroll-mt-20 focus:outline-none lg:hidden" : "scroll-mt-20 focus:outline-none lg:motion-safe:animate-in lg:motion-safe:fade-in lg:duration-200"}>
          <div className="mb-3 flex items-center justify-between gap-3 max-md:mb-2 max-md:flex-wrap max-md:gap-1">
            <h2 className="fg-section-title">Assessment result</h2>
          </div>
          <div aria-live="polite" aria-busy={loading}>
            {loading ? (
              <div className="space-y-4">
                <p role="status">{slow ? "Still waiting for the assessment service. Startup can take a moment." : "Assessing this location…"}</p>
                <LoadingSkeleton variant="card" className="h-48" />
                <LoadingSkeleton variant="card" className="h-32" />
                <LoadingSkeleton variant="table" />
              </div>
            ) : error ? (
              <Card role="alert" className="p-5 max-md:p-4">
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
                onPickAnother={editLocation}
                onTrySample={trySampleLocation}
              />
            ) : null}
          </div>
        </div>
      )}
      <Dialog open={mapOpen} onOpenChange={setMapOpen}>
        <DialogContent
          className="max-w-4xl lg:max-h-[94dvh] lg:max-w-[min(1120px,92vw)] lg:overflow-y-auto lg:gap-5"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            mapButtonRef.current?.focus();
          }}
        >
          <DialogHeader className="lg:pr-12">
            <DialogTitle className="lg:text-xl">Pick a location on the map</DialogTitle>
            <DialogDescription className="lg:text-sm">
              Click anywhere on the map to use that point, or click a marker to copy its coordinates.
            </DialogDescription>
          </DialogHeader>
          <Suspense fallback={<LoadingSkeleton variant="map" className="h-[420px] lg:h-[clamp(280px,calc(94dvh-150px),720px)] max-md:h-[min(52svh,420px)] max-md:min-h-[240px]" />}>
            <PakistanMap
              variant="preview"
              heightClassName="h-[420px] lg:h-[clamp(280px,calc(94dvh-150px),720px)] max-md:h-[min(52svh,420px)] max-md:min-h-[240px]"
              point={point} onPreviewSelect={pickFromMap}
              onMapClick={pickFromPoint}
            />
          </Suspense>
        </DialogContent>
      </Dialog>
    </div>
  );
}
