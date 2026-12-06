import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowLeft, ExternalLink } from "lucide-react";
import MetricTile from "@/components/analysis/MetricTile";
import MoveTable from "@/components/analysis/MoveTable";
import PhaseCompare from "@/components/analysis/PhaseCompare";
import ThinkChart from "@/components/analysis/thinkChart";
import GameReplayBoard from "@/components/games/GameReplayBoard";
import StockfishAnalysisPanel from "@/components/games/StockfishAnalysisPanel";
import { useGame, useGameDetail } from "@/hooks/useGames";
import { fmtDate, fmtNum, fmtPct } from "@/lib/analysis/format";
import { parsePgn } from "@/lib/chess/pgn";

export const Route = createFileRoute("/_authed/games/$gameId/")({
  ssr: false,
  component: GameDetailPage,
  head: () => ({ meta: [{ title: "Game analysis · Anti-Cheat Detection Tool" }] }),
});

function safeOriginalGameUrl(candidate) {
  if (!candidate) return null;
  try {
    const url = new URL(candidate);
    const host = url.hostname.toLowerCase();
    const supportedHost =
      host === "lichess.org" ||
      host.endsWith(".lichess.org") ||
      host === "chess.com" ||
      host.endsWith(".chess.com");
    return url.protocol === "https:" && supportedHost ? url.href : null;
  } catch {
    return null;
  }
}

