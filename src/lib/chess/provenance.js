export function sourceUrl(headers) {
  const candidates = [headers.link, headers.site];
  return candidates.find((value) => typeof value === "string" && /^https?:\/\//i.test(value)) || null;
}

export function provenanceFor(url) {
  if (!url) return { source: "manual", external_id: null };
  const lower = url.toLowerCase();
  const source = lower.includes("lichess")
    ? "lichess"
    : lower.includes("chess.com")
      ? "chesscom"
      : "manual";
  const externalId = url.replace(/[?#].*$/, "").replace(/\/+$/, "").split("/").pop() || null;
  return { source, external_id: externalId };
}
