"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Download, Eye, FileBarChart, FileText, Loader2, MapPinned, RotateCcw, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { ReportPreview } from "@/components/reports/report-preview";
import { ReportMapPicker, type ReportPickedLocation } from "@/components/reports/report-map-picker";
import { REPORT_TEMPLATES } from "@/data/mockReports";
import { DEMO_LOCATIONS, DISTRICTS_BY_PROVINCE, PROVINCES } from "@/data/locations";
import { api, IS_DEMO_MODE } from "@/lib/api";
import { tehsilForDemoLocation } from "@/lib/location-matching";
import { downloadDemoReportPdf } from "@/lib/pdf";
import { captureReportMapSnapshot } from "@/lib/report-map-snapshot";
import { useAppStore } from "@/lib/store/app-store";
import { cn, formatDate } from "@/lib/utils";
import {
  ApiError,
  type FloodAssessment,
  type Location,
  type ReportMapSnapshot,
  type ReportSection,
  type RiskReport,
} from "@/lib/types";

const SECTIONS: Array<{ id: ReportSection; label: string; description: string }> = [
  { id: "mapSnapshot", label: "Map snapshot", description: "Satellite view with river flows and picked location" },
  { id: "mlPrediction", label: "ML prediction summary", description: "Real Level 1 assessment when covered; demo otherwise" },
  { id: "exposure", label: "Exposure statistics", description: "Illustrative buildings and people" },
  { id: "riskFactors", label: "Risk factors", description: "Demo input factors" },
  { id: "recommendations", label: "Preparedness recommendations", description: "General guidance" },
];

const DEFAULT_LOCATION = DEMO_LOCATIONS.find((l) => l.id === "loc-sukkur") ?? DEMO_LOCATIONS[0];

