"use client";

import { useEffect, useState } from "react";
import { Download, FileText, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { RiskBadge } from "@/components/common/risk-badge";
import { PREPAREDNESS_RECOMMENDATIONS } from "@/data/analytics";
import { FLOOD_CLASS_COLORS, FLOOD_CLASS_LABELS } from "@/data/modelInfo";
import { captureReportMapSnapshot } from "@/lib/report-map-snapshot";
import { formatDate, formatNumber } from "@/lib/utils";
import type { ReportMapSnapshot, ReportSection, RiskReport } from "@/lib/types";

const SECTION_LABELS: Record<ReportSection, string> = {
  mapSnapshot: "Map snapshot",
  mlPrediction: "ML prediction summary",
  exposure: "Exposure statistics",
  riskFactors: "Risk factors",
  recommendations: "Preparedness recommendations",
};

interface ReportPreviewProps {
  report: RiskReport | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDownload: () => void;
  downloading?: boolean;
  returnFocusRef: React.RefObject<HTMLButtonElement | null>;
}

export function ReportPreview({ report, open, onOpenChange, onDownload, downloading, returnFocusRef }: ReportPreviewProps) {
  const [snapshot, setSnapshot] = useState<ReportMapSnapshot | null>(null);
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1024px)");
    const sync = () => setDesktop(wide.matches);
    sync();
    wide.addEventListener("change", sync);
    return () => wide.removeEventListener("change", sync);
  }, []);
  const [snapshotLoading, setSnapshotLoading] = useState(false);
  const wantsSnapshot = Boolean(open && report && report.sections.includes("mapSnapshot"));

  useEffect(() => {
    if (!wantsSnapshot || !report) {
      setSnapshot(null);
      setSnapshotLoading(false);
      return;
    }
    let cancelled = false;
    setSnapshot(null);
    setSnapshotLoading(true);
    captureReportMapSnapshot(report)
      .then((result) => {
        if (!cancelled) setSnapshot(result);
      })
      .catch(() => {
        if (!cancelled) setSnapshot(null);
      })
      .finally(() => {
        if (!cancelled) setSnapshotLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [wantsSnapshot, report]);

  if (!report) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onCloseAutoFocus={event => {
        if (desktop && returnFocusRef.current?.isConnected) {
          event.preventDefault();
          returnFocusRef.current.focus();
        }
      }} className="max-h-[90vh] max-w-3xl overflow-y-auto lg:max-w-[840px] lg:grid-rows-[auto_minmax(0,1fr)_auto] lg:gap-0 lg:overflow-hidden lg:p-0 max-md:inset-x-0 max-md:bottom-0 max-md:top-auto max-md:max-h-[92dvh] max-md:w-full max-md:max-w-none max-md:translate-x-0 max-md:translate-y-0 max-md:gap-3 max-md:rounded-b-none max-md:rounded-t-2xl max-md:p-4 max-md:pb-[max(1rem,env(safe-area-inset-bottom))]">
        <DialogHeader className="max-md:pr-12 lg:border-b lg:py-4 lg:pl-7 lg:pr-16">
          <DialogTitle className="flex items-center gap-2 lg:text-xl"><FileText className="h-4 w-4 text-muted-foreground lg:size-5 lg:text-primary" /> Report preview</DialogTitle>
          <DialogDescription>{report.id} · generated {formatDate(report.generatedAt, "dd MMM yyyy, HH:mm")}</DialogDescription>
        </DialogHeader>

        <div role={desktop ? "region" : undefined} aria-label={desktop ? "Report contents" : undefined}
          tabIndex={desktop ? 0 : undefined}
          className="space-y-4 rounded-xl border border-border bg-surface-3 p-4 max-md:space-y-3 max-md:p-3 lg:min-w-0 lg:space-y-6 lg:overflow-y-auto lg:overscroll-contain lg:rounded-none lg:border-0 lg:bg-surface-1 lg:px-10 lg:py-7 lg:[overflow-wrap:anywhere] lg:focus-visible:outline-offset-[-3px]">
          <p className="text-[11px] font-medium text-signal-amber lg:text-[13px]">
            {report.assessment
              ? "Includes a real Level 1 Decision Tree assessment · other sections are demo"
              : "Demo document · not an official report"}
          </p>
          <div className="flex items-start justify-between gap-3 max-md:flex-col max-md:gap-2">
            <div className="min-w-0">
              <h3 className="text-lg font-semibold tracking-tight max-md:break-words lg:text-balance lg:text-2xl">{report.title}</h3>
              <p className="mt-1 text-[12px] lg:text-sm text-muted-foreground max-md:break-words">{report.province} · {report.district} · {report.locationName}</p>
            </div>
            {report.assessment ? (
              <span
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-[11px] lg:text-xs font-medium text-foreground"
                title="Level 1 Decision Tree prediction"
              >
                <span
                  className="h-2 w-2 rounded-sm"
                  style={{ backgroundColor: FLOOD_CLASS_COLORS[report.assessment.prediction.predictedClass] }}
                  aria-hidden
                />
                {FLOOD_CLASS_LABELS[report.assessment.prediction.predictedClass]}
              </span>
            ) : (
              <RiskBadge risk={report.demoPrediction} />
            )}
          </div>

          {report.sections.includes("mapSnapshot") && (
            <div className="overflow-hidden rounded-lg border border-border bg-surface-1">
              {snapshot ? (
                // Data URL rendered from a captured canvas; next/image cannot optimize data URLs.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={snapshot.dataUrl}
                  alt={`Captured map snapshot for ${report.locationName}`}
                  className="block aspect-video w-full object-cover"
                />
              ) : (
                <div className="flex aspect-video w-full items-center justify-center">
                  {snapshotLoading ? (
                    <LoadingSkeleton variant="map" className="h-full w-full rounded-none border-0" />
                  ) : (
                    <p className="text-[11px] lg:text-[13px] text-muted-foreground">Map snapshot unavailable in this session.</p>
                  )}
                </div>
              )}
            </div>
          )}

          {report.sections.includes("mlPrediction") && (
            report.assessment ? (
              <div className="rounded-lg border border-border bg-card p-3 lg:p-4">
                <p className="text-[10px] lg:text-[13px] font-medium text-muted-foreground">
                  Level 1 Decision Tree assessment · {report.assessment.meta.observationPeriod} observed flood frequency
                </p>
                <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-[13px] lg:text-lg font-semibold text-foreground">{report.assessment.location.tehsilName}</p>
                  <p className="text-[11px] lg:text-[13px] text-muted-foreground">
                    {report.assessment.location.district} · {report.assessment.location.province} · {report.assessment.location.tehsilCode}
                  </p>
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-2 max-[339px]:grid-cols-1">
                  <div className="rounded-md border border-border bg-surface-3 p-2.5">
                    <p className="text-[10px] lg:text-[13px] text-muted-foreground">Predicted class</p>
                    <p className="mt-0.5 text-[12px] lg:text-sm font-semibold text-foreground">
                      {report.assessment.prediction.predictedClass} — {FLOOD_CLASS_LABELS[report.assessment.prediction.predictedClass]}
                    </p>
                  </div>
                  <div className="rounded-md border border-border bg-surface-3 p-2.5">
                    <p className="text-[10px] lg:text-[13px] text-muted-foreground">Model score (high-frequency probability)</p>
                    <p className="mt-0.5 text-[12px] lg:text-sm font-semibold tabular text-foreground">
                      {report.assessment.prediction.modelScoreHighFrequency.toFixed(4)}
                    </p>
                  </div>
                </div>
                <p className="mt-2 text-[10px] lg:text-[13px] leading-relaxed text-muted-foreground">
                  {report.assessment.scopeWarning}
                </p>
                <p className="mt-1.5 text-[10px] lg:text-[13px] leading-relaxed text-muted-foreground">
                  Assessment date: {formatDate(report.generatedAt, "dd MMM yyyy, HH:mm")} · {report.assessment.prediction.scoreInterpretation}
                </p>
              </div>
            ) : (
              <div>
                <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border max-[339px]:grid-cols-1">
                  <div className="bg-card p-3 lg:p-4"><p className="text-[10px] lg:text-[13px] text-muted-foreground">Demo predicted class</p><p className="mt-0.5 text-[13px] lg:text-lg font-semibold">{report.demoPrediction}</p></div>
                  <div className="bg-card p-3 lg:p-4"><p className="text-[10px] lg:text-[13px] text-muted-foreground">Demo score</p><p className="mt-0.5 text-[13px] lg:text-lg font-semibold tabular">{report.demoScore}/100</p></div>
                </div>
                <p className="mt-2 text-[10px] lg:text-[13px] leading-relaxed text-muted-foreground">
                  {report.assessmentNote ?? "Illustrative demo values only — no real Level 1 model assessment is included for this location."}
                </p>
              </div>
            )
          )}

          {report.sections.includes("exposure") && (
            <div className="grid grid-cols-2 gap-3 max-md:gap-2">
              <div className="rounded-lg border border-border bg-card p-3 lg:p-4"><p className="text-[10px] lg:text-[13px] font-medium text-muted-foreground">Buildings (demo)</p><p className="mt-1 text-[13px] lg:text-lg font-semibold tabular text-foreground">{formatNumber(12400)}</p></div>
              <div className="rounded-lg border border-border bg-card p-3 lg:p-4"><p className="text-[10px] lg:text-[13px] font-medium text-muted-foreground">Population (demo)</p><p className="mt-1 text-[13px] lg:text-lg font-semibold tabular text-foreground">{formatNumber(58000)}</p></div>
            </div>
          )}

          {report.sections.includes("riskFactors") && (
            <div>
              <p className="text-[12px] lg:text-sm font-semibold">Demo risk factors</p>
              <p className="mt-1 text-[12px] lg:text-sm leading-relaxed text-muted-foreground">3-day rainfall, river proximity, low-lying terrain and urban exposure — illustrative inputs only.</p>
            </div>
          )}

          {report.sections.includes("recommendations") && (
            <div>
              <p className="text-[12px] lg:text-sm font-semibold">Preparedness recommendations</p>
              <ul className="mt-2 space-y-1 text-[12px] lg:text-sm text-muted-foreground">
                {PREPAREDNESS_RECOMMENDATIONS.slice(0, 4).map((rec) => <li key={rec}>• {rec}</li>)}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap gap-1.5 border-t border-border pt-3 lg:gap-2 lg:pt-5">
            {report.sections.map((section) => <Badge key={section} variant="secondary" className="text-[10px] lg:bg-transparent lg:p-0 lg:text-xs lg:font-normal lg:text-muted-foreground lg:border-0 lg:px-1">{SECTION_LABELS[section]}</Badge>)}
          </div>
        </div>

        <DialogFooter className="lg:items-center lg:border-t lg:px-7 lg:py-4 max-md:flex-row max-md:[&>*]:h-11 max-md:[&>*]:min-w-0 max-md:[&>*]:flex-1 max-[339px]:flex-col-reverse">
          <span className="mr-auto hidden text-sm text-muted-foreground lg:block">{report.sections.length} {report.sections.length === 1 ? "section" : "sections"}</span>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
          <Button onClick={onDownload} disabled={desktop && downloading}>
            {desktop && downloading ? <><Loader2 className="size-4 motion-safe:animate-spin" /> Preparing PDF…</> : <><Download className="h-4 w-4" /> Download PDF</>}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
