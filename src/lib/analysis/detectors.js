// Five independent detectors. Each returns its own verdict and evidence;
// they are never combined into a single weighted score.

const PRIOR_ACPL = [
  { rating: 1000, acpl: 105 },
  { rating: 1200, acpl: 88 },
  { rating: 1400, acpl: 74 },
  { rating: 1600, acpl: 63 },
  { rating: 1800, acpl: 53 },
  { rating: 2000, acpl: 45 },
  { rating: 2200, acpl: 38 },
  { rating: 2400, acpl: 32 },
  { rating: 2600, acpl: 27 },
  { rating: 2800, acpl: 23 },
];

export function expectedAcpl(rating) {
  if (!rating) return null;
  if (rating <= PRIOR_ACPL[0].rating) return PRIOR_ACPL[0].acpl;
  const last = PRIOR_ACPL[PRIOR_ACPL.length - 1];
  if (rating >= last.rating) return last.acpl;
  for (let i = 0; i < PRIOR_ACPL.length - 1; i++) {
    const a = PRIOR_ACPL[i];
    const b = PRIOR_ACPL[i + 1];
    if (rating >= a.rating && rating <= b.rating) {
      const t = (rating - a.rating) / (b.rating - a.rating);
      return a.acpl + t * (b.acpl - a.acpl);
    }
  }
  return null;
}

