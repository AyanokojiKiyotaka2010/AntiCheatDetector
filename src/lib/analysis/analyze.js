import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { nonPawnMaterial, searchRoot } from "@/lib/chess/engine";
import { computeThinkTimes, headerDate, headerNumber, headerValue, parsePgn } from "@/lib/chess/pgn";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const average = (values) =>
  values.length ? values.reduce((total, value) => total + value, 0) / values.length : null;

function isSameMove(left, right) {
  return (
    left.from === right.from &&
    left.to === right.to &&
    left.promo === right.promo &&
    left.castle === right.castle &&
    left.ep === right.ep
  );
}

function correlation(xs, ys) {
  if (xs.length < 2 || xs.length !== ys.length) return null;
  const meanX = average(xs);
  const meanY = average(ys);
  const covariance = xs.reduce((sum, value, index) => sum + (value - meanX) * (ys[index] - meanY), 0);
  const varianceX = xs.reduce((sum, value) => sum + (value - meanX) ** 2, 0);
  const varianceY = ys.reduce((sum, value) => sum + (value - meanY) ** 2, 0);
  if (!varianceX || !varianceY) return null;
  return covariance / Math.sqrt(varianceX * varianceY);
}

export async function analyzeGame({ pgnText, subjectColor, depth = 2, onProgress }) {
  if (subjectColor !== "white" && subjectColor !== "black") {
    throw new Error("Choose whether the account under study played white or black.");
  }

  const [game] = parsePgn(pgnText);
  if (!game) throw new Error("No legal game was found in the PGN.");

  const plies = game.plies;
  const thinkTimes = computeThinkTimes(plies, headerValue(game.headers, "TimeControl"));
  const moves = [];
  const phases = {
    opening: { losses: [], top1: [] },
    middlegame: { losses: [], top1: [] },
    endgame: { losses: [], top1: [] },
  };
  const critical = [];
  const routine = [];
  const clockObservations = [];
  let analyzedSubjectMoves = 0;
  let matches = 0;
  let totalLoss = 0;

  for (let index = 0; index < plies.length; index += 1) {
    const ply = plies[index];
    const side = index % 2 === 0 ? "white" : "black";
    const think = thinkTimes[index];
    onProgress?.(index + 1, plies.length);
    if (index % 4 === 3) await new Promise((resolve) => setTimeout(resolve, 0));
    if (side !== subjectColor) {
      moves.push({ san: ply.san, cpl: null, think, side });
      continue;
    }

    const search = searchRoot(ply.stateBefore, depth);
    const played = search.results.find((candidate) => isSameMove(candidate.move, ply.move));
    if (!played || !search.best) {
      throw new Error(`Could not score legal move ${ply.san} at ply ${index + 1}.`);
    }

    const bestScore = search.results[0].score;
    const runnerUpScore = search.results[1]?.score ?? bestScore;
    const loss = clamp(Math.max(0, bestScore - played.score), 0, 1000);
    const top1 = isSameMove(search.best, ply.move);
    const spread = clamp(Math.max(0, bestScore - runnerUpScore), 0, 1000);
    const phase = index < 20 ? "opening" : nonPawnMaterial(ply.stateBefore.b) <= 2000 ? "endgame" : "middlegame";

    analyzedSubjectMoves += 1;
    totalLoss += loss;
    if (top1) matches += 1;
    phases[phase].losses.push(loss);
    phases[phase].top1.push(top1 ? 1 : 0);
    (spread >= 100 ? critical : routine).push(loss);
    if (typeof think === "number") clockObservations.push({ think, top1, spread });

    moves.push({ san: ply.san, cpl: Math.round(loss), think, side, top1, phase });
  }

  const acpl = analyzedSubjectMoves ? totalLoss / analyzedSubjectMoves : null;
  const clockMoves = moves.filter((move) => move.side === subjectColor && typeof move.think === "number");
  const longThinks = clockObservations.filter(({ think }) => think >= 30);
  const analysis = {
    moves,
    movesAnalyzed: analyzedSubjectMoves,
    acpl,
    top1: analyzedSubjectMoves ? matches / analyzedSubjectMoves : null,
    accuracy: acpl === null ? null : clamp(1 - acpl / 100, 0, 1),
    phases: Object.fromEntries(
      Object.entries(phases).map(([name, values]) => [
        name,
        {
          acpl: average(values.losses),
          top1: average(values.top1),
          n: values.losses.length,
        },
      ]),
    ),
    critical: { acpl: average(critical), n: critical.length },
    routine: { acpl: average(routine), n: routine.length },
    clocks: {
      coverage: analyzedSubjectMoves ? clockMoves.length / analyzedSubjectMoves : 0,
      longThinkN: longThinks.length,
      longThinkTop1: average(longThinks.map(({ top1 }) => (top1 ? 1 : 0))),
      baseTop1: analyzedSubjectMoves ? matches / analyzedSubjectMoves : null,
      corrThinkSpread: correlation(
        clockObservations.map(({ think }) => think),
        clockObservations.map(({ spread }) => spread),
      ),
    },
  };
  const headers = {
    white: headerValue(game.headers, "White"),
    black: headerValue(game.headers, "Black"),
    result: game.result,
    event: headerValue(game.headers, "Event"),
    date: headerDate(game.headers, new Date().toISOString().slice(0, 10)),
    timeControl: headerValue(game.headers, "TimeControl"),
    eco: headerValue(game.headers, "ECO"),
    site: headerValue(game.headers, "Site"),
    link: headerValue(game.headers, "Link"),
    whiteRating: headerNumber(game.headers, "WhiteElo"),
    blackRating: headerNumber(game.headers, "BlackElo"),
  };

  return { headers, analysis, plyCount: plies.length };
}
