import { expectedAcpl } from "@/lib/analysis/detectors";

export const DETECTOR_V2_THRESHOLDS = Object.freeze({
  minGamesForStrength: 20,
  minMovesForStrength: 500,
  minRatedGameCoverage: 0.9,
  maxAdjustedAcplRatioUpper95: 0.65,
  minHighSpreadMoves: 100,
  minHighSpreadGames: 15,
  minHighSpreadTop1Lower95: 0.9,
  minLongThinkMoves: 20,
  minRoutineTimedMoves: 60,
  minTimingGames: 10,
  minLongThinkTop1LiftLower95: 0.25,
  minPairedConsistencyGames: 12,
  minMovesPerConsistencyBand: 5,
  maxHighVsLowSpreadAcplUpper95: -5,
  minHistoricalGamesPerPeriod: 10,
  minHistoricalImprovementLower95: 0.1,
});

const CONFIDENCE_Z = 1.96;
const MAX_DECISIVE_EVAL_CP = 1000;

function average(values) {
  if (!values.length) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function standardDeviation(values, center = average(values)) {
  if (values.length < 2 || center === null) return null;
  const variance = values.reduce((sum, value) => sum + (value - center) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

function meanInterval(values) {
  const center = average(values);
  const deviation = standardDeviation(values, center);
  if (center === null || deviation === null) {
    return { mean: center, lower95: null, upper95: null, n: values.length };
  }
  const margin = (CONFIDENCE_Z * deviation) / Math.sqrt(values.length);
  return {
    mean: center,
    lower95: center - margin,
    upper95: center + margin,
    n: values.length,
  };
}

function proportionInterval(successes, n) {
  if (!n) return { rate: null, lower95: null, upper95: null, n: 0 };
  const rate = successes / n;
  const zSquared = CONFIDENCE_Z ** 2;
  const denominator = 1 + zSquared / n;
  const center = (rate + zSquared / (2 * n)) / denominator;
  const margin =
    (CONFIDENCE_Z * Math.sqrt((rate * (1 - rate)) / n + zSquared / (4 * n ** 2))) /
    denominator;
  return {
    rate,
    lower95: Math.max(0, center - margin),
    upper95: Math.min(1, center + margin),
    n,
  };
}

function differenceInterval(left, right) {
  if (left.n < 2 || right.n < 2) {
    return { difference: null, lower95: null, upper95: null };
  }
  const difference = left.rate - right.rate;
  const standardError = Math.sqrt(
    (left.rate * (1 - left.rate)) / left.n + (right.rate * (1 - right.rate)) / right.n,
  );
  const margin = CONFIDENCE_Z * standardError;
  return { difference, lower95: difference - margin, upper95: difference + margin };
}

function independentMeanDifferenceInterval(earlier, later) {
  const earlierMean = average(earlier);
  const laterMean = average(later);
  if (earlierMean === null || laterMean === null || earlier.length < 2 || later.length < 2) {
    return { difference: null, lower95: null, upper95: null };
  }
  const earlierDeviation = standardDeviation(earlier, earlierMean);
  const laterDeviation = standardDeviation(later, laterMean);
  const difference = earlierMean - laterMean;
  const standardError = Math.sqrt(
    earlierDeviation ** 2 / earlier.length + laterDeviation ** 2 / later.length,
  );
  const margin = CONFIDENCE_Z * standardError;
  return { difference, lower95: difference - margin, upper95: difference + margin };
}

function moveSide(move) {
  if (move.side === 1 || move.side === "white") return "white";
  if (move.side === -1 || move.side === "black") return "black";
  return null;
}

function getMoves(game, detailsByGameId) {
  const detailMoves = detailsByGameId.get(game.id)?.moves;
  if (Array.isArray(detailMoves)) return detailMoves;
  if (Array.isArray(game.moves)) return game.moves;
  if (Array.isArray(game.analysis?.moves)) return game.analysis.moves;
  return [];
}

function prepareGame(game, detailsByGameId) {
  const subjectColor = game.subject_color;
  const moves = getMoves(game, detailsByGameId)
    .filter((move) => {
      if (moveSide(move) !== subjectColor) return false;
      if (!Number.isFinite(move.cpl) || !Number.isFinite(move.rank)) return false;
      if (Number.isFinite(move.evalWhite) && Math.abs(move.evalWhite) > MAX_DECISIVE_EVAL_CP) return false;
      return true;
    })
    .map((move) => ({
      cpl: Math.max(0, move.cpl),
      top1: move.rank === 1,
      spread: Number.isFinite(move.spread) ? move.spread : null,
      think: Number.isFinite(move.think) && move.think >= 0 ? move.think : null,
    }));

  const rating = subjectColor === "white" ? game.white_rating : game.black_rating;
  const expected = Number.isFinite(rating) ? expectedAcpl(rating) : null;
  const depth = game.engine_depth ?? game.analysis?.depth ?? null;

  return {
    ...game,
    depth,
    rating: Number.isFinite(rating) ? rating : null,
    expectedAcpl: expected,
    moves,
    meanAcpl: average(moves.map((move) => move.cpl)),
  };
}

function byDepth(games) {
  const counts = new Map();
  for (const game of games) {
    const key = game.depth === null ? "unknown" : String(game.depth);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const [depth, count] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0] || [null, 0];
  return {
    depth: depth === "unknown" ? null : depth,
    games: games.filter((game) => (game.depth === null ? "unknown" : String(game.depth)) === depth),
    excludedGames: games.length - count,
  };
}

function statusFor(adequate, triggered) {
  if (!adequate) return "insufficient_data";
  return triggered ? "pattern_for_human_review" : "not_observed";
}

function summarizeBand(moves) {
  return {
    moves: moves.length,
    top1: proportionInterval(moves.filter((move) => move.top1).length, moves.length),
    acpl: meanInterval(moves.map((move) => move.cpl)),
    games: new Set(moves.map((move) => move.gameId)).size,
  };
}

function flattenMoves(games) {
  return games.flatMap((game) =>
    game.moves.map((move) => ({
      ...move,
      gameId: game.id,
      gameDate: game.game_date,
      depth: game.depth,
    })),
  );
}

function ratingStrengthSignal(games) {
  const depthGroup = byDepth(games);
  const comparable = depthGroup.games.filter(
    (game) => game.expectedAcpl !== null && game.meanAcpl !== null && game.moves.length > 0,
  );
  const ratios = comparable.map((game) => game.meanAcpl / game.expectedAcpl);
  const interval = meanInterval(ratios);
  const moves = comparable.reduce((sum, game) => sum + game.moves.length, 0);
  const ratingCoverage = games.length ? comparable.length / games.length : 0;
  const adequate =
    comparable.length >= DETECTOR_V2_THRESHOLDS.minGamesForStrength &&
    moves >= DETECTOR_V2_THRESHOLDS.minMovesForStrength &&
    ratingCoverage >= DETECTOR_V2_THRESHOLDS.minRatedGameCoverage;
  const triggered =
    adequate && interval.upper95 <= DETECTOR_V2_THRESHOLDS.maxAdjustedAcplRatioUpper95;

  return {
    status: statusFor(adequate, triggered),
    metric: {
      adjustedAcplRatio: interval,
      ratedGames: comparable.length,
      ratedMoveCount: moves,
      ratingCoverage,
      referenceDepth: depthGroup.depth,
      otherDepthGamesExcluded: depthGroup.excludedGames,
    },
    threshold: `95% upper interval ≤ ${DETECTOR_V2_THRESHOLDS.maxAdjustedAcplRatioUpper95} with at least ${DETECTOR_V2_THRESHOLDS.minGamesForStrength} same-depth rated games and ${DETECTOR_V2_THRESHOLDS.minMovesForStrength} moves`,
    caveat: "The rating-to-ACPL prior is heuristic, and engine depth, time control, game selection, and rating accuracy affect this comparison.",
  };
}

function difficultySignal(moves) {
  const highSpread = moves.filter((move) => move.spread !== null && move.spread >= 0.5);
  const lowSpread = moves.filter((move) => move.spread !== null && move.spread < 0.25);
  const high = summarizeBand(highSpread);
  const low = summarizeBand(lowSpread);
  const adequate =
    high.moves >= DETECTOR_V2_THRESHOLDS.minHighSpreadMoves &&
    high.games >= DETECTOR_V2_THRESHOLDS.minHighSpreadGames;
  const triggered = adequate && high.top1.lower95 >= DETECTOR_V2_THRESHOLDS.minHighSpreadTop1Lower95;

  return {
    status: statusFor(adequate, triggered),
    highEngineSpread: high,
    lowEngineSpread: low,
    threshold: `high-spread top-1 95% lower interval ≥ ${DETECTOR_V2_THRESHOLDS.minHighSpreadTop1Lower95}, with at least ${DETECTOR_V2_THRESHOLDS.minHighSpreadMoves} moves across ${DETECTOR_V2_THRESHOLDS.minHighSpreadGames} games`,
    caveat: "Engine-score spread is only a proxy for move-choice separation, not a validated measure of human position difficulty.",
  };
}

function timingSignal(games) {
  const longMoves = [];
  const routineMoves = [];
  const gamesWithLong = new Set();
  const gamesWithRoutine = new Set();

  for (const game of games) {
    const timed = game.moves.filter((move) => move.think !== null);
    if (timed.length < 6) continue;
    const times = timed.map((move) => move.think);
    const threshold = average(times) + (standardDeviation(times) || 0);
    const long = timed.filter((move) => move.think >= threshold);
    const routine = timed.filter((move) => move.think < threshold);
    if (!long.length || !routine.length) continue;
    longMoves.push(...long);
    routineMoves.push(...routine);
    gamesWithLong.add(game.id);
    gamesWithRoutine.add(game.id);
  }

  const longTop1 = proportionInterval(longMoves.filter((move) => move.top1).length, longMoves.length);
  const routineTop1 = proportionInterval(
    routineMoves.filter((move) => move.top1).length,
    routineMoves.length,
  );
  const lift = differenceInterval(longTop1, routineTop1);
  const pairedGames = [...gamesWithLong].filter((id) => gamesWithRoutine.has(id)).length;
  const adequate =
    longMoves.length >= DETECTOR_V2_THRESHOLDS.minLongThinkMoves &&
    routineMoves.length >= DETECTOR_V2_THRESHOLDS.minRoutineTimedMoves &&
    pairedGames >= DETECTOR_V2_THRESHOLDS.minTimingGames;
  const triggered =
    adequate && lift.lower95 >= DETECTOR_V2_THRESHOLDS.minLongThinkTop1LiftLower95;

  return {
    status: statusFor(adequate, triggered),
    longThinkTop1: longTop1,
    routineTop1,
    longThinkTop1Lift: lift,
    pairedGames,
    threshold: `long-think top-1 lift 95% lower interval ≥ ${DETECTOR_V2_THRESHOLDS.minLongThinkTop1LiftLower95}, with at least ${DETECTOR_V2_THRESHOLDS.minLongThinkMoves} long-think moves and ${DETECTOR_V2_THRESHOLDS.minTimingGames} games`,
    caveat: "Clock annotations may be missing or inconsistent; long thinking is normal human behavior and is not evidence of assistance.",
  };
}

function consistencySignal(moves) {
  const highByGame = new Map();
  const lowByGame = new Map();
  for (const move of moves) {
    if (move.spread === null) continue;
    const target = move.spread >= 0.5 ? highByGame : move.spread < 0.25 ? lowByGame : null;
    if (!target) continue;
    const values = target.get(move.gameId) || [];
    values.push(move.cpl);
    target.set(move.gameId, values);
  }

  const pairedDifferences = [];
  for (const [gameId, high] of highByGame) {
    const low = lowByGame.get(gameId);
    if (
      high.length >= DETECTOR_V2_THRESHOLDS.minMovesPerConsistencyBand &&
      low?.length >= DETECTOR_V2_THRESHOLDS.minMovesPerConsistencyBand
    ) {
      pairedDifferences.push(average(high) - average(low));
    }
  }
  const interval = meanInterval(pairedDifferences);
  const adequate = pairedDifferences.length >= DETECTOR_V2_THRESHOLDS.minPairedConsistencyGames;
  const triggered =
    adequate && interval.upper95 <= DETECTOR_V2_THRESHOLDS.maxHighVsLowSpreadAcplUpper95;

  return {
    status: statusFor(adequate, triggered),
    highSpreadMinusLowSpreadAcpl: interval,
    threshold: `paired high-spread minus low-spread ACPL 95% upper interval ≤ ${DETECTOR_V2_THRESHOLDS.maxHighVsLowSpreadAcplUpper95} over at least ${DETECTOR_V2_THRESHOLDS.minPairedConsistencyGames} games`,
    caveat: "The spread grouping is an engine-derived proxy; openings, positions, and move counts differ between games.",
  };
}

function historicalSignal(games) {
  const depthGroup = byDepth(games);
  const comparable = depthGroup.games
    .filter((game) => game.expectedAcpl !== null && game.meanAcpl !== null && game.game_date)
    .sort((a, b) => String(a.game_date).localeCompare(String(b.game_date)));
  const midpoint = Math.floor(comparable.length / 2);
  const earlier = comparable.slice(0, midpoint);
  const later = comparable.slice(midpoint);
  const earlierRatios = earlier.map((game) => game.meanAcpl / game.expectedAcpl);
  const laterRatios = later.map((game) => game.meanAcpl / game.expectedAcpl);
  const improvement = independentMeanDifferenceInterval(earlierRatios, laterRatios);
  const adequate =
    earlier.length >= DETECTOR_V2_THRESHOLDS.minHistoricalGamesPerPeriod &&
    later.length >= DETECTOR_V2_THRESHOLDS.minHistoricalGamesPerPeriod;
  const triggered =
    adequate &&
    improvement.lower95 >= DETECTOR_V2_THRESHOLDS.minHistoricalImprovementLower95;

  return {
    status: statusFor(adequate, triggered),
    earlierGames: earlier.length,
    laterGames: later.length,
    earlierRatingAdjustedAcplRatio: average(earlierRatios),
    laterRatingAdjustedAcplRatio: average(laterRatios),
    improvement,
    referenceDepth: depthGroup.depth,
    otherDepthGamesExcluded: depthGroup.excludedGames,
    threshold: `rating-adjusted improvement 95% lower interval ≥ ${DETECTOR_V2_THRESHOLDS.minHistoricalImprovementLower95} with at least ${DETECTOR_V2_THRESHOLDS.minHistoricalGamesPerPeriod} dated, rated games in each half`,
    caveat: "Progress, coaching, health, rating recalibration, opponents, and engine-depth changes can all shift performance. The normal interval is approximate.",
  };
}

function gameContext(games, allGames) {
  const opponentCounts = new Map();
  const timeControls = new Map();
  const sources = new Map();
  const ratingDifferences = [];

  for (const game of games) {
    const opponent = game.subject_color === "white" ? game.black : game.white;
    if (opponent) opponentCounts.set(opponent, (opponentCounts.get(opponent) || 0) + 1);

    const timeControl = game.time_control || "unknown";
    timeControls.set(timeControl, (timeControls.get(timeControl) || 0) + 1);
    const source = game.source || "unknown";
    sources.set(source, (sources.get(source) || 0) + 1);

    const subjectRating = game.subject_color === "white" ? game.white_rating : game.black_rating;
    const opponentRating = game.subject_color === "white" ? game.black_rating : game.white_rating;
    if (Number.isFinite(subjectRating) && Number.isFinite(opponentRating)) {
      ratingDifferences.push(Math.abs(subjectRating - opponentRating));
    }
  }

  const opponentTotal = [...opponentCounts.values()].reduce((sum, count) => sum + count, 0);
  const hhi = opponentTotal
    ? [...opponentCounts.values()].reduce((sum, count) => sum + (count / opponentTotal) ** 2, 0)
    : null;
  const knownOpponentProfiles = new Set(
    allGames.filter((game) => game.analysis?.movesAnalyzed > 0).map((game) => game.subject),
  );
  const matchedOpponents = [...opponentCounts.keys()].filter((name) => knownOpponentProfiles.has(name));

  return {
    games: games.length,
    distinctOpponents: opponentCounts.size,
    opponentConcentrationHhi: hhi,
    largestOpponentShare: opponentTotal
      ? Math.max(...opponentCounts.values()) / opponentTotal
      : null,
    opponentsWithProfilesInThisLibrary: matchedOpponents.length,
    opponentProfileCoverage: opponentCounts.size ? matchedOpponents.length / opponentCounts.size : null,
    meanOpponentRatingDifference: average(ratingDifferences),
    timeControls: Object.fromEntries(timeControls),
    sources: Object.fromEntries(sources),
    note: "Context is descriptive only. Opponent overlap or repeated pairings do not imply coordination or wrongdoing.",
  };
}

export function runDetectorsV2({ subject, games = [], details = [], allGames = [] } = {}) {
  const detailsByGameId = new Map(details.map((detail) => [detail.game_id, detail]));
  const subjectGames = games
    .filter((game) => !subject || game.subject === subject)
    .map((game) => prepareGame(game, detailsByGameId))
    .filter((game) => game.moves.length > 0);
  const ratedGames = subjectGames.filter((game) => game.expectedAcpl !== null);
  const moves = flattenMoves(subjectGames);

  const signals = {
    ratingAdjustedMoveStrength: ratingStrengthSignal(subjectGames),
    engineAgreementBySpread: difficultySignal(moves),
    moveTiming: timingSignal(subjectGames),
    criticalRoutineConsistency: consistencySignal(moves),
    personalHistoricalChange: historicalSignal(ratedGames),
  };
  const reviewPatterns = Object.values(signals).filter(
    (signal) => signal.status === "pattern_for_human_review",
  ).length;
  const adequateSignals = Object.values(signals).filter(
    (signal) => signal.status !== "insufficient_data",
  ).length;

  return {
    version: 2,
    subject: subject || null,
    assessment: !adequateSignals
      ? "insufficient_data"
      : reviewPatterns >= 2
        ? "multiple_patterns_for_human_review"
        : reviewPatterns === 1
          ? "one_pattern_for_human_review"
          : "no_configured_pattern_observed",
    reviewPatternCount: reviewPatterns,
    sample: {
      games: subjectGames.length,
      scoredMoves: moves.length,
      ratedGames: ratedGames.length,
      searchDepths: Object.fromEntries(
        [...new Set(subjectGames.map((game) => game.depth ?? "unknown"))].map((depth) => [
          depth,
          subjectGames.filter((game) => (game.depth ?? "unknown") === depth).length,
        ]),
      ),
    },
    signals,
    context: gameContext(subjectGames, allGames),
    uncertaintyMethod:
      "Approximate 95% normal intervals; thresholds are exploratory, not calibrated against labeled fair-play data.",
    interpretation:
      "Research indicators only. These statistics cannot establish intent or verify cheating; any pattern requires independent evidence and qualified human review.",
  };
}
