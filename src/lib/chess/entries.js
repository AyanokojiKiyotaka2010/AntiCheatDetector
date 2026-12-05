import { headerValue } from "@/lib/chess/pgn";

// Turns parsed games into the intake entries for one account.
// `skipPgns` holds PGN already stored, so a repeated import does not double count.
export function entriesForSubject(parsedGames, name, skipPgns) {
  const lower = String(name || "").trim().toLowerCase();
  const entries = [];
  let skipped = 0;

  for (const game of parsedGames) {
    const white = headerValue(game.headers, "White");
    const black = headerValue(game.headers, "Black");
    const subjectColor =
      white.toLowerCase() === lower ? "white" : black.toLowerCase() === lower ? "black" : null;
    if (!subjectColor) continue;

    if (skipPgns && skipPgns.has(game.raw)) {
      skipped += 1;
      continue;
    }

    entries.push({
      raw: game.raw,
      subjectName: subjectColor === "white" ? white : black,
      subjectColor,
      title: `${white} - ${black}`,
    });
  }

  return { entries, skipped };
}

export function accountNames(parsedGames) {
  const names = new Set();
  parsedGames.forEach((game) => {
    names.add(headerValue(game.headers, "White"));
    names.add(headerValue(game.headers, "Black"));
  });
  return [...names].filter(Boolean).slice(0, 6).join(", ");
}