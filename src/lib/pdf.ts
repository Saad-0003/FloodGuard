import { jsPDF } from "jspdf";
import { PREPAREDNESS_RECOMMENDATIONS } from "@/data/analytics";
import type { ReportMapSnapshot, ReportSection, RiskReport } from "@/lib/types";

const ink = "#112638";
const blue = "#086597";
const muted = "#455f73";
const line = "#cedce5";

/** One A4 sheet. Reserve the text first so the map always keeps its aspect ratio. */
export function createReportPdf(
  report: RiskReport,
  sections: ReportSection[],
  includeMap: boolean,
  snapshot?: ReportMapSnapshot | null,
) {
  const doc = new jsPDF({ unit: "pt", format: "a4", compress: true });
  const left = 36;
  const right = doc.internal.pageSize.getWidth() - left;
  const width = right - left;
  const assessment = sections.includes("mlPrediction") ? report.assessment : undefined;
  const region = [report.district, report.province].filter(Boolean).join(", ");
  const title = report.locationName;
  doc.setProperties({ title: title + " | FloodGuard AI", author: "FloodGuard AI" });

  function text(value: string, x: number, y: number, size: number, color = ink, bold = false, maxWidth = width, align: "left" | "right" = "left") {
    doc.setFont("helvetica", bold ? "bold" : "normal").setFontSize(size).setTextColor(color);
    const rows: string[] = doc.splitTextToSize(value, maxWidth);
    doc.text(rows, x, y, { align, lineHeightFactor: 1.3 });
    return rows.length * size * 1.3;
  }
  function rule(y: number) {
    doc.setDrawColor(line).setLineWidth(0.7).line(left, y, right, y);
  }
  function label(value: string, x: number, y: number) {
    text(value, x, y, 9, blue, true);
  }

  // Twin waves mirror the Atlas mark without rasterizing the report text.
  doc.setDrawColor(blue).setLineWidth(2).setLineCap("round");
  for (const y of [32, 38]) {
    doc.lines([[5,-7,10,7,16,0]], left, y);
  }
  text("FloodGuard AI", left + 24, 39, 15, ink, true);
  const date = new Date(report.generatedAt).toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi",
  });
  text(date + " PKT", right, 32, 9.5, ink, true, 240, "right");
  text(report.id, right, 45, 9, muted, false, 240, "right");
  rule(56);
  label("FLOOD ASSESSMENT   /   PAKISTAN", left, 76);
  const titleHeight = text(title, left, 105, 24, ink, true);
  const locationY = 96 + titleHeight;
  const hasCoords = Number.isFinite(report.latitude) && Number.isFinite(report.longitude);
  if (hasCoords) {
    const coords = report.latitude?.toFixed(5) + ", " + report.longitude?.toFixed(5);
    text(coords, right, locationY, 10, muted, false, 160, "right");
  }
  const top = locationY + text(region, left, locationY, 11, muted, false, width - 170) + 3;
  const mapRequested = includeMap && sections.includes("mapSnapshot");
  const map = mapRequested && snapshot && snapshot.width > 0 && snapshot.height > 0 ? snapshot : null;

  // Measure the variable-length model wording and recommendations before drawing.
  function wrap(value: string, size: number, available: number): string[] {
    doc.setFont("helvetica","normal").setFontSize(size);
    return doc.splitTextToSize(value, available);
  }
  const model = assessment?.prediction;
  const heading = model?.predictedCategory ?? report.demoPrediction + " susceptibility (demo)";
  const explanation = assessment
    ? [assessment.location.tehsilName + " (" + assessment.location.tehsilCode + ")",
       assessment.meta.modelName, "Class " + assessment.prediction.predictedClass].join("   /   ")
    : report.assessmentNote || "Illustrative data only. No Level 1 assessment is included.";
  const notes = wrap(explanation, 10, width - 32);
  const mlHeight = sections.includes("mlPrediction") ? 84 + notes.length * 13 : 0;
  const exposure = sections.includes("exposure");
  const factors = sections.includes("riskFactors");
  const statsHeight = exposure || factors ? 82 : 0;
  const recs = sections.includes("recommendations")
    ? PREPAREDNESS_RECOMMENDATIONS.slice(0, 4).map(rec => wrap(rec, 10.5, width - 26)) : [];
  const recHeight = recs.length ? 38 + recs.reduce((sum, rows) => sum + rows.length * 14 + 6, 0) : 0;
  const available = 765 - top - mlHeight - statsHeight - recHeight;
  let y = top;
  let embedded = false;
  if (map) {
    const scale = Math.min(width / map.width, (available - 16) / map.height);
    const w = map.width * scale;
    const h = map.height * scale;
    if (scale > 0) {
      try {
        doc.addImage(map.dataUrl, "JPEG", left + (width - w) / 2, y, w, h);
        embedded = true;
        y += h + 16;
      } catch {
        // A failed tile capture must not prevent the text report from downloading.
      }
    }
  }
  if (mapRequested && !embedded) {
    y += text("Map snapshot unavailable. Retry with map tile access to include imagery.", left, y + 13, 10, muted) + 20;
  }
  if (mlHeight) {
    doc.setFillColor("#eef6fb").roundedRect(left, y, width, mlHeight - 12, 6, 6, "F");
    const period = assessment ? "LEVEL 1   /   " + assessment.meta.observationPeriod : "DEMO ASSESSMENT";
    label(period, left + 16, y + 20);
    text(heading, left + 16, y + 44, 15, ink, true, width - 170);
    text(notes.join("\n"), left + 16, y + 62, 10, muted, false, width - 32);
    text(model ? "High-frequency score" : "Demo score", right - 16, y + 20, 9, muted, true, 130, "right");
    text(model ? model.modelScoreHighFrequency.toFixed(4) : report.demoScore + "/100", right - 16, y + 44, 17, blue, true, 120, "right");
    y += mlHeight;
  }
  if (exposure) {
    label("ILLUSTRATIVE EXPOSURE", left, y + 15);
    for (const [i, number] of ["12,400", "58,000"].entries()) {
      const x = left + i * 113;
      text(number, x, y + 40, 17, ink, true);
      text(i ? "People" : "Buildings", x, y + 56, 10, muted);
    }
  }
  if (factors) {
    const x = exposure ? left + 245 : left;
    label("ILLUSTRATIVE RISK FACTORS", x, y + 15);
    text("Three-day rainfall, river proximity, low-lying terrain and urban exposure.", x, y + 36, 11, ink, false, right - x);
  }
  y += statsHeight;
  if (recs.length) {
    rule(y);
    text("Preparedness recommendations", left, y + 23, 13, ink, true);
    y += 44;
    recs.forEach((rows, index) => {
      label("0" + (index + 1), left, y);
      doc.setFont("helvetica", "normal").setFontSize(10.5).setTextColor(ink);
      doc.text(rows, left + 26, y, { lineHeightFactor: 1.3 });
      y += rows.length * 14 + 6;
    });
  }
  rule(771);
  text("Scope and limitations", left, 788, 10, ink, true);
  text("Academic project   /   1 of 1", right, 788, 9, muted, false, 150, "right");
  text(assessment
    ? "The historical classification covers the whole tehsil. The score is a model class probability, not the chance of flooding at a property. Other figures are illustrative. This report is not a live warning."
    : "This report uses illustrative data. It does not provide a live flood warning or a property-level assessment. Verify figures with official sources before making decisions.",
    left, 804, 9.5, muted);
  return doc;
}

export function downloadDemoReportPdf(
  report: RiskReport,
  sections: ReportSection[],
  includeMap: boolean,
  mapSnapshot?: ReportMapSnapshot | null,
) {
  const doc = createReportPdf(report, sections, includeMap, mapSnapshot);
  const level = report.assessment && sections.includes("mlPrediction") ? "LEVEL1" : "DEMO";
  doc.save(`FloodGuard-${report.id}-${level}.pdf`);
}
