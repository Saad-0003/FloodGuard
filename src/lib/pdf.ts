import { jsPDF } from "jspdf";
import { PREPAREDNESS_RECOMMENDATIONS } from "@/data/analytics";
import type { ReportMapSnapshot, ReportSection, RiskReport } from "@/lib/types";

const SECTION_LABELS: Record<ReportSection, string> = {
  mapSnapshot: "Map snapshot",
  mlPrediction: "ML prediction summary",
  exposure: "Exposure statistics",
  riskFactors: "Risk factors",
  recommendations: "Preparedness recommendations",
};

/** Frontend-only PDF export. Includes a captured Leaflet map snapshot when supplied. */
export function downloadDemoReportPdf(
  report: RiskReport,
  sections: ReportSection[],
  includeMap: boolean,
  mapSnapshot?: ReportMapSnapshot | null,
): void {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = 210;
  const margin = 16;
  let y = 22;

  const ensureSpace = (needed: number) => {
    if (y + needed > 275) { doc.addPage(); y = 20; }
  };

  doc.setFillColor(19, 55, 41);
  doc.rect(0, 0, pageWidth, 34, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("FloodGuard AI", margin, 15);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text("AI-Powered Flood Intelligence for Pakistan", margin, 22);
  doc.setFontSize(8);
  doc.text(
    report.assessment
      ? "DEMO REPORT LAYOUT — includes a real Level 1 model assessment for one tehsil"
      : "ILLUSTRATIVE DEMO REPORT — not an operational assessment",
    margin,
    29,
  );

  y = 46;
  doc.setTextColor(30, 41, 59);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  const titleLines = doc.splitTextToSize(report.title, pageWidth - margin * 2);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 6 + 4;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Report ID: ${report.id}`, margin, y);
  doc.text(`Generated: ${new Date(report.generatedAt).toLocaleString()}`, margin, y + 5);
  doc.text(`Province: ${report.province}    District: ${report.district}`, margin, y + 10);
  y += 18;

  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(255, 251, 235);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  const notice = report.assessment
    ? "DEMO NOTICE: Other sections use illustrative demo data. The ML prediction summary embeds a real Level 1 Decision Tree assessment for one tehsil; it is not a live flood warning."
    : "DEMO NOTICE: All figures in this report are illustrative placeholders. No live data, trained models or verified measurements are used.";
  const noticeLines = doc.splitTextToSize(notice, pageWidth - margin * 2 - 8);
  const noticeHeight = Math.max(12, 5 + noticeLines.length * 4);
  doc.roundedRect(margin, y, pageWidth - margin * 2, noticeHeight, 2, 2, "FD");
  doc.setTextColor(146, 64, 14);
  doc.text(noticeLines, margin + 4, y + 6);
  y += noticeHeight + 6;

  if (includeMap && sections.includes("mapSnapshot")) {
    const mapW = pageWidth - margin * 2;
    const mapAspect =
      mapSnapshot && mapSnapshot.width > 0 && mapSnapshot.height > 0
        ? mapSnapshot.width / mapSnapshot.height
        : 16 / 9;
    const mapH = Math.min(118, mapW / mapAspect);
    ensureSpace(mapH + 16);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    doc.text("Map snapshot", margin, y);
    y += 5;

    const mapX = margin;
    const mapY = y;
    let embedded = false;
    if (mapSnapshot) {
      try {
        doc.addImage(mapSnapshot.dataUrl, "JPEG", mapX, mapY, mapW, mapH);
        embedded = true;
      } catch {
        embedded = false;
      }
    }

    if (!embedded) {
      doc.setFillColor(19, 42, 52);
      doc.rect(mapX, mapY, mapW, mapH, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(241, 245, 249);
      doc.text("Map snapshot unavailable in this browser session.", mapX + 8, mapY + mapH / 2);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(203, 213, 225);
      doc.text(
        "Open the report from a browser with map tile access to embed the captured map view.",
        mapX + 8,
        mapY + mapH / 2 + 6,
      );
    }

    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.rect(mapX, mapY, mapW, mapH);
    y += mapH + 8;
  }

  const summary: Array<[string, string]> = report.assessment
    ? [
        ["Analysis location", report.locationName],
        ["Level 1 assessment", `${report.assessment.location.tehsilName} (${report.assessment.location.tehsilCode}) — ${report.assessment.prediction.predictedCategory}`],
        ["Model score", `${report.assessment.prediction.modelScoreHighFrequency.toFixed(4)} (Decision Tree class probability)`],
        ["Observation period", report.assessment.meta.observationPeriod],
        ["Assessment date", new Date(report.generatedAt).toLocaleString()],
        ["Included sections", sections.map((s) => SECTION_LABELS[s]).join(", ") || "None"],
      ]
    : [
        ["Analysis location", report.locationName],
        ["Demo predicted class", report.demoPrediction],
        ["Demo susceptibility score", `${report.demoScore}/100`],
        ["Included sections", sections.map((s) => SECTION_LABELS[s]).join(", ") || "None"],
      ];

  ensureSpace(summary.length * 7 + 8);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(30, 41, 59);
  doc.text("Summary", margin, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  summary.forEach(([label, value]) => {
    const valueLines = doc.splitTextToSize(String(value), pageWidth - margin - (margin + 65));
    ensureSpace(Math.max(8, valueLines.length * 5 + 3));
    doc.setTextColor(100, 116, 139);
    doc.text(label, margin, y);
    doc.setTextColor(30, 41, 59);
    doc.text(valueLines, margin + 65, y);
    y += Math.max(6, valueLines.length * 5 + 1);
  });
  y += 6;

  if (sections.includes("mlPrediction")) {
    const assessment = report.assessment;
    if (assessment) {
      ensureSpace(40);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(30, 41, 59);
      doc.text("Level 1 ML prediction summary — Decision Tree", margin, y);
      y += 6;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      const lines = [
        `Tehsil: ${assessment.location.tehsilName} (${assessment.location.tehsilCode}) · ${assessment.location.district} · ${assessment.location.province}`,
        `Predicted class: ${assessment.prediction.predictedClass} — ${assessment.prediction.predictedCategory}`,
        `Model score (high-frequency class probability): ${assessment.prediction.modelScoreHighFrequency.toFixed(4)}`,
        `Observation period: ${assessment.meta.observationPeriod} · Model: ${assessment.meta.modelName}`,
        `Assessment date: ${new Date(report.generatedAt).toLocaleString()}`,
        `Score note: ${assessment.prediction.scoreInterpretation}`,
        `Scope warning: ${assessment.scopeWarning}`,
      ];
      for (const line of lines) {
        const wrapped = doc.splitTextToSize(line, pageWidth - margin * 2);
        for (const part of wrapped) {
          ensureSpace(6);
          doc.text(part, margin, y);
          y += 4.6;
        }
        y += 1.2;
      }
      y += 5;
    } else {
      ensureSpace(30);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(30, 41, 59);
      doc.text("Demo ML prediction summary", margin, y);
      y += 6;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      const demoNote = [
        "Placeholder outputs are illustrative demo values. No real model prediction is included for this location; these values must not be interpreted as predictions.",
        ...(report.assessmentNote ? [report.assessmentNote] : []),
      ];
      for (const line of demoNote) {
        const wrapped = doc.splitTextToSize(line, pageWidth - margin * 2);
        for (const part of wrapped) {
          ensureSpace(6);
          doc.text(part, margin, y);
          y += 4.6;
        }
        y += 1.2;
      }
      y += 8;
    }
  }

  if (sections.includes("exposure")) {
    ensureSpace(26);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    doc.text("Illustrative exposure statistics", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("Estimated exposed buildings: 12,400 (demo value)", margin, y);
    doc.text("Estimated exposed population: 58,000 (demo value)", margin, y + 6);
    y += 14;
  }

  if (sections.includes("riskFactors")) {
    ensureSpace(26);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Demo risk factors", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    ["3-day rainfall (demo)", "River proximity (demo)", "Low-lying terrain (demo)", "Urban exposure (demo)"].forEach((factor, i) => {
      doc.text(`- ${factor}`, margin, y + i * 5);
    });
    y += 24;
  }

  if (sections.includes("recommendations")) {
    ensureSpace(40);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Preparedness recommendations", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    PREPAREDNESS_RECOMMENDATIONS.slice(0, 4).forEach((rec, i) => {
      const lines = doc.splitTextToSize(`${i + 1}. ${rec}`, pageWidth - margin * 2 - 4);
      ensureSpace(lines.length * 5);
      doc.text(lines, margin, y);
      y += lines.length * 5 + 2;
    });
  }

  ensureSpace(14);
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  const footer = report.assessment
    ? "FloodGuard AI · Academic CCA project · Real Level 1 assessment embedded for one tehsil; other sections demo. Verify against official sources."
    : "FloodGuard AI · Academic CCA project · Frontend-only demo. Verify all information against official sources before use.";
  doc.text(doc.splitTextToSize(footer, pageWidth - margin * 2), margin, y + 5);

  doc.save(`FloodGuard-${report.id}-${report.assessment ? "LEVEL1" : "DEMO"}.pdf`);
}
