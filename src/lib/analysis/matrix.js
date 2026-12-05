const ILLUSTRATIVE = [
  {
    name: "Move-selection anomaly",
    status: "elevated",
    score: 72,
    evidence: "acpl 18 vs 31 baseline · top-1 61%",
    caveat: "Rating priors are heuristic, not calibrated.",
  },
  {
    name: "Temporal thinking pattern",
    status: "inconclusive",
    score: 24,
    evidence: "clock data on 3 of 12 games · insufficient",
  },
  {
    name: "Historical deviation",
    status: "elevated",
    score: 64,
    evidence: "last 8 games 27% below own baseline",
  },
  {
    name: "Performance inconsistency",
    status: "normal",
    score: 31,
    evidence: "critical/routine 1.18× · within tolerance",
  },
  {
    name: "Opponent-network density",
    status: "normal",
    score: 19,
    evidence: "D(p)=0.08 vs 0.06 library mean",
  },
];

// Normalises live detector output into the rows the matrix and the 3D overlay share.
export function matrixRows(detectors) {
  if (!detectors) return { live: false, rows: ILLUSTRATIVE };
  return {
    live: true,
    rows: detectors.map((detector) => ({
      name: detector.name,
      status: detector.status,
      score: detector.score,
      evidence: detector.headline,
      caveat: detector.caveat,
    })),
  };
}