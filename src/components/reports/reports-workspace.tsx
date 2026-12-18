"use client";

import { useMemo, useState } from "react";
import { Download, Eye, FileBarChart, FileText, RotateCcw, Settings2 } from "lucide-react";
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
import { DEMO_REPORTS, REPORT_TEMPLATES } from "@/data/mockReports";
import { DEMO_LOCATIONS, DISTRICTS_BY_PROVINCE, PROVINCES } from "@/data/locations";
import { api, IS_DEMO_MODE } from "@/lib/api";
import { downloadDemoReportPdf } from "@/lib/pdf";
import { useAppStore } from "@/lib/store/app-store";
import { cn, formatDate } from "@/lib/utils";
import { ApiError, type FloodAssessment, type ReportSection, type RiskReport } from "@/lib/types";

const SECTIONS: Array<{ id: ReportSection; label: string; description: string }> = [
  { id: "mapSnapshot", label: "Map snapshot", description: "Schematic demo map preview" },
  { id: "mlPrediction", label: "ML prediction summary", description: "Real Level 1 assessment when covered; demo otherwise" },
  { id: "exposure", label: "Exposure statistics", description: "Illustrative buildings and people" },
  { id: "riskFactors", label: "Risk factors", description: "Demo input factors" },
  { id: "recommendations", label: "Preparedness recommendations", description: "General guidance" },
];

