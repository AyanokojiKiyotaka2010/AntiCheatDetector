// Local chess rules + evaluation engine.
// Deliberately small and transparent: material + piece-square tables, alpha-beta search,
// capture-only quiescence. It is a baseline evaluator, not Stockfish.

export const WHITE = 1;
export const BLACK = -1;
export const PAWN = 1;
export const KNIGHT = 2;
export const BISHOP = 3;
export const ROOK = 4;
export const QUEEN = 5;
export const KING = 6;

export const MATE_SCORE = 100000;

const FILES = "abcdefgh";
const LETTER_TYPES = { N: KNIGHT, B: BISHOP, R: ROOK, Q: QUEEN, K: KING };
const PIECE_LETTERS = { 2: "N", 3: "B", 4: "R", 5: "Q", 6: "K" };

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

const KNIGHT_DELTAS = [
  [1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2],
];
const KING_DELTAS = [
  [0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1],
];
const BISHOP_DIRS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const ROOK_DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const QUEEN_DIRS = [...BISHOP_DIRS, ...ROOK_DIRS];

export function squareName(sq) {
  return FILES[sq % 8] + String(8 - Math.floor(sq / 8));
}

export function squareIndex(name) {
  const f = FILES.indexOf(name[0]);
  const r = 8 - Number(name[1]);
  if (f < 0 || r < 0 || r > 7) return -1;
  return r * 8 + f;
}

export function fromFen(fen) {
  const [placement, turn, castling, ep] = fen.trim().split(/\s+/);
  const b = new Int8Array(64);
  let sq = 0;
  for (const ch of placement) {
    if (ch === "/") continue;
    if (ch >= "1" && ch <= "8") {
      sq += Number(ch);
      continue;
    }
    const lower = ch.toLowerCase();
    const type = { p: PAWN, n: KNIGHT, b: BISHOP, r: ROOK, q: QUEEN, k: KING }[lower];
    b[sq] = ch === lower ? -type : type;
    sq += 1;
  }
  return {
    b,
    turn: turn === "w" ? WHITE : BLACK,
    castling:
      (castling.includes("K") ? 1 : 0) |
      (castling.includes("Q") ? 2 : 0) |
      (castling.includes("k") ? 4 : 0) |
      (castling.includes("q") ? 8 : 0),
    ep: ep && ep !== "-" ? squareIndex(ep) : -1,
  };
}

export function initialState() {
  return fromFen(START_FEN);
}

function findKing(b, color) {
  const target = color * KING;
  for (let i = 0; i < 64; i++) if (b[i] === target) return i;
  return -1;
}

export function isAttacked(b, sq, by) {
  const f = sq % 8;
  const r = (sq - f) / 8;

  const pawnRow = by === WHITE ? r + 1 : r - 1;
  for (const df of [-1, 1]) {
    const nf = f + df;
    if (nf >= 0 && nf <= 7 && pawnRow >= 0 && pawnRow <= 7) {
      if (b[pawnRow * 8 + nf] === by * PAWN) return true;
    }
  }
  for (const [df, dr] of KNIGHT_DELTAS) {
    const nf = f + df;
    const nr = r + dr;
    if (nf < 0 || nf > 7 || nr < 0 || nr > 7) continue;
    if (b[nr * 8 + nf] === by * KNIGHT) return true;
  }
  for (const [df, dr] of KING_DELTAS) {
    const nf = f + df;
    const nr = r + dr;
    if (nf < 0 || nf > 7 || nr < 0 || nr > 7) continue;
    if (b[nr * 8 + nf] === by * KING) return true;
  }
  for (const [df, dr] of BISHOP_DIRS) {
    let nf = f + df;
    let nr = r + dr;
    while (nf >= 0 && nf <= 7 && nr >= 0 && nr <= 7) {
      const p = b[nr * 8 + nf];
      if (p !== 0) {
        if (p === by * BISHOP || p === by * QUEEN) return true;
        break;
      }
      nf += df;
      nr += dr;
    }
  }
  for (const [df, dr] of ROOK_DIRS) {
    let nf = f + df;
    let nr = r + dr;
    while (nf >= 0 && nf <= 7 && nr >= 0 && nr <= 7) {
      const p = b[nr * 8 + nf];
      if (p !== 0) {
        if (p === by * ROOK || p === by * QUEEN) return true;
        break;
      }
      nf += df;
      nr += dr;
    }
  }
  return false;
}