function GameDetailPage() {
  const { gameId } = Route.useParams();
  const { data: game, isLoading, error: gameError } = useGame(gameId);
  const {
    data: detail,
    isLoading: detailLoading,
    isError: detailIsError,
    error: detailError,
  } = useGameDetail(gameId);
  const [engine, setEngine] = useState("lightweight");

  const parsed = useMemo(() => {
    if (!game?.pgn) {
      return { plies: [], headers: {}, error: "This game has no stored PGN to replay or analyze." };
    }
    try {
      const [firstGame] = parsePgn(game.pgn);
      return firstGame
        ? { plies: firstGame.plies, headers: firstGame.headers, error: "" }
        : { plies: [], headers: {}, error: "No legal moves were found in this game's PGN." };
    } catch (err) {
      return { plies: [], headers: {}, error: err?.message || "The game PGN could not be parsed." };
    }
  }, [game?.pgn]);

  if (isLoading) {
    return <p className="border border-signal-line bg-signal-surface px-4 py-8 font-mono text-[0.7rem] text-signal-label">Loading game…</p>;
  }
  if (gameError || !game) {
    return (
      <div role="alert" className="border border-signal-flag/40 bg-signal-flag/10 px-4 py-5 font-mono text-[0.7rem] text-signal-flag">
        {gameError?.message || "This game could not be found."}
      </div>
    );
  }

  const subjectColor =
    game.subject_color ||
    (game.subject === game.white ? "white" : game.subject === game.black ? "black" : null);
  const savedAnalysis = game.analysis || {};
  const savedMoves = detail?.moves || savedAnalysis.moves || [];
  const originalGameUrl = safeOriginalGameUrl(
    game.source_url || parsed.headers.Link || parsed.headers.Site,
  );
  const originalHost = originalGameUrl ? new URL(originalGameUrl).hostname : "";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            to="/games"
            className="mb-2 inline-flex items-center gap-1.5 font-mono text-[0.62rem] uppercase tracking-[0.1em] text-signal-label hover:text-signal-engine"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Game library
          </Link>
          <h1 className="font-display text-xl font-bold tracking-tight text-signal-ink">
            {game.white} <span className="text-signal-label">vs</span> {game.black}
          </h1>
          <p className="mt-1 font-mono text-[0.62rem] text-signal-label">
            {game.result || "*"} · {game.event || "Unknown event"} · {fmtDate(game.game_date)}
            {game.time_control ? ` · ${game.time_control}` : ""}
          </p>
        </div>
        {originalGameUrl ? (
          <a
            href={originalGameUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 border border-signal-line bg-signal-surface px-3 py-2 font-mono text-[0.62rem] uppercase tracking-[0.08em] text-signal-engine hover:border-signal-engine"
          >
            Open on {originalHost.includes("lichess.org") ? "Lichess" : "Chess.com"}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        ) : null}
      </div>

      {detailIsError ? (
        <p role="alert" className="border border-signal-flag/40 bg-signal-flag/10 px-3 py-2 font-mono text-[0.62rem] text-signal-flag">
          Per-move details could not be loaded: {detailError?.message || "Unknown data error"}
          {savedAnalysis.moves ? " Stored summary data remains available." : ""}
        </p>
      ) : null}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(360px,0.9fr)]">
        <div className="space-y-4">
          {parsed.error ? (
            <p role="alert" className="border border-signal-flag/40 bg-signal-flag/10 px-3 py-2 font-mono text-[0.65rem] text-signal-flag">
              {parsed.error}
            </p>
          ) : (
            <GameReplayBoard plies={parsed.plies} flip={subjectColor === "black"} />
          )}
          {detailLoading ? (
            <p className="font-mono text-[0.62rem] text-signal-label">Loading move details…</p>
          ) : null}
          {engine === "lightweight" && savedMoves.length ? (
            <>
              <ThinkChart moves={savedMoves} />
              <MoveTable moves={savedMoves} />
              <PhaseCompare phases={savedAnalysis.phases} />
            </>
          ) : null}
          {engine === "lightweight" && !savedMoves.length ? (
            <p className="border border-signal-line bg-signal-surface px-3 py-4 font-mono text-[0.65rem] text-signal-label">
              No saved move-by-move lightweight analysis is available for this game.
            </p>
          ) : null}
        </div>

        <div className="space-y-3">
          <div className="border border-signal-line bg-signal-surface p-3">
            <p className="label-xs">Analysis engine</p>
            <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="Analysis engine">
              {[
                { id: "lightweight", label: "Lightweight" },
                { id: "stockfish", label: "Stockfish" },
              ].map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={engine === option.id}
                  onClick={() => setEngine(option.id)}
                  className={`border px-3 py-2 font-mono text-[0.65rem] transition-colors ${
                    engine === option.id
                      ? "border-signal-engine bg-signal-engine/10 text-signal-engine"
                      : "border-signal-line text-signal-label hover:border-signal-engine"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {engine === "lightweight" ? (
            <>
              <div className="grid grid-cols-2 gap-2">
                <MetricTile
                  label="Stored ACPL"
                  value={fmtNum(savedAnalysis.acpl, 1)}
                  note={`Lightweight engine · depth ${game.engine_depth ?? "—"}`}
                  accent="engine"
                />
                <MetricTile
                  label="Best-move match"
                  value={fmtPct(savedAnalysis.top1)}
                  note={`${savedAnalysis.movesAnalyzed ?? 0} analyzed subject moves`}
                />
              </div>
              <p className="font-mono text-[0.58rem] leading-relaxed text-signal-label">
                Showing the lightweight analysis saved when this game was imported.
              </p>
            </>
          ) : (
            <StockfishAnalysisPanel pgnText={game.pgn} subjectColor={subjectColor} />
          )}
          {game.source ? (
            <p className="font-mono text-[0.58rem] text-signal-label">
              Source: {game.source}
            </p>
          ) : null}
        </div>
      </div>

      {engine === "stockfish" ? (
        <p className="border-t border-signal-line pt-3 font-mono text-[0.58rem] leading-relaxed text-signal-label">
          Stockfish is free software under GPL-3.0. See the{" "}
          <a className="text-signal-engine underline" href="/stockfish/Copying.txt" target="_blank" rel="noopener noreferrer">
            license
          </a>{" "}
          and{" "}
          <a
            className="text-signal-engine underline"
            href="https://github.com/nmrugg/stockfish.js/tree/v19.0.1"
            target="_blank"
            rel="noopener noreferrer"
          >
            corresponding source
          </a>
          .
        </p>
      ) : null}
    </div>
  );
}