export function ReportsWorkspace() {
  const { reports, addReport } = useAppStore();
  const [province, setProvince] = useState<string>("Sindh");
  const [district, setDistrict] = useState<string>("Sukkur");
  const [locationId, setLocationId] = useState<string>("loc-sukkur");
  const [selectedSections, setSelectedSections] = useState<ReportSection[]>(SECTIONS.map((s) => s.id));
  const [includeMap, setIncludeMap] = useState(true);
  const [template, setTemplate] = useState("comprehensive");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [provinceFilter, setProvinceFilter] = useState("All provinces");
  const [previewReport, setPreviewReport] = useState<RiskReport | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const allReports = useMemo(() => [...reports, ...DEMO_REPORTS], [reports]);
  const filteredReports = useMemo(() => allReports.filter((report) => {
    if (statusFilter !== "All statuses" && report.status !== statusFilter) return false;
    if (provinceFilter !== "All provinces" && report.province !== provinceFilter) return false;
    return true;
  }), [allReports, statusFilter, provinceFilter]);

  const districts = DISTRICTS_BY_PROVINCE[province] ?? [];
  const locations = DEMO_LOCATIONS.filter((l) => l.province === province);
  const locationName = DEMO_LOCATIONS.find((l) => l.id === locationId)?.name ?? "Demo location";

  function toggleSection(id: ReportSection) {
    setSelectedSections((prev) => prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]);
    setError("");
  }

  function applyTemplate(id: string) {
    setTemplate(id);
    if (id === "comprehensive") setSelectedSections(SECTIONS.map((s) => s.id));
    if (id === "screening") setSelectedSections(["mlPrediction", "exposure"]);
    if (id === "preparedness") setSelectedSections(["riskFactors", "recommendations"]);
    toast.info("Demo template applied");
  }

  async function generate() {
    if (!locationId || selectedSections.length === 0) {
      setError("Choose an analysis location and at least one report section.");
      return;
    }
    setError("");
    setGenerating(true);
    try {
      const chosenLocation = DEMO_LOCATIONS.find((l) => l.id === locationId);
      let assessment: FloodAssessment | undefined;
      let assessmentNote: string | undefined;

      if (IS_DEMO_MODE) {
        assessmentNote = "Demo mode is on — this report uses illustrative demo model values only.";
      } else if (chosenLocation && Number.isFinite(chosenLocation.latitude) && Number.isFinite(chosenLocation.longitude)) {
        try {
          const outcome = await api.assess({
            latitude: chosenLocation.latitude,
            longitude: chosenLocation.longitude,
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
      const enriched: RiskReport = { ...report, assessment, assessmentNote };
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

  function download(report: RiskReport) {
    downloadDemoReportPdf(report, report.sections, includeMap);
    toast.success("PDF downloaded", {
      description: report.assessment
        ? `${report.id} · includes a real Level 1 assessment for ${report.assessment.location.tehsilName}; other sections demo.`
        : `${report.id} · clearly marked as demo.`,
    });
  }

  function resetForm() {
    setProvince("Sindh"); setDistrict("Sukkur"); setLocationId("loc-sukkur");
    setSelectedSections(SECTIONS.map((s) => s.id)); setIncludeMap(true); setTemplate("comprehensive");
    setError("");
    toast.info("Report form reset");
  }

  return (
    <div className="fg-page">
      <div className="fg-page-header">
        <div className="min-w-0">
          <h1 className="text-[20px] font-semibold tracking-tight text-foreground">Reports</h1>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Browser PDF export · demo layout · embeds a real Level 1 assessment when the backend is available
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={resetForm}><RotateCcw className="h-3.5 w-3.5" /> Reset form</Button>
          <Button size="sm" onClick={generate} disabled={generating}>
            <FileBarChart className="h-3.5 w-3.5" /> {generating ? "Generating…" : "Generate report"}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Settings2 className="h-4 w-4 text-muted-foreground" /> Report configuration</CardTitle>
            <CardDescription>Select the demo scope and content to include.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-1.5">
              <Label>Template</Label>
              <Select value={template} onValueChange={applyTemplate}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {REPORT_TEMPLATES.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <p className="text-[10px] text-muted-foreground">{REPORT_TEMPLATES.find((t) => t.id === template)?.description}</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Province</Label>
                <Select value={province} onValueChange={(value) => {
                  setProvince(value);
                  setDistrict(DISTRICTS_BY_PROVINCE[value]?.[0] ?? "—");
                  setLocationId(DEMO_LOCATIONS.find((l) => l.province === value)?.id ?? "");
                }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PROVINCES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>District</Label>
                <Select value={district} onValueChange={setDistrict}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {districts.length > 0 ? districts.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>) : <SelectItem value="—">—</SelectItem>}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Analysis location</Label>
              <Select value={locationId} onValueChange={setLocationId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {locations.length > 0 ? locations.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>) : <SelectItem value="">No demo location</SelectItem>}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Included sections</Label>
              <div className="space-y-0.5 rounded-lg border border-border p-1.5">
                {SECTIONS.map((section) => (
                  <label key={section.id} className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 transition-colors hover:bg-accent/60">
                    <Checkbox checked={selectedSections.includes(section.id)} onCheckedChange={() => toggleSection(section.id)} className="mt-0.5" />
                    <span>
                      <span className="block text-[12px] font-medium">{section.label}</span>
                      <span className="block text-[10px] text-muted-foreground">{section.description}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface-3 px-3 py-2 text-[11px]">
              <Checkbox checked={includeMap} onCheckedChange={(v) => setIncludeMap(Boolean(v))} /> Include schematic map snapshot in PDF
            </label>

            {error && <p className="text-xs font-medium text-destructive">{error}</p>}

            {generating && <LoadingSkeleton variant="card" className="h-20" />}
          </CardContent>
        </Card>

        <div className="xl:col-span-3">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
              <div>
                <CardTitle className="flex items-center gap-2"><FileText className="h-4 w-4 text-muted-foreground" /> Report history</CardTitle>
                <CardDescription className="mt-1">Demo records plus reports generated in this session.</CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-8 w-36 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All statuses">All statuses</SelectItem>
                    <SelectItem value="Ready">Ready</SelectItem>
                    <SelectItem value="Draft">Draft</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={provinceFilter} onValueChange={setProvinceFilter}>
                  <SelectTrigger className="h-8 w-44 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All provinces">All provinces</SelectItem>
                    {PROVINCES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="px-0">
              {filteredReports.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Report</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Generated</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredReports.map((report) => (
                      <TableRow key={report.id}>
                        <TableCell>
                          <p className="max-w-[240px] truncate text-xs font-medium">{report.title}</p>
                          <p className="text-[10px] text-muted-foreground">{report.id} · {report.province}</p>
                        </TableCell>
                        <TableCell>
                          <Badge variant={report.status === "Ready" ? "brand" : "secondary"} className="text-[10px]">{report.status}</Badge>
                        </TableCell>
                        <TableCell className="text-[11px] text-muted-foreground">{formatDate(report.generatedAt, "dd MMM yyyy")}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-7 w-7" title="Preview" onClick={() => { setPreviewReport(report); setPreviewOpen(true); }}><Eye className="h-3.5 w-3.5" /></Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7" title="Download PDF" onClick={() => download(report)}><Download className="h-3.5 w-3.5" /></Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className={cn("px-5 py-12 text-center text-xs text-muted-foreground")}>No reports match the selected filters.</p>
              )}
              <p className="px-5 pb-4 pt-3 text-[10px] text-muted-foreground">{filteredReports.length} records shown · PDF export runs entirely in your browser.</p>
            </CardContent>
          </Card>
        </div>
      </div>

      <ReportPreview
        report={previewReport}
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        onDownload={() => previewReport && download(previewReport)}
      />
    </div>
  );
}
