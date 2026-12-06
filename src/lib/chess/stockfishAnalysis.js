import { squareName } from "@/lib/chess/engine";
import { parsePgn } from "@/lib/chess/pgn";

const ENGINE_URL = "/stockfish/stockfish-19-lite-single.js";
const SEARCH_TIMEOUT_MS = 90000;
const PROMOTION_LETTERS = { 2: "n", 3: "b", 4: "r", 5: "q" };

function readLine(data) {
  const value = typeof data === "string" ? data : data?.data;
  return typeof value === "string" ? value.trim() : "";
}

function parseInfoScore(line) {
  if (!line.startsWith("info ") || /\b(?:lowerbound|upperbound)\b/.test(line)) return null;
  const depth = Number(/\bdepth\s+(\d+)/.exec(line)?.[1]);
  const scoreMatch = /\bscore\s+(cp|mate)\s+(-?\d+)\b/.exec(line);
  if (!Number.isFinite(depth) || !scoreMatch) return null;
  return {
    depth,
    type: scoreMatch[1],
    value: Number(scoreMatch[2]),
  };
}

function uciMove(move) {
  const promotion = move.promo ? PROMOTION_LETTERS[move.promo] : "";
  if (move.promo && !promotion) throw new Error("Unsupported promotion in this PGN.");
  return `${squareName(move.from)}${squareName(move.to)}${promotion}`;
}

function createWorkerClient(worker, signal) {
  const waiters = new Set();
  let latestScore = null;
  let fatalError = null;

  function rejectWaiters(error) {
    fatalError = error;
    for (const waiter of waiters) waiter.reject(error);
  }

  worker.addEventListener("message", (event) => {
    const line = readLine(event.data);
    const score = parseInfoScore(line);
    if (score && (!latestScore || score.depth >= latestScore.depth)) latestScore = score;

    for (const waiter of [...waiters]) {
      if (waiter.predicate(line)) waiter.resolve(line);
    }
  });
  worker.addEventListener("error", (event) => {
    rejectWaiters(new Error(event.message || "Stockfish worker failed."));
  });
  signal.addEventListener(
    "abort",
    () => rejectWaiters(new DOMException("Stockfish analysis cancelled.", "AbortError")),
    { once: true },
  );

  return {
    post(command) {
      if (fatalError) throw fatalError;
      worker.postMessage(command);
    },
    waitFor(predicate, label, timeoutMs = 30000) {
      if (fatalError) return Promise.reject(fatalError);
      if (signal.aborted) {
        return Promise.reject(new DOMException("Stockfish analysis cancelled.", "AbortError"));
      }

      return new Promise((resolve, reject) => {
        const waiter = {
          predicate,
          resolve: (line) => finish(resolve, line),
          reject: (error) => finish(reject, error),
        };
        const timeout = setTimeout(
          () => waiter.reject(new Error(`Stockfish timed out waiting for ${label}.`)),
          timeoutMs,
        );
        const onAbort = () =>
          waiter.reject(new DOMException("Stockfish analysis cancelled.", "AbortError"));
        const finish = (settle, value) => {
          clearTimeout(timeout);
          signal.removeEventListener("abort", onAbort);
          waiters.delete(waiter);
          settle(value);
        };
        waiters.add(waiter);
        signal.addEventListener("abort", onAbort, { once: true });
      });
    },
    resetScore() {
      latestScore = null;
    },
    get latestScore() {
      return latestScore;
    },
    rejectWaiters,
  };
}

function parseBestMove(line) {
  const match = /^bestmove\s+(\S+)/.exec(line);
  return match?.[1] && match[1] !== "(none)" ? match[1] : null;
}

async function search(client, movesBefore, depth, onlyMove) {
  client.resetScore();
  const bestMovePromise = client.waitFor((line) => line.startsWith("bestmove "), "search completion", SEARCH_TIMEOUT_MS);
  const position = movesBefore.length
    ? `position startpos moves ${movesBefore.join(" ")}`
    : "position startpos";
  client.post(position);
  client.post(`go depth ${depth}${onlyMove ? ` searchmoves ${onlyMove}` : ""}`);
  const bestMoveLine = await bestMovePromise;
  return {
    move: parseBestMove(bestMoveLine),
    score: client.latestScore,
  };
}

export async function analyzeGameWithStockfish({
  pgnText,
  subjectColor,
  depth = 8,
  onProgress,
  signal,
}) {
  if (typeof Worker === "undefined") throw new Error("This browser does not support Web Workers.");
  if (subjectColor !== "white" && subjectColor !== "black") {
    throw new Error("Choose whether the account under study played white or black.");
  }
  if (!Number.isInteger(depth) || depth < 4 || depth > 16) {
    throw new Error("Stockfish depth must be between 4 and 16.");
  }
  if (!signal) throw new Error("An AbortSignal is required to manage Stockfish worker lifetime.");

  const [game] = parsePgn(pgnText);
  if (!game) throw new Error("No legal game was found in the PGN.");

  const worker = new Worker(ENGINE_URL);
  const client = createWorkerClient(worker, signal);

  try {
    const uciReady = client.waitFor((line) => line === "uciok", "UCI initialization");
    client.post("uci");
    await uciReady;
    const engineReady = client.waitFor((line) => line === "readyok", "engine readiness");
    client.post("isready");
    await engineReady;

    const uciMoves = game.plies.map((ply) => uciMove(ply.move));
    const analysisMoves = [];
    const subjectPlies = game.plies.filter(
      (ply) => (ply.stateBefore.turn === 1 ? "white" : "black") === subjectColor,
    ).length;
    let completed = 0;
    let totalLoss = 0;
    let scoredMoves = 0;
    let top1Matches = 0;

    for (let index = 0; index < game.plies.length; index += 1) {
      if (signal.aborted) throw new DOMException("Stockfish analysis cancelled.", "AbortError");

      const ply = game.plies[index];
      const side = ply.stateBefore.turn === 1 ? "white" : "black";
      const row = { san: ply.san, cpl: null, think: null, side };
      if (side === subjectColor) {
        const playedMove = uciMoves[index];
        const before = uciMoves.slice(0, index);
        const best = await search(client, before, depth);
        const played = await search(client, before, depth, playedMove);
        const top1 = best.move === playedMove;

        row.top1 = top1;
        row.bestMove = best.move;
        row.bestScoreCp = best.score?.type === "cp" ? best.score.value : null;
        row.playedScoreCp = played.score?.type === "cp" ? played.score.value : null;
        if (row.bestScoreCp !== null && row.playedScoreCp !== null) {
          row.cpl = Math.min(1000, Math.max(0, row.bestScoreCp - row.playedScoreCp));
          totalLoss += row.cpl;
          scoredMoves += 1;
        }
        top1Matches += top1 ? 1 : 0;
        completed += 1;
        onProgress?.({ completed, total: subjectPlies, san: ply.san });
      }
      analysisMoves.push(row);
    }

    return {
      engine: "Stockfish.js 19.0.1 Lite (single-threaded)",
      depth,
      moves: analysisMoves,
      movesAnalyzed: scoredMoves,
      acpl: scoredMoves ? totalLoss / scoredMoves : null,
      top1: subjectPlies ? top1Matches / subjectPlies : null,
      subjectMoves: subjectPlies,
    };
  } finally {
    client.rejectWaiters(new DOMException("Stockfish worker stopped.", "AbortError"));
    worker.terminate();
  }
}
