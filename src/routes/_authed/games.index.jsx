import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import PgnIntake from "@/components/games/pgnInTake";
import LibraryMaintenance from "@/components/games/LibraryMaintenance";
import EmptyState from "@/components/common/EmptyState";
import { useGames } from "@/hooks/useGames";
import { purgeGame } from "@/lib/games/library";
import { fmtDate, fmtNum, fmtPct } from "@/lib/analysis/format";

export const Route = createFileRoute("/_authed/games/")({
  component: GamesPage,
  head: () => ({ meta: [{ title: "Games · Anti-Cheat Detection Tool" }] }),
});

function GamesPage() {
  const { data: games = [], isLoading } = useGames();
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [removing, setRemoving] = useState(null);
  const [removeError, setRemoveError] = useState("");

  async function removeGame(event, id) {
    event.preventDefault();
    event.stopPropagation();
    setRemoving(id);
    setRemoveError("");
    try {
      await purgeGame(id);
      await queryClient.invalidateQueries({ queryKey: ["games"] });
    } catch (err) {
      setRemoveError(err?.message || "Could not delete the game.");
    } finally {
      setRemoving(null);
    }
  }

  const subjects = useMemo(
    () => [...new Set(games.map((g) => g.subject).filter(Boolean))].sort(),
    [games]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return games.filter((game) => {
      if (subjectFilter !== "all" && game.subject !== subjectFilter) return false;
      if (!q) return true;
      return [game.white, game.black, game.event, game.title]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q));
    });
  }, [games, query, subjectFilter]);

  const existingPgns = useMemo(
    () => new Set(games.map((game) => game.pgn).filter(Boolean)),
    [games]
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
      <div className="space-y-4">
        <div>
          <h1 className="font-display text-xl font-bold tracking-tight text-signal-ink">Game intake</h1>
          <p className="mt-1.5 text-[0.8rem] leading-relaxed text-signal-label">
            Pull a history from chess.com or Lichess, or paste your own PGN, then name the account
            you are studying. Every move is scored locally.
          </p>
        </div>
        <PgnIntake existingPgns={existingPgns} />
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search players or events"
            className="min-w-[180px] flex-1 border border-signal-line bg-signal-surface px-3 py-2 font-mono text-[0.7rem] text-signal-ink placeholder:text-signal-label/60 focus:border-signal-engine focus:outline-none"
          />
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="border border-signal-line bg-signal-surface px-3 py-2 font-mono text-[0.7rem] text-signal-ink focus:border-signal-engine focus:outline-none"
          >
            <option value="all">All accounts</option>
            {subjects.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        {isLoading ? (
          <div className="border border-signal-line bg-signal-surface px-4 py-10 text-center font-mono text-[0.7rem] text-signal-label">
            Loading library…
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            title={games.length ? "No games match that filter" : "Library empty"}
            text={
              games.length
                ? "Clear the search or pick another account."
                : "Load the sample games to see the pipeline end to end, or paste your own PGN on the left."
            }
          />
        ) : (
          <div className="border border-signal-line bg-signal-surface">
            <div className="hidden grid-cols-[minmax(0,1fr)_130px_88px_76px_76px_64px_32px] gap-2 border-b border-signal-line bg-signal-elevated px-3 py-2 font-mono text-[0.58rem] uppercase tracking-[0.12em] text-signal-label md:grid">
              <span>Game</span>
              <span>Subject</span>
              <span>Date</span>
              <span className="text-right">acpl</span>
              <span className="text-right">top-1</span>
              <span className="text-right">moves</span>
              <span aria-hidden="true" />
            </div>
            {filtered.map((game) => (
              <div
                key={game.id}
                className="grid grid-cols-[minmax(0,1fr)_32px] items-center border-b border-signal-line/60 transition-colors last:border-b-0 hover:bg-signal-elevated/40"
              >
                <Link
                  to="/games/$gameId"
                  params={{ gameId: game.id }}
                  className="grid grid-cols-1 gap-1 px-3 py-3 md:grid-cols-[minmax(0,1fr)_130px_88px_76px_76px_64px] md:items-center md:gap-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[0.8rem] text-signal-ink">
                      {game.white} <span className="text-signal-label">vs</span> {game.black}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[0.6rem] text-signal-label">
                      {game.result} · {game.event || "—"} · {game.time_control || "—"}
                      {game.dataset === "sample" ? " · sample" : ""}
                      {game.source && game.source !== "manual" ? ` · ${game.source}` : ""}
                    </p>
                  </div>
                  <p className="truncate font-mono text-[0.65rem] text-signal-engine">{game.subject}</p>
                  <p className="font-mono text-[0.65rem] text-signal-label">
                    {fmtDate(game.game_date)}
                  </p>
                  <p className="font-mono text-[0.7rem] text-signal-ink md:text-right">
                    {fmtNum(game.analysis?.acpl, 1)}
                  </p>
                  <p className="font-mono text-[0.7rem] text-signal-label md:text-right">
                    {fmtPct(game.analysis?.top1)}
                  </p>
                  <p className="font-mono text-[0.7rem] text-signal-label md:text-right">
                    {game.analysis?.movesAnalyzed ?? "—"}
                  </p>
                </Link>
                <button
                  type="button"
                  onClick={(event) => removeGame(event, game.id)}
                  disabled={removing === game.id}
                  aria-label={`Delete ${game.white} versus ${game.black}`}
                  className="mr-2 flex h-7 w-7 items-center justify-center border border-transparent text-signal-label transition-colors hover:border-signal-flag/50 hover:text-signal-flag disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
        {removeError ? (
          <p role="alert" className="border border-signal-flag/40 bg-signal-flag/10 px-3 py-2 font-mono text-[0.65rem] text-signal-flag">
            {removeError}
          </p>
        ) : null}
        {games.length > 0 ? <LibraryMaintenance games={games} subjects={subjects} /> : null}
      </div>
    </div>
  );
}