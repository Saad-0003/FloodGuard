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
import { DemoDataBanner } from "@/components/common/demo-data-banner";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { ReportPreview } from "@/components/reports/report-preview";
import { DEMO_REPORTS, REPORT_TEMPLATES } from "@/data/mockReports";
import { DEMO_LOCATIONS, DISTRICTS_BY_PROVINCE, PROVINCES } from "@/data/locations";
import { api } from "@/lib/api";
import { downloadDemoReportPdf } from "@/lib/pdf";
import { useAppStore } from "@/lib/store/app-store";
import { cn, formatDate } from "@/lib/utils";
import type { ReportSection, RiskReport } from "@/lib/types";

const SECTIONS: Array<{ id: ReportSection; label: string; description: string }> = [
  { id: "mapSnapshot", label: "Map snapshot", description: "Schematic demo map preview" },
  { id: "mlPrediction", label: "ML prediction summary", description: "Placeholder model outputs" },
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
      const report = await api.generateReport({
        province, district: district || "—", locationName, sections: selectedSections,
      });
      addReport(report);
      toast.success("Demo report generated", { description: "Preview is ready — download a sample PDF." });
      setPreviewReport(report);
      setPreviewOpen(true);
    } catch {
      toast.error("Report generation failed", { description: "The local demo adapter could not create the report." });
    } finally {
      setGenerating(false);
    }
  }

  function download(report: RiskReport) {
    downloadDemoReportPdf(report, report.sections, includeMap);
    toast.success("PDF downloaded", { description: `${report.id} · clearly marked as demo.` });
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
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">DEMO REPORT CENTRE</span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">Assemble and preview a sample risk report, then export a frontend-generated PDF.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={resetForm}><RotateCcw className="h-4 w-4" /> Reset form</Button>
          <Button variant="brand" onClick={generate} disabled={generating}>
            <FileBarChart className="h-4 w-4" /> {generating ? "Generating…" : "Generate report"}
          </Button>
        </div>
      </div>

      <DemoDataBanner className="mb-6" message="Generated PDFs are demonstrative documents built in the browser. They are not official reports and contain no verified disaster data." />

      <div className="grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm"><Settings2 className="h-4 w-4 text-brand-600" /> Report configuration</CardTitle>
            <CardDescription className="text-xs">Select the demo scope and content to include.</CardDescription>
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
              <div className="space-y-1.5 rounded-lg border border-border p-2">
                {SECTIONS.map((section) => (
                  <label key={section.id} className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 hover:bg-accent/60">
                    <Checkbox checked={selectedSections.includes(section.id)} onCheckedChange={() => toggleSection(section.id)} className="mt-0.5" />
                    <span>
                      <span className="block text-xs font-medium">{section.label}</span>
                      <span className="block text-[10px] text-muted-foreground">{section.description}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-muted/40 px-3 py-2.5 text-xs">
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
                <CardTitle className="flex items-center gap-2 text-sm"><FileText className="h-4 w-4 text-brand-600" /> Report history</CardTitle>
                <CardDescription className="mt-1 text-xs">Demo records plus reports generated in this session.</CardDescription>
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
              <p className="px-5 pb-4 pt-3 text-[10px] text-muted-foreground">{filteredReports.length} demo records shown · PDF export runs entirely in your browser.</p>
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
