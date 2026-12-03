"use client";

import { Download, FileText } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RiskBadge } from "@/components/common/risk-badge";
import { PREPAREDNESS_RECOMMENDATIONS } from "@/data/analytics";
import { formatDate, formatNumber } from "@/lib/utils";
import type { ReportSection, RiskReport } from "@/lib/types";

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
}

export function ReportPreview({ report, open, onOpenChange, onDownload }: ReportPreviewProps) {
  if (!report) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><FileText className="h-4 w-4 text-muted-foreground" /> Report preview</DialogTitle>
          <DialogDescription>{report.id} · generated {formatDate(report.generatedAt, "dd MMM yyyy, HH:mm")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 rounded-xl border border-border bg-surface-3 p-4">
          <p className="text-[11px] font-medium text-signal-amber">Demo document · not an official report</p>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold tracking-tight">{report.title}</h3>
              <p className="mt-1 text-[12px] text-muted-foreground">{report.province} · {report.district} · {report.locationName}</p>
            </div>
            <RiskBadge risk={report.demoPrediction} />
          </div>

          {report.sections.includes("mapSnapshot") && (
            <div className="overflow-hidden rounded-lg border border-border">
              <svg viewBox="0 0 600 220" className="h-44 w-full bg-surface-1" role="img" aria-label="Schematic demo map snapshot">
                <rect width="600" height="220" fill="#0d151b" />
                <path d="M30 20 L230 12 L290 90 L180 150 L40 130 Z" fill="#1b2833" stroke="#3a4b57" strokeWidth="1.5" />
                <path d="M290 90 L560 30 L580 150 L380 190 L180 150 Z" fill="#16212b" stroke="#3a4b57" strokeWidth="1.5" />
                <path d="M240 10 C210 70 280 110 250 210" stroke="#4b93b8" strokeWidth="8" fill="none" opacity="0.8" />
                <circle cx="250" cy="80" r="9" fill="#de5b5b" stroke="#0d151b" strokeWidth="2" />
                <circle cx="330" cy="140" r="7" fill="#e8834a" stroke="#0d151b" strokeWidth="2" />
                <circle cx="180" cy="120" r="6" fill="#e5b94e" stroke="#0d151b" strokeWidth="2" />
                <text x="12" y="208" fontSize="11" fill="#7b8c98">Schematic preview — not a captured basemap</text>
              </svg>
            </div>
          )}

          {report.sections.includes("mlPrediction") && (
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border">
              <div className="bg-card p-3"><p className="text-[10px] text-muted-foreground">Demo predicted class</p><p className="mt-0.5 text-[13px] font-semibold">{report.demoPrediction}</p></div>
              <div className="bg-card p-3"><p className="text-[10px] text-muted-foreground">Demo score</p><p className="mt-0.5 text-[13px] font-semibold tabular">{report.demoScore}/100</p></div>
            </div>
          )}

          {report.sections.includes("exposure") && (
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-border bg-card p-3"><p className="text-[10px] font-medium text-muted-foreground">Buildings (demo)</p><p className="mt-1 text-[13px] font-semibold tabular text-foreground">{formatNumber(12400)}</p></div>
              <div className="rounded-lg border border-border bg-card p-3"><p className="text-[10px] font-medium text-muted-foreground">Population (demo)</p><p className="mt-1 text-[13px] font-semibold tabular text-foreground">{formatNumber(58000)}</p></div>
            </div>
          )}

          {report.sections.includes("riskFactors") && (
            <div>
              <p className="text-[12px] font-semibold">Demo risk factors</p>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">3-day rainfall, river proximity, low-lying terrain and urban exposure — illustrative inputs only.</p>
            </div>
          )}

          {report.sections.includes("recommendations") && (
            <div>
              <p className="text-[12px] font-semibold">Preparedness recommendations</p>
              <ul className="mt-2 space-y-1 text-[12px] text-muted-foreground">
                {PREPAREDNESS_RECOMMENDATIONS.slice(0, 4).map((rec) => <li key={rec}>• {rec}</li>)}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap gap-1.5 border-t border-border pt-3">
            {report.sections.map((section) => <Badge key={section} variant="secondary" className="text-[10px]">{SECTION_LABELS[section]}</Badge>)}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
          <Button onClick={onDownload}><Download className="h-4 w-4" /> Download PDF</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
