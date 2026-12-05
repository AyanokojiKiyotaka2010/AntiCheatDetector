import { initialState, makeMove, moveToSan, parseSan } from "@/lib/chess/engine";

function tokenize(movetext) {
  const tokens = [];
  let i = 0;
  while (i < movetext.length) {
    const ch = movetext[i];
    if (ch === "{") {
      let end = movetext.indexOf("}", i);
      if (end === -1) end = movetext.length;
      tokens.push({ comment: movetext.slice(i + 1, end) });
      i = end + 1;
      continue;
    }
    if (ch === "(") {
      let depth = 1;
      i += 1;
      while (i < movetext.length && depth > 0) {
        if (movetext[i] === "(") depth += 1;
        else if (movetext[i] === ")") depth -= 1;
        i += 1;
      }
      continue;
    }
    if (ch === ";") {
      const end = movetext.indexOf("\n", i);
      i = end === -1 ? movetext.length : end + 1;
      continue;
    }
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    let j = i;
    while (j < movetext.length && !/[\s{}();]/.test(movetext[j])) j += 1;
    tokens.push({ token: movetext.slice(i, j) });
    i = j;
  }
  return tokens;
}

function timeToSeconds(value) {
  const parts = String(value).split(":").map(Number);
  if (parts.some((n) => Number.isNaN(n))) return null;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] ?? null;
}

function readClocks(comment) {
  const clock = /\[%clk\s+([\d:.]+)\]/.exec(comment);
  const emt = /\[%emt\s+([\d:.]+)\]/.exec(comment);
  return {
    clock: clock ? timeToSeconds(clock[1]) : null,
    emt: emt ? timeToSeconds(emt[1]) : null,
  };
}

function parseBlock(block) {
  const headers = {};
  const headerRe = /\[\s*(\w+)\s+"([^"]*)"\s*\]/g;
  let match;
  while ((match = headerRe.exec(block))) headers[match[1]] = match[2];

  const movetext = block.replace(/\[\s*\w+\s+"[^"]*"\s*\]/g, " ");
  const tokens = tokenize(movetext);

  let state = initialState();
  const plies = [];
  let result = headers.Result || "*";

  for (const t of tokens) {
    if (t.comment !== undefined) {
      if (plies.length) {
        const { clock, emt } = readClocks(t.comment);
        if (clock !== null) plies[plies.length - 1].clockAfter = clock;
        if (emt !== null) plies[plies.length - 1].emt = emt;
      }
      continue;
    }

    let token = t.token;
    if (!token) continue;
    if (/^\$\d+$/.test(token)) continue;
    if (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(token)) {
      result = token;
      continue;
    }
    if (/^\d+\.+$/.test(token)) continue;
    token = token.replace(/^\d+\.(\.\.)?/, "");
    if (!token || /^\.+$/.test(token)) continue;

    const move = parseSan(state, token);
    const san = moveToSan(state, move);
    plies.push({
      san,
      move,
      stateBefore: state,
      clockAfter: null,
      emt: null,
    });
    state = makeMove(state, move);
  }

  return { headers, plies, result, raw: block };
}

export function parsePgn(text) {
  const raw = String(text || "").replace(/\r\n?/g, "\n").trim();
  if (!raw) return [];

  const blocks = [];
  let current = [];
  let headerNames = new Set();

  const flush = () => {
    if (current.length) blocks.push(current.join("\n"));
    current = [];
    headerNames = new Set();
  };

  for (const line of raw.split("\n")) {
    const headerMatch = /^\s*\[\s*(\w+)\s+"/.exec(line);
    if (headerMatch) {
      if (headerNames.has(headerMatch[1])) flush();
      headerNames.add(headerMatch[1]);
    }
    current.push(line);
  }
  flush();

  return blocks
    .map(parseBlock)
    .filter((game) => game.plies.length > 0);
}

function parseBaseClock(timeControl) {
  if (!timeControl) return null;
  const first = String(timeControl).split(":")[0];
  const [base, inc] = first.split("+").map(Number);
  if (!Number.isFinite(base)) return null;
  return { base, inc: Number.isFinite(inc) ? inc : 0 };
}

export function computeThinkTimes(plies, timeControl) {
  const parsed = parseBaseClock(timeControl);
  const lastClock = { 1: parsed ? parsed.base : null, [-1]: parsed ? parsed.base : null };
  const out = [];

  for (let i = 0; i < plies.length; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const ply = plies[i];
    let think = null;

    if (ply.emt !== null && ply.emt !== undefined) {
      think = ply.emt;
    } else if (ply.clockAfter !== null && ply.clockAfter !== undefined) {
      const previous = lastClock[side];
      if (previous !== null) {
        const inc = i >= 2 && parsed ? parsed.inc : 0;
        think = previous - ply.clockAfter + inc;
      }
      lastClock[side] = ply.clockAfter;
    }

    if (think !== null && (!Number.isFinite(think) || think < 0)) think = 0;
    out.push(think);
  }
  return out;
}

export function headerValue(headers, key) {
  const value = headers[key];
  return value === undefined || value === null ? "" : String(value).trim();
}

export function headerNumber(headers, key) {
  const raw = headerValue(headers, key);
  if (!raw || raw === "?" || raw === "-") return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

export function headerDate(headers, fallback) {
  const raw = headerValue(headers, "UTCDate") || headerValue(headers, "Date");
  const cleaned = raw.replace(/\./g, "-");
  if (/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) return cleaned;
  return fallback;
}