import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import EmptyState from "@/components/common/EmptyState";
import MetricTile from "@/components/analysis/MetricTile";
import OpponentGraph from "@/components/network/OpponentGraph";
import { useGames } from "@/hooks/useGames";
import { buildProfile, libraryBaseline } from "@/lib/analysis/detectors";
import { fmtNum } from "@/lib/analysis/format";

export const Route = createFileRoute("/_authed/network")({
  validateSearch: (search) => ({ player: search.player }),
  component: NetworkPage,
  head: () => ({ meta: [{ title: "Opponent network · Anti-Cheat Detection Tool" }] }),
});

function NetworkPage() {
  const { player } = Route.useSearch();
  const navigate = useNavigate();
  const { data: games = [], isLoading } = useGames();

  const subjects = useMemo(() => {
    const counts = new Map();
    for (const game of games) {
      if (!game.subject || !game.analysis?.movesAnalyzed) continue;
      counts.set(game.subject, (counts.get(game.subject) || 0) + game.analysis.movesAnalyzed);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name);
  }, [games]);

  const selected = player || subjects[0] || null;
  const library = libraryBaseline(games);
  const reference = library.acpl;

  const profile = selected
    ? buildProfile({
        subject: selected,
        games: games.filter((game) => game.subject === selected),
        allGames: games,
      })
    : null;

  const opponents = profile
    ? profile.opponents.map((opponent) => ({
        ...opponent,
        flagged: Boolean(
          reference && opponent.acpl && opponent.moves >= 40 && opponent.acpl / reference <= 0.75
        ),
      }))
    : [];

  const flagged = opponents.filter((o) => o.flagged).length;
  const density = opponents.length ? flagged / opponents.length : null;
  const libraryDensity = library.eligible.length
    ? library.eligible.filter((s) => reference && s.acpl && s.acpl / reference <= 0.75).length /
      library.eligible.length
    : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold tracking-tight text-signal-ink">
            Opponent network
          </h1>
          <p className="mt-1.5 max-w-2xl text-[0.8rem] leading-relaxed text-signal-label">
            D(p) is the share of a player's opponents who themselves sit well below the library
            baseline. It is a research lead, never proof of coordination.
          </p>
        </div>
        {subjects.length > 0 ? (
          <select
            value={selected || ""}
            onChange={(e) => navigate({ to: "/network", search: { player: e.target.value } })}
            className="border border-signal-line bg-signal-surface px-3 py-2 font-mono text-[0.7rem] text-signal-ink focus:border-signal-engine focus:outline-none"
          >
            {subjects.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      {isLoading ? (
        <div className="border border-signal-line bg-signal-surface px-4 py-10 text-center font-mono text-[0.7rem] text-signal-label">
          Loading network…
        </div>
      ) : !selected || opponents.length === 0 ? (
        <EmptyState
          title="No network yet"
          text="Analyse games for at least one account. Opponents appear as soon as their games are in the library."
          action={
            <Link
              to="/games"
              className="border border-signal-engine bg-signal-engine px-3 py-2 font-mono text-[0.62rem] uppercase tracking-[0.14em] text-signal-base"
            >
              Open intake
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-px bg-signal-line md:grid-cols-4">
            <MetricTile className="border-0" label="subject" value={selected} note={`${profile.n} games`} />
            <MetricTile className="border-0" label="opponents" value={String(opponents.length)} />
            <MetricTile
              className="border-0"
              label="D(p)"
              value={fmtNum(density, 2)}
              accent="engine"
              note={`${flagged} flagged`}
            />
            <MetricTile
              className="border-0"
              label="library mean"
              value={fmtNum(libraryDensity, 2)}
              note={`${library.eligible.length} comparable accounts`}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className="border border-signal-line bg-signal-surface">
              <div className="grid grid-cols-[minmax(0,1fr)_70px_80px_90px] gap-2 border-b border-signal-line bg-signal-elevated px-3 py-2 font-mono text-[0.58rem] uppercase tracking-[0.12em] text-signal-label">
                <span>Opponent</span>
                <span className="text-right">games</span>
                <span className="text-right">their acpl</span>
                <span className="text-right">status</span>
              </div>
              <div className="max-h-[520px] overflow-y-auto">
                {opponents.map((opponent) => (
                  <div
                    key={opponent.name}
                    className="grid grid-cols-[minmax(0,1fr)_70px_80px_90px] items-center gap-2 border-b border-signal-line/60 px-3 py-2.5 last:border-b-0"
                  >
                    <Link
                      to="/players/$playerName"
                      params={{ playerName: opponent.name }}
                      className="truncate font-mono text-[0.68rem] text-signal-ink transition-colors hover:text-signal-engine"
                    >
                      {opponent.name}
                    </Link>
                    <span className="text-right font-mono text-[0.65rem] text-signal-label">
                      {opponent.games}
                    </span>
                    <span className="text-right font-mono text-[0.65rem] text-signal-label">
                      {fmtNum(opponent.acpl, 1)}
                    </span>
                    <span
                      className={`text-right font-mono text-[0.58rem] uppercase tracking-[0.1em] ${
                        opponent.flagged ? "text-signal-engine" : "text-signal-label"
                      }`}
                    >
                      {opponent.acpl ? (opponent.flagged ? "elevated" : "in range") : "no data"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <OpponentGraph subject={selected} opponents={opponents} />
              <div className="border border-signal-line bg-signal-surface px-3 py-3">
                <p className="label-xs">Selection bias</p>
                <p className="mt-2 font-mono text-[0.6rem] leading-relaxed text-signal-label">
                  Players at the same rating, in the same hours, meet the same pool. A cluster is a
                  lead only after rating band, time control, activity window and geography are
                  controlled for.
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}