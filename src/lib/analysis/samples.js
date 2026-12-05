// Sample dataset: historical public games with synthetic clock annotations.
// Clock values are generated so the temporal detector has something to read.

const CLOCK_PATTERN = [5, 7, 4, 9, 6, 12, 3, 8, 5, 10, 4, 6, 7, 5, 11, 4, 6, 3];

function withClocks(movetext, baseSeconds) {
  const tokens = movetext.trim().split(/\s+/);
  const clocks = { w: baseSeconds, b: baseSeconds };
  let side = "w";
  const out = [];

  for (const token of tokens) {
    if (/^\d+\.+$/.test(token) || /^(1-0|0-1|1\/2-1\/2|\*)$/.test(token)) {
      out.push(token);
      continue;
    }
    const spend = CLOCK_PATTERN[out.length % CLOCK_PATTERN.length];
    clocks[side] = Math.max(5, clocks[side] - spend);
    const total = clocks[side];
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    out.push(
      `${token} {[%clk ${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}]}`
    );
    side = side === "w" ? "b" : "w";
  }
  return out.join(" ");
}

const GAMES = [
  {
    white: "Paul Morphy",
    black: "Duke Karl / Count Isouard",
    result: "1-0",
    event: "Paris Opera",
    date: "1858-11-02",
    timeControl: "600+0",
    movetext:
      "1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8#",
  },
  {
    white: "Legal de Kerjean",
    black: "Saint Brie",
    result: "1-0",
    event: "Paris",
    date: "1750-06-01",
    timeControl: "600+0",
    movetext: "1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 5. Nxe5 Bxd1 6. Bxf7+ Ke7 7. Nd5#",
  },
  {
    white: "Richard Reti",
    black: "Savielly Tartakower",
    result: "1-0",
    event: "Vienna",
    date: "1910-03-01",
    timeControl: "600+0",
    movetext: "1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nd7 5. Qe2 Ngf6 6. Nd6#",
  },
  {
    white: "Sample White",
    black: "Sample Black",
    result: "1-0",
    event: "Synthetic club game",
    date: "2024-01-01",
    timeControl: "600+0",
    movetext: "1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7#",
  },
];

export function samplePgns() {
  return GAMES.map((game) => ({
    white: game.white,
    black: game.black,
    result: game.result,
    event: game.event,
    date: game.date,
    timeControl: game.timeControl,
    pgn: [
      `[Event "${game.event}"]`,
      `[Site "Sample"]`,
      `[Date "${game.date.replace(/-/g, ".")}"]`,
      `[White "${game.white}"]`,
      `[Black "${game.black}"]`,
      `[Result "${game.result}"]`,
      `[TimeControl "${game.timeControl}"]`,
      "",
      `${withClocks(game.movetext, 600)} ${game.result}`,
    ].join("\n"),
  }));
}

export const SAMPLE_HYPOTHESES = [
  {
    code: "H1",
    category: "move-selection",
    statement:
      "Engine-dependent players show move quality in difficult positions that their historical strength does not explain.",
    metric: "acpl in high-criticality positions versus a rating-matched baseline",
    prediction: "Ratio below 0.75 sustained across 80+ scored moves.",
    falsifier: "The same ratio appears among verified clean accounts at the same rating.",
    status: "testing",
  },
  {
    code: "H2",
    category: "temporal",
    statement:
      "Selective engine users spend unusually long on critical positions and then produce a top move more often than their own base rate.",
    metric: "long-think top-1 rate minus base top-1 rate",
    prediction: "A gap of 25 percentage points or more over 15+ long thinks.",
    falsifier: "The gap disappears once position difficulty is controlled for.",
    status: "draft",
  },
  {
    code: "H3",
    category: "consistency",
    statement:
      "Assisted play distorts the relationship between position difficulty and thinking time, because the clock stops being used to calculate.",
    metric: "correlation between think time and criticality spread",
    prediction: "Near-zero or negative correlation where clean accounts show a positive one.",
    falsifier: "Clean accounts also show no correlation.",
    status: "draft",
  },
  {
    code: "H4",
    category: "historical",
    statement:
      "A sustained step change in playing strength, larger than rating movement explains, marks a discontinuity worth review.",
    metric: "recent acpl versus the account's own earlier baseline",
    prediction: "A 25% improvement with a rating change under 100 points.",
    falsifier: "The step change matches documented study or coaching periods.",
    status: "testing",
  },
  {
    code: "H5",
    category: "network",
    statement:
      "Suspicious accounts meet other suspicious accounts more often than their rating and activity peers do.",
    metric: "D(p) = flagged opponents / total opponents, compared with the library mean",
    prediction: "D(p) at least 0.25 with five or more opponents.",
    falsifier: "The ratio is explained by rating band, time control and activity window.",
    status: "draft",
  },
  {
    code: "H6",
    category: "account",
    statement:
      "Accuracy asymmetry between won and lost games is a property of the account, not of the position.",
    metric: "acpl in won games divided by acpl in lost games",
    prediction: "A ratio well below the library distribution for the same rating band.",
    falsifier: "The asymmetry is fully explained by clock pressure in lost games.",
    status: "rejected",
  },
];