export function makeMove(state, m) {
  const b = state.b.slice();
  const us = state.turn;
  const piece = b[m.from];
  const type = piece > 0 ? piece : -piece;

  b[m.from] = 0;
  if (m.ep) b[m.to + (us === WHITE ? 8 : -8)] = 0;
  b[m.to] = m.promo ? us * m.promo : piece;

  if (m.castle === 1) {
    const rookFrom = us === WHITE ? 63 : 7;
    const rookTo = us === WHITE ? 61 : 5;
    b[rookTo] = b[rookFrom];
    b[rookFrom] = 0;
  } else if (m.castle === -1) {
    const rookFrom = us === WHITE ? 56 : 0;
    const rookTo = us === WHITE ? 59 : 3;
    b[rookTo] = b[rookFrom];
    b[rookFrom] = 0;
  }

  let castling = state.castling;
  if (type === KING) castling &= us === WHITE ? ~3 : ~12;
  if (m.from === 63 || m.to === 63) castling &= ~1;
  if (m.from === 56 || m.to === 56) castling &= ~2;
  if (m.from === 7 || m.to === 7) castling &= ~4;
  if (m.from === 0 || m.to === 0) castling &= ~8;

  const ep =
    type === PAWN && Math.abs(m.to - m.from) === 16 ? (m.from + m.to) / 2 : -1;

  return { b, turn: -us, castling, ep };
}

