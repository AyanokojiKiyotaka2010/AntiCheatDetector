export function fmtNum(value, digits = 0) {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return Number(value).toFixed(digits);
}

export function fmtPct(value, digits = 0) {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `${(value * 100).toFixed(digits)}%`;
}

export function fmtRatio(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return Number(value).toFixed(2);
}

export function fmtDate(value) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleDateString("en-GB", { year: "numeric", month: "short", day: "2-digit" });
}

export function cplTone(cpl) {
  if (cpl === null || cpl === undefined) return "text-signal-label";
  if (cpl >= 200) return "text-signal-flag";
  if (cpl >= 100) return "text-signal-engine";
  if (cpl >= 50) return "text-signal-engine/80";
  return "text-signal-ink";
}

export function cplCell(cpl) {
  if (cpl === null || cpl === undefined) return "bg-signal-elevated";
  if (cpl >= 200) return "bg-signal-flag/40";
  if (cpl >= 100) return "bg-signal-engine/30";
  if (cpl >= 50) return "bg-signal-engine/15";
  return "bg-transparent";
}