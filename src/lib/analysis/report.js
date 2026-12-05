import { jsPDF } from "jspdf";

const MARGIN = 48;
const INK = [17, 24, 39];
const MUTED = [107, 114, 128];
const LINE = [209, 213, 219];
const ACCENT = [14, 116, 144];

const slug = (value) => String(value || "account").replace(/[^\w-]+/g, "_");

const num = (value, digits = 1) =>
  typeof value === "number" && Number.isFinite(value) ? value.toFixed(digits) : "—";

const pct = (value, digits = 1) =>
  typeof value === "number" && Number.isFinite(value) ? `${(value * 100).toFixed(digits)}%` : "—";

export function buildReportPayload({ profile, detectors, summary, depth }) {
  return {
    generated_at: new Date().toISOString(),
    subject: profile.subject,
    method: {
      evaluator: "Local alpha-beta baseline, material and piece-square evaluation",
      depth: depth ?? null,
      phases: "Opening = first 20 plies; endgame = non-pawn material at or below 2000",
    },
    summary: { status: summary.status, text: summary.text },
    profile: {
      games: profile.n,
      moves: profile.moves,
      acpl: profile.acpl,
      accuracy: profile.accuracy,
      top1: profile.top1,
      phases: profile.phases,
      critical: profile.critical,
      routine: profile.routine,
      rating: profile.rating,
      ratingDelta: profile.ratingDelta,
      wonAcpl: profile.wonAcpl,
      lostAcpl: profile.lostAcpl,
    },
    detectors,
    disclaimer: "Signals only. No cheating determination is made.",
  };
}

export function downloadReportJson(payload) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${slug(payload.subject)}_report.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadReportPdf(payload) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const width = pageWidth - MARGIN * 2;
  let y = 0;

  doc.setFillColor(INK[0], INK[1], INK[2]);
  doc.rect(0, 0, pageWidth, 104, "F");
  doc.setFillColor(ACCENT[0], ACCENT[1], ACCENT[2]);
  doc.rect(0, 104, pageWidth, 3, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text("Anti-Cheat Detection Tool", MARGIN, 44);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text("ACCOUNT ANALYSIS REPORT", MARGIN, 62);
  doc.text(`Generated ${payload.generated_at.slice(0, 16).replace("T", " ")} UTC`, MARGIN, 78);
  y = 140;

  const ensure = (needed) => {
    if (y + needed > pageHeight - 56) {
      doc.addPage();
      y = MARGIN;
    }
  };

  const heading = (text) => {
    ensure(44);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(ACCENT[0], ACCENT[1], ACCENT[2]);
    doc.text(String(text).toUpperCase(), MARGIN, y);
    y += 7;
    doc.setDrawColor(LINE[0], LINE[1], LINE[2]);
    doc.line(MARGIN, y, pageWidth - MARGIN, y);
    y += 16;
  };

  const paragraph = (text, options = {}) => {
    const size = options.size ?? 9.5;
    const color = options.color ?? MUTED;
    const gap = options.gap ?? 6;
    doc.setFont("helvetica", options.bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(String(text || ""), width);
    for (const line of lines) {
      ensure(size + 4);
      doc.text(line, MARGIN, y);
      y += size + 3;
    }
    y += gap;
  };

  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(INK[0], INK[1], INK[2]);
  doc.text(String(payload.subject), MARGIN, y);
  y += 22;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(ACCENT[0], ACCENT[1], ACCENT[2]);
  doc.text(String(payload.summary.status), MARGIN, y);
  y += 18;

  paragraph(payload.summary.text);

  heading("Profile");
  const rows = [
    ["Games analysed", String(payload.profile.games)],
    ["Moves scored", String(payload.profile.moves)],
    ["Average centipawn loss", num(payload.profile.acpl)],
    ["Accuracy", num(payload.profile.accuracy)],
    ["Top-1 match", pct(payload.profile.top1)],
    [
      "Rating",
      payload.profile.rating === null || payload.profile.rating === undefined
        ? "—"
        : String(payload.profile.rating),
    ],
  ];
  for (const [label, value] of rows) {
    ensure(20);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
    doc.text(label, MARGIN, y);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(INK[0], INK[1], INK[2]);
    doc.text(value, pageWidth - MARGIN, y, { align: "right" });
    y += 13;
    doc.setDrawColor(LINE[0], LINE[1], LINE[2]);
    doc.line(MARGIN, y - 4, pageWidth - MARGIN, y - 4);
    y += 5;
  }
  y += 6;

  heading("Detectors");
  for (const detector of payload.detectors) {
    ensure(64);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(INK[0], INK[1], INK[2]);
    doc.text(String(detector.name), MARGIN, y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(ACCENT[0], ACCENT[1], ACCENT[2]);
    doc.text(String(detector.status).toUpperCase(), pageWidth - MARGIN, y, { align: "right" });
    y += 14;
    paragraph(detector.headline, { size: 9, gap: 3 });
    paragraph(detector.evidence.map((item) => `${item.label}: ${item.value}`).join("   ·   "), {
      size: 8.5,
      gap: 3,
    });
    paragraph(detector.caveat, { size: 8, gap: 12 });
  }

  heading("Method");
  paragraph(
    `${payload.method.evaluator}. Search depth ${payload.method.depth ?? "—"}. ${payload.method.phases}.`
  );
  paragraph(payload.disclaimer, { size: 9, color: INK });

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
    doc.text("Anti-Cheat Detection Tool · signals only, no cheating determination", MARGIN, pageHeight - 26);
    doc.text(`Page ${page} of ${pages}`, pageWidth - MARGIN, pageHeight - 26, { align: "right" });
  }

  doc.save(`${slug(payload.subject)}_report.pdf`);
}