export function generateMoves(state, { legal = true, capturesOnly = false } = {}) {
  const b = state.b;
  const us = state.turn;
  const them = -us;
  const usWhite = us > 0;
  const moves = [];

  for (let from = 0; from < 64; from++) {
    const piece = b[from];
    if (piece === 0) continue;
    if (piece > 0 !== usWhite) continue;
    const type = piece > 0 ? piece : -piece;
    const f = from % 8;
    const r = (from - f) / 8;

    if (type === PAWN) {
      const dir = usWhite ? -1 : 1;
      const startRow = usWhite ? 6 : 1;
      const promoRow = usWhite ? 0 : 7;
      const oneRow = r + dir;

      if (oneRow >= 0 && oneRow <= 7 && b[oneRow * 8 + f] === 0) {
        const to = oneRow * 8 + f;
        if (oneRow === promoRow) {
          for (const promo of [QUEEN, ROOK, BISHOP, KNIGHT]) {
            moves.push({ from, to, promo, castle: 0, ep: false, capture: 0 });
          }
        } else if (!capturesOnly) {
          moves.push({ from, to, promo: 0, castle: 0, ep: false, capture: 0 });
          const twoRow = r + 2 * dir;
          if (r === startRow && b[twoRow * 8 + f] === 0) {
            moves.push({ from, to: twoRow * 8 + f, promo: 0, castle: 0, ep: false, capture: 0 });
          }
        }
      }

      for (const df of [-1, 1]) {
        const nf = f + df;
        if (nf < 0 || nf > 7 || oneRow < 0 || oneRow > 7) continue;
        const to = oneRow * 8 + nf;
        const target = b[to];
        if (target !== 0 && target > 0 !== usWhite) {
          if (oneRow === promoRow) {
            for (const promo of [QUEEN, ROOK, BISHOP, KNIGHT]) {
              moves.push({ from, to, promo, castle: 0, ep: false, capture: target });
            }
          } else {
            moves.push({ from, to, promo: 0, castle: 0, ep: false, capture: target });
          }
        } else if (target === 0 && to === state.ep) {
          moves.push({ from, to, promo: 0, castle: 0, ep: true, capture: them * PAWN });
        }
      }
      continue;
    }

    if (type === KNIGHT || type === KING) {
      const deltas = type === KNIGHT ? KNIGHT_DELTAS : KING_DELTAS;
      for (const [df, dr] of deltas) {
        const nf = f + df;
        const nr = r + dr;
        if (nf < 0 || nf > 7 || nr < 0 || nr > 7) continue;
        const to = nr * 8 + nf;
        const target = b[to];
        if (target !== 0 && target > 0 === usWhite) continue;
        if (capturesOnly && target === 0) continue;
        moves.push({ from, to, promo: 0, castle: 0, ep: false, capture: target });
      }
      continue;
    }

    const dirs = type === BISHOP ? BISHOP_DIRS : type === ROOK ? ROOK_DIRS : QUEEN_DIRS;
    for (const [df, dr] of dirs) {
      let nf = f + df;
      let nr = r + dr;
      while (nf >= 0 && nf <= 7 && nr >= 0 && nr <= 7) {
        const to = nr * 8 + nf;
        const target = b[to];
        if (target !== 0 && target > 0 === usWhite) break;
        if (!(capturesOnly && target === 0)) {
          moves.push({ from, to, promo: 0, castle: 0, ep: false, capture: target });
        }
        if (target !== 0) break;
        nf += df;
        nr += dr;
      }
    }
  }

  if (!capturesOnly) {
    const kingSq = usWhite ? 60 : 4;
    const kingSide = usWhite ? 1 : 4;
    const queenSide = usWhite ? 2 : 8;
    if (state.castling & kingSide) {
      if (
        b[kingSq + 1] === 0 &&
        b[kingSq + 2] === 0 &&
        !isAttacked(b, kingSq, them) &&
        !isAttacked(b, kingSq + 1, them) &&
        !isAttacked(b, kingSq + 2, them)
      ) {
        moves.push({ from: kingSq, to: kingSq + 2, promo: 0, castle: 1, ep: false, capture: 0 });
      }
    }
    if (state.castling & queenSide) {
      if (
        b[kingSq - 1] === 0 &&
        b[kingSq - 2] === 0 &&
        b[kingSq - 3] === 0 &&
        !isAttacked(b, kingSq, them) &&
        !isAttacked(b, kingSq - 1, them) &&
        !isAttacked(b, kingSq - 2, them)
      ) {
        moves.push({ from: kingSq, to: kingSq - 2, promo: 0, castle: -1, ep: false, capture: 0 });
      }
    }
  }

  if (!legal) return moves;

  const out = [];
  for (const m of moves) {
    const next = makeMove(state, m);
    const king = findKing(next.b, us);
    if (king === -1) continue;
    if (!isAttacked(next.b, king, them)) out.push(m);
  }
  return out;
}

export function inCheck(state) {
  const king = findKing(state.b, state.turn);
  if (king === -1) return false;
  return isAttacked(state.b, king, -state.turn);
}

function withSuffix(state, m, san) {
  const next = makeMove(state, m);
  const king = findKing(next.b, next.turn);
  const replies = generateMoves(next, { legal: true });
  if (king !== -1 && isAttacked(next.b, king, -next.turn)) {
    return san + (replies.length === 0 ? "#" : "+");
  }
  return san;
}