export function ReportsWorkspace() {
  const { reports, addReport } = useAppStore();
  const [province, setProvince] = useState<string>("Sindh");
  const [district, setDistrict] = useState<string>("Sukkur");
  const [locationId, setLocationId] = useState<string>("loc-sukkur");
  const [latitude, setLatitude] = useState(DEFAULT_LOCATION.latitude.toFixed(5));
  const [longitude, setLongitude] = useState(DEFAULT_LOCATION.longitude.toFixed(5));
  const [tehsil, setTehsil] = useState(tehsilForDemoLocation(DEFAULT_LOCATION));
  const [customLocationName, setCustomLocationName] = useState<string | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [selectedSections, setSelectedSections] = useState<ReportSection[]>(SECTIONS.map((s) => s.id));
  const [includeMap, setIncludeMap] = useState(true);
  const [template, setTemplate] = useState("comprehensive");
  const [generating, setGenerating] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [provinceFilter, setProvinceFilter] = useState("All provinces");
  const [previewReport, setPreviewReport] = useState<RiskReport | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const previewOpener = useRef<HTMLButtonElement | null>(null);
  const [invalidId, setInvalidId] = useState("");
  const coordinateError = invalidId === "report-latitude" || invalidId === "report-longitude";

  function invalidProps(id: string) {
    return error && invalidId === id
      ? { "aria-invalid": true, "aria-describedby": "report-validation" }
      : {};
  }
  function showError(id: string, message: string) {
    setError(message);
    if (!window.matchMedia("(min-width: 1024px)").matches) return;
    setInvalidId(id);
    requestAnimationFrame(() => document.getElementById(id)?.focus());
  }

  const mapButtonRef = useRef<HTMLButtonElement>(null);

  const filteredReports = useMemo(() => reports.filter((report) => {
    if (statusFilter !== "All statuses" && report.status !== statusFilter) return false;
    if (provinceFilter !== "All provinces" && report.province !== provinceFilter) return false;
    return true;
  }), [reports, statusFilter, provinceFilter]);

  const knownDistricts = DISTRICTS_BY_PROVINCE[province] ?? [];
  const districts = customLocationName && district && !knownDistricts.includes(district)
    ? [district, ...knownDistricts] : knownDistricts;
  const locations = DEMO_LOCATIONS.filter((l) => l.province === province);
  const selectedLocation = DEMO_LOCATIONS.find((l) => l.id === locationId);
  const locationName = selectedLocation?.name ?? customLocationName ?? "Demo location";
  const reportTemplate = REPORT_TEMPLATES.find((item) => item.id === template);
  const includedSections = SECTIONS.filter(({ id }) => selectedSections.includes(id));

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const latitude = Number(query.get("lat"));
    const longitude = Number(query.get("lng"));
    const name = query.get("name");
    if (!name || !(latitude >= 23 && latitude <= 38 && longitude >= 60 && longitude <= 78)) return;
    setLatitude(latitude.toFixed(5));
    setLongitude(longitude.toFixed(5));
    setLocationId("custom-picked");
    setCustomLocationName(name);
    setTehsil(name);
    setProvince(query.get("province") ?? "");
    setDistrict(query.get("district") ?? "");
  }, []);

  function applyDemoLocation(location: Location) {
    setProvince(location.province);
    setDistrict(location.district ?? DISTRICTS_BY_PROVINCE[location.province]?.[0] ?? "—");
    setLocationId(location.id);
    setLatitude(location.latitude.toFixed(5));
    setLongitude(location.longitude.toFixed(5));
    setTehsil(tehsilForDemoLocation(location));
    setCustomLocationName(null);
    setError("");
  }

  function handleProvinceChange(value: string) {
    setProvince(value);
    setDistrict(DISTRICTS_BY_PROVINCE[value]?.[0] ?? "—");
    const nextLocation = DEMO_LOCATIONS.find((l) => l.province === value);
    if (nextLocation) {
      setLocationId(nextLocation.id);
      setLatitude(nextLocation.latitude.toFixed(5));
      setLongitude(nextLocation.longitude.toFixed(5));
      setTehsil(tehsilForDemoLocation(nextLocation));
    } else {
      setLocationId("");
      setTehsil("");
    }
    setCustomLocationName(null);
    setError("");
  }

  function handleDistrictChange(value: string) {
    setDistrict(value);
    const nextLocation = DEMO_LOCATIONS.find((l) => l.province === province && l.district === value);
    if (nextLocation) applyDemoLocation(nextLocation);
    else setError("");
  }

  function handleLocationChange(value: string) {
    if (value === "custom-picked") return;
    const nextLocation = DEMO_LOCATIONS.find((l) => l.id === value);
    if (nextLocation) applyDemoLocation(nextLocation);
    else {
      setLocationId(value);
      setError("");
    }
  }

  function applyPickedLocation(selection: ReportPickedLocation) {
    const latText = selection.latitude.toFixed(5);
    const lngText = selection.longitude.toFixed(5);
    setLatitude(latText);
    setLongitude(lngText);
    setError("");

    const matchedLocation = selection.locationId
      ? DEMO_LOCATIONS.find((l) => l.id === selection.locationId)
      : undefined;

    if (matchedLocation) {
      setProvince(matchedLocation.province);
      setDistrict(matchedLocation.district ?? DISTRICTS_BY_PROVINCE[matchedLocation.province]?.[0] ?? "—");
      setLocationId(matchedLocation.id);
      setTehsil(selection.tehsil ?? tehsilForDemoLocation(matchedLocation));
      setCustomLocationName(null);
    } else {
      if (selection.province && PROVINCES.includes(selection.province)) {
        setProvince(selection.province);
        const nextDistricts = DISTRICTS_BY_PROVINCE[selection.province] ?? [];
        if (selection.district && nextDistricts.includes(selection.district)) {
          setDistrict(selection.district);
        } else if (nextDistricts[0]) {
          setDistrict(nextDistricts[0]);
        }
      } else if (selection.district) {
        setDistrict(selection.district);
      }
      if (selection.tehsil) setTehsil(selection.tehsil);
      setLocationId("custom-picked");
      setCustomLocationName(selection.name ?? `Picked point (${latText}, ${lngText})`);
    }

    setMapOpen(false);
    toast.success("Location set from map", {
      description: selection.matched
        ? `${selection.name ?? "Selected point"} · ${latText}, ${lngText}`
        : `Custom point · ${latText}, ${lngText}`,
    });
  }

  function toggleSection(id: ReportSection) {
    setSelectedSections((prev) => prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]);
    setError("");
  }

  function applyTemplate(id: string) {
    if (window.matchMedia("(min-width: 1024px)").matches) setError("");
    setTemplate(id);
    if (id === "comprehensive") setSelectedSections(SECTIONS.map((s) => s.id));
    if (id === "screening") setSelectedSections(["mlPrediction", "exposure"]);
    if (id === "preparedness") setSelectedSections(["riskFactors", "recommendations"]);
    toast.info("Demo template applied");
  }

  async function generate(event: React.MouseEvent<HTMLButtonElement>) {
    previewOpener.current = event.currentTarget;
    if (!locationId || selectedSections.length === 0) {
      showError(!locationId ? "reports-analysis-location" : "report-first-section", "Choose an analysis location and at least one report section.");
      return;
    }
    const parsedLatitude = Number(latitude);
    const parsedLongitude = Number(longitude);
    const coordinatesValid =
      latitude.trim() !== "" &&
      longitude.trim() !== "" &&
      Number.isFinite(parsedLatitude) &&
      Number.isFinite(parsedLongitude) &&
      parsedLatitude >= -90 &&
      parsedLatitude <= 90 &&
      parsedLongitude >= -180 &&
      parsedLongitude <= 180;
    if (!coordinatesValid) {
      const badLatitude = !latitude.trim() || !Number.isFinite(parsedLatitude) || Math.abs(parsedLatitude) > 90;
      showError(badLatitude ? "report-latitude" : "report-longitude", "Enter a valid latitude (-90 to 90) and longitude (-180 to 180).");
      return;
    }
    setError("");
    setGenerating(true);
    try {
      let assessment: FloodAssessment | undefined;
      let assessmentNote: string | undefined;

      if (IS_DEMO_MODE) {
        assessmentNote = "Demo mode is on — this report uses illustrative demo model values only.";
      } else if (Number.isFinite(parsedLatitude) && Number.isFinite(parsedLongitude)) {
        try {
          const outcome = await api.assess({
            latitude: parsedLatitude,
            longitude: parsedLongitude,
          });
          if (outcome.status === "success" && !outcome.meta.isMock) {
            assessment = outcome;
          } else if (outcome.status === "outside_coverage") {
            assessmentNote = `No Level 1 assessment embedded: ${outcome.message}`;
          } else {
            assessmentNote = "No real Level 1 assessment embedded — only a mock result was available.";
          }
        } catch (err) {
          assessmentNote =
            err instanceof ApiError
              ? `Real Level 1 assessment unavailable: ${err.message}`
              : "Real Level 1 assessment unavailable because the backend could not be reached.";
        }
      } else {
        assessmentNote = "No usable coordinates for the selected location — demo values only.";
      }

      const report = await api.generateReport({
        province, district: district || "—", locationName, sections: selectedSections,
      });
      const enriched: RiskReport = {
        ...report,
        title: IS_DEMO_MODE ? report.title : `${locationName} - Flood assessment`,
        assessment,
        assessmentNote,
        latitude: parsedLatitude,
        longitude: parsedLongitude,
        tehsil: assessment?.location.tehsilName ?? (tehsil.trim() || undefined),
        tehsilCode: assessment?.location.tehsilCode,
      };
      addReport(enriched);
      toast.success(assessment ? "Report generated with real Level 1 assessment" : "Demo report generated", {
        description: assessment
          ? `${assessment.location.tehsilName} · ${assessment.prediction.predictedCategory} · other sections are demo.`
          : assessmentNote ?? "Preview is ready — download a sample PDF.",
      });
      setPreviewReport(enriched);
      setPreviewOpen(true);
    } catch {
      toast.error("Report generation failed", { description: "The local demo adapter could not create the report." });
    } finally {
      setGenerating(false);
    }
  }

  async function download(report: RiskReport) {
    if (downloadingId) return;
    setDownloadingId(report.id);
    const wantsSnapshot = includeMap && report.sections.includes("mapSnapshot");
    let toastId: string | number | undefined;
    try {
      let snapshot: ReportMapSnapshot | null = null;
      if (wantsSnapshot) {
        toastId = toast.loading("Capturing map snapshot…", {
          description: "Waiting for imagery tiles and river overlays to finish rendering.",
        });
        try {
          snapshot = await captureReportMapSnapshot(report);
        } catch {
          snapshot = null;
        } finally {
          if (toastId !== undefined) toast.dismiss(toastId);
        }
      }
      downloadDemoReportPdf(report, report.sections, includeMap, snapshot);
      toast.success("PDF downloaded", {
        description: report.assessment
          ? `${report.id} · includes a real Level 1 assessment for ${report.assessment.location.tehsilName}; other sections demo.`
          : `${report.id} · clearly marked as demo.`,
      });
    } catch {
      if (toastId !== undefined) toast.dismiss(toastId);
      toast.error("PDF export failed", {
        description: "The map snapshot or PDF renderer could not complete.",
      });
    } finally {
      setDownloadingId(null);
    }
  }

  function resetForm() {
    setProvince("Sindh"); setDistrict("Sukkur"); setLocationId("loc-sukkur");
    setLatitude(DEFAULT_LOCATION.latitude.toFixed(5));
    setLongitude(DEFAULT_LOCATION.longitude.toFixed(5));
    setTehsil(tehsilForDemoLocation(DEFAULT_LOCATION));
    setCustomLocationName(null);
    setSelectedSections(SECTIONS.map((s) => s.id)); setIncludeMap(true); setTemplate("comprehensive");
    setError("");
    toast.info("Report form reset");
  }

  return (
    <div className="fg-page">
      <div className="fg-page-header">
        <div className="min-w-0">
          <h1 className="text-[20px] font-semibold tracking-tight text-foreground">Reports</h1>
          <p className="mt-1 text-[12px] text-muted-foreground">Browser PDF export</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 max-md:grid max-md:w-full max-md:grid-cols-2 max-md:gap-2">
          <Button ref={mapButtonRef} variant="outline" size="sm" className="max-md:order-2 max-md:w-full max-md:px-1.5 max-md:[&_svg]:hidden" onClick={() => setMapOpen(true)}>
            <MapPinned className="h-3.5 w-3.5" /> Pick on map
          </Button>
          <Button variant="outline" size="sm" className="max-md:order-3 max-md:w-full max-md:px-1.5 max-md:[&_svg]:hidden" onClick={resetForm}><RotateCcw className="h-3.5 w-3.5" /> Reset form</Button>
          <Button size="sm" className="max-md:order-first max-md:col-span-2 max-md:w-full max-md:px-1.5 max-md:[&_svg]:hidden" onClick={generate} disabled={generating}>
            <FileBarChart className="h-3.5 w-3.5" /> {generating ? "Generating…" : "Generate report"}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(21rem,40%)_minmax(0,1fr)] lg:items-stretch xl:gap-6">
        <Card className="min-w-0">
          <CardHeader className="max-md:p-3 max-md:pb-2">
            <CardTitle className="flex items-center gap-2 max-md:text-[14px] lg:text-lg"><Settings2 className="h-4 w-4 text-muted-foreground" /> Report configuration</CardTitle>
            <CardDescription className="max-md:hidden lg:text-sm">Select the demo scope and content to include.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 max-md:space-y-2 max-md:p-3 max-md:pt-0 lg:space-y-4">
            <div className="space-y-1.5 max-md:space-y-1">
              <Label htmlFor="reports-template">Template</Label>
              <Select value={template} onValueChange={applyTemplate}>
                <SelectTrigger id="reports-template" className="max-md:h-auto max-md:min-h-11 max-md:gap-2 max-md:text-left max-md:[&>span]:whitespace-normal"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {REPORT_TEMPLATES.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <p className="text-[10px] lg:text-xs text-muted-foreground max-md:hidden">{reportTemplate?.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-4 max-[339px]:grid-cols-1 max-md:gap-y-3 sm:grid-cols-2 sm:gap-4 lg:border-t lg:pt-5">
              <h3 className="col-span-2 hidden font-semibold lg:block">Geographic scope</h3>
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="reports-province">Province</Label>
                <Select value={province} onValueChange={handleProvinceChange}>
                  <SelectTrigger id="reports-province" className="max-md:h-auto max-md:min-h-11 max-md:gap-2 max-md:text-left max-md:[&>span]:whitespace-normal"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PROVINCES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="reports-district">District</Label>
                <Select value={district} onValueChange={handleDistrictChange}>
                  <SelectTrigger id="reports-district" className="max-md:h-auto max-md:min-h-11 max-md:gap-2 max-md:text-left max-md:[&>span]:whitespace-normal"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {districts.length > 0 ? districts.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>) : <SelectItem value="—">—</SelectItem>}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reports-analysis-location">Analysis location</Label>
              <Select value={locationId} onValueChange={handleLocationChange}>
                <SelectTrigger id="reports-analysis-location" {...invalidProps("reports-analysis-location")} className="max-md:h-auto max-md:min-h-11 max-md:gap-2 max-md:text-left max-md:[&>span]:whitespace-normal"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {locations.length > 0 ? locations.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>) : <SelectItem value="">No demo location</SelectItem>}
                  {customLocationName && <SelectItem value="custom-picked">{customLocationName}</SelectItem>}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-4 max-[339px]:grid-cols-1 max-md:gap-y-3 sm:grid-cols-2 sm:gap-4">
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="report-latitude">Latitude</Label>
                <Input
                  id="report-latitude" {...invalidProps("report-latitude")}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={latitude}
                  onChange={(event) => { setLatitude(event.target.value); setError(""); }}
                  className="h-9 font-mono text-[12px]"
                />
              </div>
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="report-longitude">Longitude</Label>
                <Input
                  id="report-longitude" {...invalidProps("report-longitude")}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={longitude}
                  onChange={(event) => { setLongitude(event.target.value); setError(""); }}
                  className="h-9 font-mono text-[12px]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              {error && coordinateError && <p id="report-validation" role="alert" className="hidden text-sm text-destructive lg:block">{error}</p>}
              <Label htmlFor="report-tehsil">Tehsil</Label>
              <Input
                id="report-tehsil"
                type="text"
                autoComplete="off"
                value={tehsil}
                onChange={(event) => { setTehsil(event.target.value); setError(""); }}
                placeholder="Matched tehsil"
                className="h-9 text-[12px]"
              />
            </div>

            <div className="space-y-2 lg:border-t lg:pt-5">
              <Label className="lg:text-base lg:font-semibold">Included sections</Label>
              <div className="space-y-0.5 rounded-lg border border-border p-1.5 max-md:space-y-0 max-md:rounded-none max-md:border-0 max-md:p-0 max-md:divide-y max-md:divide-border lg:border-0 lg:p-0">
                {SECTIONS.map((section) => (
                  <label key={section.id} className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 transition-colors hover:bg-accent/60 max-md:min-h-11 max-md:items-center max-md:gap-2.5 max-md:px-1 max-md:py-1.5">
                    <Checkbox {...(section.id === SECTIONS[0].id ? { id: "report-first-section", ...invalidProps("report-first-section") } : {})} checked={selectedSections.includes(section.id)} onCheckedChange={() => toggleSection(section.id)} className="mt-0.5 max-md:mt-0" />
                    <span className="max-md:min-w-0 max-md:flex-1">
                      <span className="block text-[12px] font-medium max-md:text-[13px] lg:text-sm">{section.label}</span>
                      <span className="block text-[10px] lg:text-xs text-muted-foreground max-md:hidden">{section.description}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface-3 px-3 py-2 text-[11px] lg:text-xs max-md:min-h-11 max-md:gap-2.5 max-md:py-2 max-md:text-[13px]">
              <Checkbox checked={includeMap} onCheckedChange={(v) => setIncludeMap(Boolean(v))} /> Include map snapshot in PDF
            </label>

            {error && <p className="text-xs font-medium text-destructive lg:hidden">{error}</p>}

            {generating && <LoadingSkeleton variant="card" className="h-20 lg:hidden" />}
            <Button className="hidden h-10 w-full lg:inline-flex" onClick={generate} disabled={generating}>
              {generating ? <Loader2 className="motion-safe:animate-spin" /> : <FileBarChart />}
              {generating ? "Generating…" : "Generate report"}
            </Button>
            {error && !coordinateError && <p id="report-validation" role="alert" className="hidden text-sm text-destructive lg:block">{error}</p>}
          </CardContent>
        </Card>

        <div className="min-w-0 lg:flex lg:flex-col lg:gap-5">
          <section aria-labelledby="report-summary" className="hidden border-y border-border py-5 lg:block">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="report-summary" className="text-lg font-semibold tracking-tight">Report summary</h2>
              <span className="text-sm tabular-nums text-muted-foreground" role="status">
                {includedSections.length} of {SECTIONS.length} sections
              </span>
            </div>
            <div className="mt-4 grid gap-4 xl:grid-cols-2 xl:gap-6">
              <div className="min-w-0 break-words">
                <h3 className="text-xl font-semibold tracking-tight">{locationId ? locationName : "Choose a location"}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{[district, province].filter(Boolean).join(", ")}</p>
                <p className="mt-1 font-mono text-[13px] text-muted-foreground">{latitude || "—"}, {longitude || "—"}</p>
                <p className="mt-3 text-sm font-medium">{reportTemplate?.name}</p>
              </div>
              <ul className="space-y-1.5 text-sm xl:border-l xl:pl-5">
                {includedSections.map(({ id, label }) => (
                  <li key={id} className="flex items-start gap-2 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150">
                    <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                    {label}{id === "mapSnapshot" && !includeMap && " (preview only)"}
                  </li>
                ))}
                {!includedSections.length && <li className="text-muted-foreground">Choose a section to include.</li>}
              </ul>
            </div>
            <p className="mt-4 text-[13px] text-muted-foreground">
              {generating ? "Preparing your report…" : "Generate the report to preview it before downloading the PDF."}
            </p>
            {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
          </section>
          <Card className="lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0 max-md:flex-col max-md:items-stretch max-md:gap-2 max-md:p-3">
              <div className="min-w-0">
                <CardTitle className="flex items-center gap-2 max-md:text-[14px] lg:text-lg"><FileText className="h-4 w-4 text-muted-foreground" /> Report history</CardTitle>
                <CardDescription className="mt-1 max-md:hidden lg:text-[13px]">Reports generated in this session.</CardDescription>
              </div>
              <div className="flex flex-wrap gap-2 max-md:grid max-md:w-full max-md:grid-cols-2 max-md:gap-2 max-[339px]:grid-cols-1">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger aria-label="Filter by status" className="h-8 w-36 text-xs max-md:h-11 max-md:w-full max-md:text-[13px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All statuses">All statuses</SelectItem>
                    <SelectItem value="Ready">Ready</SelectItem>
                    <SelectItem value="Draft">Draft</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={provinceFilter} onValueChange={setProvinceFilter}>
                  <SelectTrigger aria-label="Filter by province" className="h-8 w-44 text-xs max-md:h-11 max-md:w-full max-md:text-[13px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All provinces">All provinces</SelectItem>
                    {PROVINCES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="px-0 lg:h-0 lg:flex-auto lg:overflow-y-auto lg:pb-0">
              {filteredReports.length > 0 ? (
                <Table className="max-md:table-fixed lg:table-fixed lg:[&_th]:text-xs lg:[&_td]:py-3 lg:[&_tr]:focus-within:bg-surface-3/60">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="max-md:px-2">Report</TableHead>
                      <TableHead className="max-md:hidden lg:w-24 lg:max-xl:hidden">Status</TableHead>
                      <TableHead className="max-md:hidden lg:w-28 lg:max-xl:hidden">Generated</TableHead>
                      <TableHead className="text-right max-md:w-[108px] max-md:px-3 lg:w-28">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredReports.map((report) => (
                      <TableRow key={report.id}>
                        <TableCell className="max-md:py-3 max-md:pr-0">
                          <p className="text-sm font-medium max-md:break-words md:max-lg:max-w-[240px] md:max-lg:truncate md:max-lg:text-xs lg:[overflow-wrap:anywhere]">{report.title}</p>
                          <p className="mt-1 text-xs text-muted-foreground">{report.id} · {report.province}</p>
                          <p className="mt-1 text-xs text-muted-foreground md:hidden lg:max-xl:block">
                            {formatDate(report.generatedAt, "dd MMM yyyy")} · <span className="font-medium text-foreground">{report.status}</span>
                          </p>
                        </TableCell>
                        <TableCell className="max-md:hidden lg:max-xl:hidden">
                          <Badge variant={report.status === "Ready" ? "brand" : "secondary"} className="text-[10px] lg:text-xs">{report.status}</Badge>
                        </TableCell>
                        <TableCell className="text-[11px] lg:text-xs text-muted-foreground max-md:hidden lg:max-xl:hidden">{formatDate(report.generatedAt, "dd MMM yyyy")}</TableCell>
                        <TableCell className="text-right max-md:px-2">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-7 w-7 max-md:h-11 max-md:w-11 lg:size-9" title="Preview" aria-label={`Preview report for ${report.title}`} onClick={(event) => { previewOpener.current = event.currentTarget; setPreviewReport(report); setPreviewOpen(true); }}><Eye className="h-3.5 w-3.5 max-md:h-4 max-md:w-4" /></Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 max-md:h-11 max-md:w-11 lg:size-9" title="Download PDF" aria-label={`Download PDF for ${report.title}`} disabled={downloadingId === report.id} onClick={() => void download(report)}>{downloadingId === report.id && <Loader2 className="hidden lg:block motion-safe:animate-spin" />}<Download className={cn("h-3.5 w-3.5 max-md:h-4 max-md:w-4", downloadingId === report.id && "lg:hidden")} /></Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="px-5 py-12 text-center text-xs text-muted-foreground lg:text-sm">
                  {reports.length ? "No reports match the selected filters." : "No reports generated yet."}
                  {reports.length > 0 && <Button variant="link" className="mx-auto mt-2 hidden lg:flex" onClick={() => { setStatusFilter("All statuses"); setProvinceFilter("All provinces"); }}>
                    Clear filters
                  </Button>}
                </div>
              )}
              <p className="px-5 pb-4 pt-3 text-[10px] lg:text-xs text-muted-foreground max-md:px-4 max-md:text-[12px]">{filteredReports.length} {filteredReports.length === 1 ? "record" : "records"} shown.</p>
            </CardContent>
          </Card>
        </div>
      </div>

      <ReportMapPicker
        open={mapOpen}
        onOpenChange={setMapOpen}
        onApply={applyPickedLocation}
        returnFocusRef={mapButtonRef}
      />

      <ReportPreview
        report={previewReport}
        downloading={Boolean(downloadingId)}
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        returnFocusRef={previewOpener}
        onDownload={() => previewReport && download(previewReport)}
      />
    </div>
  );
}