function mean(xs) {
  if (!xs.length) return null;
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

function median(xs) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function weighted(pairs) {
  const valid = pairs.filter(([value, weight]) => value !== null && value !== undefined && weight > 0);
  const totalWeight = valid.reduce((acc, [, w]) => acc + w, 0);
  if (!totalWeight) return null;
  return valid.reduce((acc, [v, w]) => acc + v * w, 0) / totalWeight;
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function buildProfile({ subject, games, allGames = [] }) {
  const analysed = games.filter((g) => g.analysis && g.analysis.movesAnalyzed > 0);
  const sorted = [...analysed].sort((a, b) =>
    String(a.game_date || "").localeCompare(String(b.game_date || ""))
  );

  const moves = analysed.reduce((acc, g) => acc + (g.analysis.movesAnalyzed || 0), 0);
  const acpl = weighted(analysed.map((g) => [g.analysis.acpl, g.analysis.movesAnalyzed]));
  const top1 = weighted(analysed.map((g) => [g.analysis.top1, g.analysis.movesAnalyzed]));
  const accuracy = weighted(analysed.map((g) => [g.analysis.accuracy, g.analysis.movesAnalyzed]));

  const phases = {};
  for (const key of ["opening", "middlegame", "endgame"]) {
    phases[key] = {
      acpl: weighted(analysed.map((g) => [g.analysis.phases?.[key]?.acpl, g.analysis.phases?.[key]?.n || 0])),
      n: analysed.reduce((acc, g) => acc + (g.analysis.phases?.[key]?.n || 0), 0),
    };
  }

  const criticalAcpl = weighted(analysed.map((g) => [g.analysis.critical?.acpl, g.analysis.critical?.n || 0]));
  const criticalN = analysed.reduce((acc, g) => acc + (g.analysis.critical?.n || 0), 0);
  const routineAcpl = weighted(analysed.map((g) => [g.analysis.routine?.acpl, g.analysis.routine?.n || 0]));
  const routineN = analysed.reduce((acc, g) => acc + (g.analysis.routine?.n || 0), 0);

  const clockGames = analysed.filter((g) => (g.analysis.clocks?.coverage || 0) >= 0.5);
  const longThinkN = clockGames.reduce((acc, g) => acc + (g.analysis.clocks?.longThinkN || 0), 0);
  const longThinkTop1 = weighted(
    clockGames.map((g) => [g.analysis.clocks?.longThinkTop1, g.analysis.clocks?.longThinkN || 0])
  );
  const baseTop1 = weighted(
    clockGames.map((g) => [g.analysis.clocks?.baseTop1, g.analysis.movesAnalyzed || 0])
  );
  const corrThinkSpread = mean(
    clockGames.map((g) => g.analysis.clocks?.corrThinkSpread).filter((v) => typeof v === "number")
  );

  const subjectRating = (g) =>
    g.subject_color === "white" ? g.white_rating : g.black_rating;
  const ratings = sorted.map(subjectRating).filter((r) => typeof r === "number");
  const rating = ratings.length ? ratings[ratings.length - 1] : null;
  const ratingDelta = ratings.length >= 2 ? ratings[ratings.length - 1] - ratings[0] : null;

  const won = analysed.filter((g) => {
    if (g.result === "1/2-1/2") return false;
    return (g.subject_color === "white" && g.result === "1-0") || (g.subject_color === "black" && g.result === "0-1");
  });
  const lost = analysed.filter((g) => {
    if (g.result === "1/2-1/2") return false;
    return (g.subject_color === "white" && g.result === "0-1") || (g.subject_color === "black" && g.result === "1-0");
  });

  const midpoint = Math.floor(sorted.length / 2);
  const firstHalf = sorted.slice(0, midpoint);
  const secondHalf = sorted.slice(midpoint);
  const baselineAcpl = weighted(firstHalf.map((g) => [g.analysis.acpl, g.analysis.movesAnalyzed]));
  const recentAcpl = weighted(secondHalf.map((g) => [g.analysis.acpl, g.analysis.movesAnalyzed]));

  const opponentMap = new Map();
  for (const game of games) {
    const opponent = game.subject_color === "white" ? game.black : game.white;
    if (!opponent) continue;
    const entry = opponentMap.get(opponent) || { name: opponent, games: 0, analysed: 0 };
    entry.games += 1;
    if (game.analysis?.movesAnalyzed) entry.analysed += 1;
    opponentMap.set(opponent, entry);
  }

  const opponents = [...opponentMap.values()]
    .map((entry) => {
      const theirGames = allGames.filter(
        (g) => g.subject === entry.name && g.analysis?.movesAnalyzed
      );
      const theirMoves = theirGames.reduce((acc, g) => acc + g.analysis.movesAnalyzed, 0);
      const theirAcpl = weighted(theirGames.map((g) => [g.analysis.acpl, g.analysis.movesAnalyzed]));
      return { ...entry, acpl: theirAcpl, moves: theirMoves };
    })
    .sort((a, b) => b.games - a.games);

  return {
    subject,
    games: sorted,
    n: analysed.length,
    moves,
    acpl,
    top1,
    accuracy,
    phases,
    critical: { acpl: criticalAcpl, n: criticalN },
    routine: { acpl: routineAcpl, n: routineN },
    clockGames: clockGames.length,
    longThinkN,
    longThinkTop1,
    baseTop1,
    corrThinkSpread,
    rating,
    ratingDelta,
    wonAcpl: weighted(won.map((g) => [g.analysis.acpl, g.analysis.movesAnalyzed])),
    wonN: won.length,
    lostAcpl: weighted(lost.map((g) => [g.analysis.acpl, g.analysis.movesAnalyzed])),
    lostN: lost.length,
    baselineAcpl,
    recentAcpl,
    opponents,
    dateRange: sorted.length
      ? [sorted[0].game_date || null, sorted[sorted.length - 1].game_date || null]
      : [null, null],
  };
}

export function libraryBaseline(allGames) {
  const bySubject = new Map();
  for (const game of allGames) {
    if (!game.analysis?.movesAnalyzed) continue;
    const list = bySubject.get(game.subject) || [];
    list.push(game);
    bySubject.set(game.subject, list);
  }
  const subjects = [...bySubject.entries()].map(([name, games]) => ({
    name,
    acpl: weighted(games.map((g) => [g.analysis.acpl, g.analysis.movesAnalyzed])),
    moves: games.reduce((acc, g) => acc + g.analysis.movesAnalyzed, 0),
    games: games.length,
  }));
  const eligible = subjects.filter((s) => s.moves >= 60);
  return {
    subjects,
    eligible,
    acpl: median(eligible.map((s) => s.acpl)),
  };
}

function detector(id, name, status, score, headline, evidence, caveat) {
  return { id, name, status, score: Math.round(clamp(score, 0, 100)), headline, evidence, caveat };
}

export function runDetectors(profile, library) {
  const out = [];
  const hasLibraryBaseline = library.eligible.length >= 2 && library.acpl;

  // 1 — Move selection
  const prior = expectedAcpl(profile.rating);
  const baseline = hasLibraryBaseline ? library.acpl : prior;
  const baselineSource = hasLibraryBaseline ? "library median" : "rating prior";
  const ratio = baseline && profile.acpl ? profile.acpl / baseline : null;
  let status1 = "inconclusive";
  if (ratio !== null && profile.moves >= 80) {
    status1 = ratio <= 0.75 ? "elevated" : "normal";
  }
  out.push(
    detector(
      "move-selection",
      "Move-selection anomaly",
      status1,
      ratio === null ? 0 : (1 - ratio) * 160,
      ratio === null
        ? "Not enough analysed moves for a baseline comparison."
        : `acpl ${profile.acpl.toFixed(1)} vs baseline ${baseline.toFixed(1)} (${baselineSource})`,
      [
        { label: "acpl", value: profile.acpl ? profile.acpl.toFixed(1) : "—" },
        { label: "baseline", value: baseline ? baseline.toFixed(1) : "—" },
        { label: "ratio", value: ratio ? ratio.toFixed(2) : "—" },
        { label: "top-1 match", value: profile.top1 !== null ? `${(profile.top1 * 100).toFixed(1)}%` : "—" },
        { label: "moves scored", value: String(profile.moves) },
      ],
      "Rating priors are heuristic; a library baseline needs at least two comparable accounts."
    )
  );

  // 2 — Performance inconsistency (selective assistance signature)
  const critRatio =
    profile.critical.n >= 25 && profile.routine.n >= 25 && profile.routine.acpl > 0
      ? profile.critical.acpl / profile.routine.acpl
      : null;
  const phaseValues = ["opening", "middlegame", "endgame"]
    .map((key) => profile.phases[key])
    .filter((p) => p && p.n >= 15 && p.acpl !== null)
    .map((p) => p.acpl);
  const phaseGap =
    phaseValues.length >= 2 ? Math.min(...phaseValues) / Math.max(...phaseValues) : null;
  let status2 = "inconclusive";
  if (critRatio !== null || phaseGap !== null) {
    status2 = (critRatio !== null && critRatio <= 0.6) || (phaseGap !== null && phaseGap <= 0.45)
      ? "elevated"
      : "normal";
  }
  out.push(
    detector(
      "consistency",
      "Performance inconsistency",
      status2,
      critRatio === null ? 0 : (1 - critRatio) * 140,
      critRatio === null
        ? "Not enough critical or routine positions to compare."
        : `critical acpl ${profile.critical.acpl.toFixed(1)} vs routine ${profile.routine.acpl.toFixed(1)}`,
      [
        { label: "critical acpl", value: profile.critical.acpl !== null ? profile.critical.acpl.toFixed(1) : "—" },
        { label: "routine acpl", value: profile.routine.acpl !== null ? profile.routine.acpl.toFixed(1) : "—" },
        { label: "crit/routine", value: critRatio ? critRatio.toFixed(2) : "—" },
        { label: "phase spread", value: phaseGap ? phaseGap.toFixed(2) : "—" },
      ],
      "Strong players naturally differ between critical and quiet positions; this is a shape, not a cause."
    )
  );

  // 3 — Temporal anomaly
  const longGap =
    profile.longThinkTop1 !== null && profile.baseTop1 !== null
      ? profile.longThinkTop1 - profile.baseTop1
      : null;
  let status3 = "inconclusive";
  if (profile.clockGames >= 1 && profile.longThinkN >= 15) {
    status3 = longGap !== null && longGap >= 0.25 ? "elevated" : "normal";
  }
  out.push(
    detector(
      "temporal",
      "Temporal thinking pattern",
      status3,
      longGap === null ? 0 : longGap * 200,
      profile.clockGames === 0
        ? "No usable clock data in the analysed games."
        : longGap === null
          ? "Clock data present but too few long-think samples."
          : `long-think top-1 ${(profile.longThinkTop1 * 100).toFixed(0)}% vs base ${(profile.baseTop1 * 100).toFixed(0)}%`,
      [
        { label: "games with clocks", value: String(profile.clockGames) },
        { label: "long thinks", value: String(profile.longThinkN) },
        { label: "long-think top-1", value: profile.longThinkTop1 !== null ? `${(profile.longThinkTop1 * 100).toFixed(1)}%` : "—" },
        { label: "base top-1", value: profile.baseTop1 !== null ? `${(profile.baseTop1 * 100).toFixed(1)}%` : "—" },
        { label: "corr(think, difficulty)", value: profile.corrThinkSpread !== null ? profile.corrThinkSpread.toFixed(2) : "—" },
      ],
      "Long calculation followed by a strong move is also how humans play. Needs many samples to mean anything."
    )
  );

  // 4 — Historical deviation
  const improvement =
    profile.baselineAcpl && profile.recentAcpl
      ? (profile.baselineAcpl - profile.recentAcpl) / profile.baselineAcpl
      : null;
  let status4 = "inconclusive";
  if (profile.n >= 4 && improvement !== null) {
    const ratingChange = Math.abs(profile.ratingDelta || 0);
    status4 = improvement >= 0.25 && ratingChange < 100 ? "elevated" : "normal";
  }
  out.push(
    detector(
      "historical",
      "Historical deviation",
      status4,
      improvement === null ? 0 : improvement * 200,
      improvement === null
        ? "Needs at least four dated games to build a personal baseline."
        : `${(improvement * 100).toFixed(0)}% shift from own baseline`,
      [
        { label: "early acpl", value: profile.baselineAcpl !== null ? profile.baselineAcpl.toFixed(1) : "—" },
        { label: "recent acpl", value: profile.recentAcpl !== null ? profile.recentAcpl.toFixed(1) : "—" },
        { label: "rating change", value: profile.ratingDelta !== null ? String(Math.round(profile.ratingDelta)) : "—" },
        { label: "games", value: String(profile.n) },
      ],
      "Improvement, account transfer, rating recalibration and cheating all produce this shape."
    )
  );

  // 5 — Opponent-network density
  const flaggedOpponents = profile.opponents.filter((o) => {
    if (!o.acpl || o.moves < 40) return false;
    const reference = library.acpl || expectedAcpl(profile.rating);
    return reference ? o.acpl / reference <= 0.75 : false;
  });
  const density = profile.opponents.length
    ? flaggedOpponents.length / profile.opponents.length
    : null;
  const libraryDensity = library.eligible.length
    ? library.eligible.filter((s) => s.acpl && library.acpl && s.acpl / library.acpl <= 0.75).length /
      library.eligible.length
    : null;
  let status5 = "inconclusive";
  if (profile.opponents.length >= 5 && flaggedOpponents.length >= 2) {
    status5 = density >= 0.25 ? "elevated" : "normal";
  }
  out.push(
    detector(
      "network",
      "Opponent-network density",
      status5,
      density === null ? 0 : density * 200,
      density === null
        ? "No opponents recorded yet."
        : `D(p) = ${density.toFixed(2)} across ${profile.opponents.length} opponents`,
      [
        { label: "opponents", value: String(profile.opponents.length) },
        { label: "flagged opponents", value: String(flaggedOpponents.length) },
        { label: "D(p)", value: density !== null ? density.toFixed(2) : "—" },
        { label: "library mean", value: libraryDensity !== null ? libraryDensity.toFixed(2) : "—" },
      ],
      "Selection bias: players at the same rating and hours meet the same pool. A cluster is a lead, not proof."
    )
  );

  return out;
}

export function summarizeDetectors(detectors) {
  const elevated = detectors.filter((d) => d.status === "elevated").length;
  const conclusive = detectors.filter((d) => d.status !== "inconclusive").length;
  let status = "Insufficient data";
  let tone = "inconclusive";
  if (elevated >= 2) {
    status = "Requires further investigation";
    tone = "elevated";
  } else if (elevated === 1) {
    status = "Single elevated signal";
    tone = "elevated";
  } else if (conclusive >= 3) {
    status = "No elevated signals";
    tone = "normal";
  }
  return {
    status,
    tone,
    elevated,
    conclusive,
    text:
      elevated >= 2
        ? "Multiple independent signals warrant review. No cheating determination is made."
        : elevated === 1
          ? "One detector is elevated. A single signal is not evidence. No cheating determination is made."
          : conclusive >= 3
            ? "No detector crossed its threshold. This does not clear the account. No cheating determination is made."
            : "Too little data for the detectors to reach a verdict. Upload more games.",
  };
}