export function moveToSan(state, m) {
  if (m.castle === 1) return withSuffix(state, m, "O-O");
  if (m.castle === -1) return withSuffix(state, m, "O-O-O");

  const b = state.b;
  const piece = b[m.from];
  const type = piece > 0 ? piece : -piece;
  let san = "";

  if (type === PAWN) {
    if (m.capture) san += FILES[m.from % 8] + "x";
    san += squareName(m.to);
    if (m.promo) san += "=" + PIECE_LETTERS[m.promo];
    return withSuffix(state, m, san);
  }

  san += PIECE_LETTERS[type];
  const others = generateMoves(state, { legal: true }).filter(
    (x) => x.to === m.to && x.from !== m.from && Math.abs(b[x.from]) === type
  );
  if (others.length) {
    const sameFile = others.some((x) => x.from % 8 === m.from % 8);
    const sameRank = others.some((x) => Math.floor(x.from / 8) === Math.floor(m.from / 8));
    if (!sameFile) san += FILES[m.from % 8];
    else if (!sameRank) san += String(8 - Math.floor(m.from / 8));
    else san += squareName(m.from);
  }
  if (m.capture) san += "x";
  san += squareName(m.to);
  return withSuffix(state, m, san);
}

export function parseSan(state, raw) {
  const cleaned = String(raw).replace(/[!?]+/g, "").replace(/[+#]+$/g, "").trim();
  if (!cleaned) throw new Error("Empty move");

  const moves = generateMoves(state, { legal: true });

  if (cleaned === "O-O" || cleaned === "0-0" || cleaned === "OO") {
    const found = moves.find((m) => m.castle === 1);
    if (found) return found;
    throw new Error(`Illegal castling: ${raw}`);
  }
  if (cleaned === "O-O-O" || cleaned === "0-0-0" || cleaned === "OOO") {
    const found = moves.find((m) => m.castle === -1);
    if (found) return found;
    throw new Error(`Illegal castling: ${raw}`);
  }

  const match = /^([NBRQK])?([a-h])?([1-8])?x?([a-h][1-8])(?:=?([NBRQ]))?$/.exec(cleaned);
  if (!match) throw new Error(`Unreadable move: ${raw}`);

  const [, pieceLetter, fromFile, fromRank, toSquare, promoLetter] = match;
  const target = squareIndex(toSquare);
  const type = pieceLetter ? LETTER_TYPES[pieceLetter] : PAWN;
  const promo = promoLetter ? LETTER_TYPES[promoLetter] : 0;

  const candidates = moves.filter((m) => {
    if (m.to !== target) return false;
    if (Math.abs(state.b[m.from]) !== type) return false;
    if (fromFile && FILES[m.from % 8] !== fromFile) return false;
    if (fromRank && String(8 - Math.floor(m.from / 8)) !== fromRank) return false;
    if (promo && m.promo !== promo) return false;
    if (!promo && m.promo) return false;
    return true;
  });

  if (candidates.length === 0) throw new Error(`Illegal or ambiguous move: ${raw}`);
  return candidates[0];
}

const PIECE_VALUES = { 1: 100, 2: 320, 3: 330, 4: 500, 5: 900, 6: 0 };

const PST = {
  1: [
    0, 0, 0, 0, 0, 0, 0, 0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
    5, 5, 10, 25, 25, 10, 5, 5,
    0, 0, 0, 20, 20, 0, 0, 0,
    5, -5, -10, 0, 0, -10, -5, 5,
    5, 10, 10, -20, -20, 10, 10, 5,
    0, 0, 0, 0, 0, 0, 0, 0,
  ],
  2: [
    -50, -40, -30, -30, -30, -30, -40, -50,
    -40, -20, 0, 0, 0, 0, -20, -40,
    -30, 0, 10, 15, 15, 10, 0, -30,
    -30, 5, 15, 20, 20, 15, 5, -30,
    -30, 0, 15, 20, 20, 15, 0, -30,
    -30, 5, 10, 15, 15, 10, 5, -30,
    -40, -20, 0, 5, 5, 0, -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50,
  ],
  3: [
    -20, -10, -10, -10, -10, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 10, 10, 5, 0, -10,
    -10, 5, 5, 10, 10, 5, 5, -10,
    -10, 0, 10, 10, 10, 10, 0, -10,
    -10, 10, 10, 10, 10, 10, 10, -10,
    -10, 5, 0, 0, 0, 0, 5, -10,
    -20, -10, -10, -10, -10, -10, -10, -20,
  ],
  4: [
    0, 0, 0, 0, 0, 0, 0, 0,
    5, 10, 10, 10, 10, 10, 10, 5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    0, 0, 0, 5, 5, 0, 0, 0,
  ],
  5: [
    -20, -10, -10, -5, -5, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 5, 5, 5, 0, -10,
    -5, 0, 5, 5, 5, 5, 0, -5,
    0, 0, 5, 5, 5, 5, 0, -5,
    -10, 5, 5, 5, 5, 5, 0, -10,
    -10, 0, 5, 0, 0, 0, 0, -10,
    -20, -10, -10, -5, -5, -10, -10, -20,
  ],
  6: [
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -10, -20, -20, -20, -20, -20, -20, -10,
    20, 20, 0, 0, 0, 0, 20, 20,
    20, 30, 10, 0, 0, 10, 30, 20,
  ],
};

export function evaluate(state) {
  const b = state.b;
  let score = 0;
  for (let sq = 0; sq < 64; sq++) {
    const p = b[sq];
    if (p === 0) continue;
    const type = p > 0 ? p : -p;
    const white = p > 0;
    const idx = white ? sq : sq ^ 56;
    const table = PST[type];
    const v = PIECE_VALUES[type] + (table ? table[idx] : 0);
    score += white ? v : -v;
  }
  return score;
}

export function nonPawnMaterial(b) {
  let total = 0;
  for (let i = 0; i < 64; i++) {
    const type = Math.abs(b[i]);
    if (type === KNIGHT || type === BISHOP || type === ROOK || type === QUEEN) {
      total += PIECE_VALUES[type];
    }
  }
  return total;
}

function orderMoves(state, moves) {
  for (const m of moves) {
    const attacker = state.b[m.from];
    let s = 0;
    if (m.capture) s += 100 * Math.abs(m.capture) - Math.abs(attacker);
    if (m.promo) s += 900 + m.promo * 10;
    m._s = s;
  }
  moves.sort((a, b) => b._s - a._s);
}

function quiesce(state, alpha, beta, qdepth) {
  const stand = evaluate(state) * state.turn;
  if (qdepth <= 0) return stand;
  if (stand >= beta) return beta;
  if (stand > alpha) alpha = stand;

  const caps = generateMoves(state, { legal: true, capturesOnly: true });
  orderMoves(state, caps);
  for (const m of caps) {
    const next = makeMove(state, m);
    const score = -quiesce(next, -beta, -alpha, qdepth - 1);
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }
  return alpha;
}

function negamax(state, depth, alpha, beta, qdepth) {
  if (depth <= 0) return quiesce(state, alpha, beta, qdepth);

  const moves = generateMoves(state, { legal: true });
  if (moves.length === 0) {
    const king = findKing(state.b, state.turn);
    const checked = king !== -1 && isAttacked(state.b, king, -state.turn);
    return checked ? -MATE_SCORE + (10 - depth) : 0;
  }

  orderMoves(state, moves);
  let best = -Infinity;
  for (const m of moves) {
    const next = makeMove(state, m);
    const score = -negamax(next, depth - 1, -beta, -alpha, qdepth);
    if (score > best) best = score;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

// Scores every legal root move with a full window so the played move can be ranked.
export function searchRoot(state, depth = 2) {
  const moves = generateMoves(state, { legal: true });
  if (moves.length === 0) {
    const king = findKing(state.b, state.turn);
    const checked = king !== -1 && isAttacked(state.b, king, -state.turn);
    return { score: checked ? -MATE_SCORE : 0, best: null, results: [] };
  }
  orderMoves(state, moves);
  const results = [];
  for (const m of moves) {
    const next = makeMove(state, m);
    const score = -negamax(next, depth - 1, -Infinity, Infinity, 3);
    results.push({ move: m, score });
  }
  results.sort((a, b) => b.score - a.score);
  return { score: results[0].score, best: results[0].move, results };
}