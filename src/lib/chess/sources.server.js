// Public, key-free game export from the two big platforms.
// Lichess: GET /api/games/user/{user} returns a PGN stream (clocks included).
// chess.com: GET /pub/player/{user}/games/archives lists monthly JSON archives.

const UA = "AntiCheatDetectionTool/1.0 (post-game research import)";
const MAX_ARCHIVE_REQUESTS = 18;

const LICHESS_PERF = { bullet: "bullet", blitz: "blitz", rapid: "rapid", classical: "classical" };
const CHESSCOM_CLASS = { bullet: "bullet", blitz: "blitz", rapid: "rapid", classical: "daily" };

const FORMAT_LABEL = {
  all: "all formats",
  bullet: "bullet",
  blitz: "blitz",
  rapid: "rapid",
  classical: "classical",
};

function monthRange(month) {
  const [y, m] = String(month).split("-").map(Number);
  return { since: Date.UTC(y, m - 1, 1), until: Date.UTC(y, m, 1) - 1 };
}

function yearRange(year) {
  const y = Number(year);
  return { since: Date.UTC(y, 0, 1), until: Date.UTC(y + 1, 0, 1) - 1 };
}

function rangeFor({ period, month, year }) {
  if (period === "month" && /^\d{4}-\d{2}$/.test(String(month || ""))) return monthRange(month);
  if (period === "year" && /^\d{4}$/.test(String(year || ""))) return yearRange(year);
  return null;
}

function describePeriod({ period, month, year }) {
  if (period === "month" && month) return month;
  if (period === "year" && year) return year;
  return "the latest games";
}

// A sync window with nothing in it is an empty result, not a failure.
function emptyResult(source, { username, format, period, month, year }) {
  return {
    source,
    username,
    pgnText: "",
    count: 0,
    capped: false,
    label: `${source === "lichess" ? "lichess" : "chess.com"} · ${username} · ${
      FORMAT_LABEL[format]
    } · ${describePeriod({ period, month, year })}`,
  };
}

export async function importFromLichess({ username, format, max, period, month, year, since }) {
  const params = new URLSearchParams({
    max: String(max),
    clocks: "true",
    opening: "true",
    sort: "dateDesc",
  });
  if (LICHESS_PERF[format]) params.set("perfType", LICHESS_PERF[format]);
  const range = rangeFor({ period, month, year });
  if (range) {
    params.set("since", String(range.since));
    params.set("until", String(range.until));
  }
  if (since) params.set("since", String(since));

  const response = await fetch(
    `https://lichess.org/api/games/user/${encodeURIComponent(username)}?${params}`,
    { headers: { Accept: "application/x-chess-pgn" } }
  );

  if (response.status === 404) throw new Error(`Lichess has no account called "${username}".`);
  if (response.status === 429) throw new Error("Lichess is rate-limiting this server. Try again in a minute.");
  if (!response.ok) throw new Error(`Lichess answered ${response.status}.`);

  const pgnText = (await response.text()).trim();
  const count = (pgnText.match(/^\[Event /gm) || []).length;
  if (!count) {
    if (since) return emptyResult("lichess", { username, format, period, month, year });
    throw new Error(
      `No ${FORMAT_LABEL[format]} games for "${username}" in ${describePeriod({ period, month, year })}.`
    );
  }

  return {
    source: "lichess",
    username,
    pgnText,
    count,
    capped: count >= max,
    label: `lichess · ${username} · ${FORMAT_LABEL[format]} · ${describePeriod({ period, month, year })}`,
  };
}

export async function importFromChessCom({ username, format, max, period, month, year, since }) {
  const headers = { Accept: "application/json", "User-Agent": UA };
  const archivesUrl = `https://api.chess.com/pub/player/${encodeURIComponent(
    username.toLowerCase()
  )}/games/archives`;

  const archivesResponse = await fetch(archivesUrl, { headers });
  if (archivesResponse.status === 404) throw new Error(`chess.com has no account called "${username}".`);
  if (!archivesResponse.ok) throw new Error(`chess.com answered ${archivesResponse.status}.`);

  const payload = await archivesResponse.json();
  const archives = Array.isArray(payload.archives) ? payload.archives : [];

  let targets = archives
    .map((url) => {
      const match = /(\d{4})\/(\d{2})$/.exec(url);
      return match ? { url, year: match[1], month: match[2] } : null;
    })
    .filter(Boolean);

  if (period === "month" && month) {
    targets = targets.filter((archive) => `${archive.year}-${archive.month}` === month);
  } else if (period === "year" && year) {
    targets = targets.filter((archive) => archive.year === year);
  }
  if (since) {
    targets = targets.filter(
      (archive) => Date.UTC(Number(archive.year), Number(archive.month), 1) - 1 >= since
    );
  }

  targets = targets.reverse().slice(0, MAX_ARCHIVE_REQUESTS);
  if (!targets.length) {
    if (since) return emptyResult("chesscom", { username, format, period, month, year });
    throw new Error(
      `chess.com has no archive for "${username}" in ${describePeriod({ period, month, year })}.`
    );
  }

  const wanted = CHESSCOM_CLASS[format] || null;
  const collected = [];

  for (const target of targets) {
    if (collected.length >= max) break;
    const response = await fetch(target.url, { headers });
    if (!response.ok) continue;
    const data = await response.json();
    const games = Array.isArray(data.games) ? data.games : [];
    for (let i = games.length - 1; i >= 0; i--) {
      const game = games[i];
      if (!game.pgn) continue;
      if (game.rules && game.rules !== "chess") continue;
      if (wanted && game.time_class !== wanted) continue;
      if (since && Number(game.end_time) * 1000 < since) continue;
      collected.push(game.pgn);
      if (collected.length >= max) break;
    }
  }

  if (!collected.length) {
    if (since) return emptyResult("chesscom", { username, format, period, month, year });
    throw new Error(
      `No ${FORMAT_LABEL[format]} games for "${username}" in ${describePeriod({ period, month, year })}.`
    );
  }

  return {
    source: "chesscom",
    username,
    pgnText: collected.join("\n\n"),
    count: collected.length,
    monthsScanned: targets.length,
    capped: collected.length >= max || targets.length === MAX_ARCHIVE_REQUESTS,
    label: `chess.com · ${username} · ${FORMAT_LABEL[format]} · ${describePeriod({ period, month, year })}`,
  };
}