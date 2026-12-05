import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import EmptyState from "@/components/common/EmptyState";
import { useGames } from "@/hooks/useGames";
import { fmtDate, fmtNum } from "@/lib/analysis/format";

export const Route = createFileRoute("/_authed/players/")({
  component: PlayersPage,
  head: () => ({ meta: [{ title: "Players · Anti-Cheat Detection Tool" }] }),
});

function PlayersPage() {
  const { data: games = [], isLoading } = useGames();

  const subjects = useMemo(() => {
    const map = new Map();
    for (const game of games) {
      if (!game.subject) continue;
      const entry = map.get(game.subject) || {
        name: game.subject,
        games: 0,
        moves: 0,
        weighted: 0,
        rating: null,
        last: null,
      };
      entry.games += 1;
      if (game.analysis?.movesAnalyzed) {
        entry.moves += game.analysis.movesAnalyzed;
        entry.weighted += game.analysis.acpl * game.analysis.movesAnalyzed;
      }
      const rating = game.subject_color === "white" ? game.white_rating : game.black_rating;
      if (typeof rating === "number") entry.rating = rating;
      if (game.game_date && (!entry.last || game.game_date > entry.last)) entry.last = game.game_date;
      map.set(game.subject, entry);
    }
    return [...map.values()]
      .map((entry) => ({ ...entry, acpl: entry.moves ? entry.weighted / entry.moves : null }))
      .sort((a, b) => b.moves - a.moves);
  }, [games]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold tracking-tight text-signal-ink">Accounts</h1>
        <p className="mt-1.5 max-w-2xl text-[0.8rem] leading-relaxed text-signal-label">
          Every account that appears as the subject of at least one analysed game. Detectors run per
          account, never per game.
        </p>
      </div>

      {isLoading ? (
        <div className="border border-signal-line bg-signal-surface px-4 py-10 text-center font-mono text-[0.7rem] text-signal-label">
          Loading accounts…
        </div>
      ) : subjects.length === 0 ? (
        <EmptyState
          title="No accounts yet"
          text="Analyse a game from the intake screen and the subject account appears here."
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
        <div className="border border-signal-line bg-signal-surface">
          <div className="hidden grid-cols-[minmax(0,1fr)_80px_80px_88px_92px] gap-2 border-b border-signal-line bg-signal-elevated px-3 py-2 font-mono text-[0.58rem] uppercase tracking-[0.12em] text-signal-label md:grid">
            <span>Account</span>
            <span className="text-right">games</span>
            <span className="text-right">moves</span>
            <span className="text-right">acpl</span>
            <span className="text-right">last game</span>
          </div>
          {subjects.map((subject) => (
            <Link
              key={subject.name}
              to="/players/$playerName"
              params={{ playerName: subject.name }}
              className="grid grid-cols-2 gap-1 border-b border-signal-line/60 px-3 py-3 transition-colors last:border-b-0 hover:bg-signal-elevated/40 md:grid-cols-[minmax(0,1fr)_80px_80px_88px_92px] md:items-center md:gap-2"
            >
              <div className="col-span-2 min-w-0 md:col-span-1">
                <p className="truncate text-[0.82rem] text-signal-ink">{subject.name}</p>
                <p className="mt-0.5 font-mono text-[0.6rem] text-signal-label">
                  {subject.rating ? `rating ${subject.rating}` : "rating unknown"}
                </p>
              </div>
              <p className="font-mono text-[0.7rem] text-signal-label md:text-right">{subject.games}</p>
              <p className="font-mono text-[0.7rem] text-signal-label md:text-right">{subject.moves}</p>
              <p className="font-mono text-[0.7rem] text-signal-ink md:text-right">
                {fmtNum(subject.acpl, 1)}
              </p>
              <p className="font-mono text-[0.65rem] text-signal-label md:text-right">
                {fmtDate(subject.last)}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}