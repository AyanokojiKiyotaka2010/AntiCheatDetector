import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Share2 } from "lucide-react";
import ReportCard from "@/components/analysis/ReportCard";
import MetricTile from "@/components/analysis/MetricTile";
import PhaseCompare from "@/components/analysis/PhaseCompare";
import EmptyState from "@/components/common/EmptyState";
import PlayerTrend from "@/components/players/PlayerTrend";
import { useGames } from "@/hooks/useGames";
import {
  buildProfile,
  libraryBaseline,
  runDetectors,
  summarizeDetectors,
} from "@/lib/analysis/detectors";
import { fmtNum, fmtPct } from "@/lib/analysis/format";
import { buildReportPayload, downloadReportJson, downloadReportPdf } from "@/lib/analysis/report";

export const Route = createFileRoute("/_authed/players/$playerName")({
  component: PlayerProfilePage,
  head: () => ({ meta: [{ title: "Account report · Anti-Cheat Detection Tool" }] }),
});

function PlayerProfilePage() {
  const { playerName } = Route.useParams();
  const { data: games = [], isLoading } = useGames();

  const subjectGames = games.filter((game) => game.subject === playerName);
  const library = libraryBaseline(games);
  const profile = buildProfile({ subject: playerName, games: subjectGames, allGames: games });
  const detectors = runDetectors(profile, library);
  const summary = summarizeDetectors(detectors);

  const reportPayload = () =>
    buildReportPayload({
      profile,
      detectors,
      summary,
      depth: subjectGames[0]?.engine_depth ?? null,
    });

  if (isLoading) {
    return (
      <div className="border border-signal-line bg-signal-surface px-4 py-10 text-center font-mono text-[0.7rem] text-signal-label">
        Loading account…
      </div>
    );
  }

  if (subjectGames.length === 0) {
    return (
      <EmptyState
        title="No games for this account"
        text="Analyse a game with this account as the subject, then come back."
        action={
          <Link
            to="/games"
            className="border border-signal-line px-3 py-2 font-mono text-[0.62rem] uppercase tracking-[0.14em] text-signal-label"
          >
            Open intake
          </Link>
        }
      />
    );
  }

  const asymmetry =
    profile.wonAcpl && profile.lostAcpl ? profile.wonAcpl / profile.lostAcpl : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/players"
          className="inline-flex items-center gap-2 font-mono text-[0.62rem] uppercase tracking-[0.14em] text-signal-label transition-colors hover:text-signal-engine"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Accounts
        </Link>
        <Link
          to="/network"
          search={{ player: playerName }}
          className="inline-flex items-center gap-2 border border-signal-line px-3 py-1.5 font-mono text-[0.6rem] uppercase tracking-[0.14em] text-signal-label transition-colors hover:border-signal-engine hover:text-signal-engine"
        >
          <Share2 className="h-3 w-3" />
          Opponent network
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-px bg-signal-line md:grid-cols-4">
        <MetricTile className="border-0" label="games" value={String(profile.n)} note={`${subjectGames.length} in library`} />
        <MetricTile className="border-0" label="moves scored" value={String(profile.moves)} />
        <MetricTile className="border-0" label="acpl" value={fmtNum(profile.acpl, 1)} accent="engine" />
        <MetricTile className="border-0" label="top-1 match" value={fmtPct(profile.top1, 1)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <ReportCard
          subject={playerName}
          summary={summary}
          detectors={detectors}
          onDownloadPdf={() => downloadReportPdf(reportPayload())}
          onDownloadJson={() => downloadReportJson(reportPayload())}
        />

        <div className="space-y-4">
          <PhaseCompare phases={profile.phases} />
          <PlayerTrend games={profile.games} />

          <div className="border border-signal-line bg-signal-surface">
            <div className="border-b border-signal-line px-3 py-2">
              <p className="label-xs">Win / loss asymmetry</p>
            </div>
            <div className="space-y-2 px-3 py-3 font-mono text-[0.65rem] text-signal-label">
              <div className="flex justify-between">
                <span>acpl in wins ({profile.wonN})</span>
                <span className="text-signal-ink">{fmtNum(profile.wonAcpl, 1)}</span>
              </div>
              <div className="flex justify-between">
                <span>acpl in losses ({profile.lostN})</span>
                <span className="text-signal-ink">{fmtNum(profile.lostAcpl, 1)}</span>
              </div>
              <div className="flex justify-between">
                <span>ratio</span>
                <span className="text-signal-ink">{fmtNum(asymmetry, 2)}</span>
              </div>
              <div className="flex justify-between">
                <span>rating</span>
                <span className="text-signal-ink">
                  {profile.rating ?? "—"}
                  {profile.ratingDelta !== null ? ` (${profile.ratingDelta > 0 ? "+" : ""}${Math.round(profile.ratingDelta)})` : ""}
                </span>
              </div>
              <div className="flex justify-between">
                <span>clock coverage</span>
                <span className="text-signal-ink">{profile.clockGames} games</span>
              </div>
            </div>
            <p className="border-t border-signal-line px-3 py-2 font-mono text-[0.58rem] leading-relaxed text-signal-label">
              Losing players make more mistakes under pressure. Asymmetry alone is not evidence.
            </p>
          </div>

          <div className="border border-signal-line bg-signal-surface">
            <div className="border-b border-signal-line px-3 py-2">
              <p className="label-xs">Opponents</p>
            </div>
            <div className="max-h-[260px] overflow-y-auto">
              {profile.opponents.length === 0 ? (
                <p className="px-3 py-3 font-mono text-[0.62rem] text-signal-label">None recorded.</p>
              ) : (
                profile.opponents.slice(0, 12).map((opponent) => (
                  <div
                    key={opponent.name}
                    className="flex items-center justify-between border-b border-signal-line/60 px-3 py-2 last:border-b-0"
                  >
                    <Link
                      to="/players/$playerName"
                      params={{ playerName: opponent.name }}
                      className="truncate pr-2 font-mono text-[0.65rem] text-signal-ink transition-colors hover:text-signal-engine"
                    >
                      {opponent.name}
                    </Link>
                    <span className="shrink-0 font-mono text-[0.6rem] text-signal-label">
                      {opponent.games}g · {opponent.acpl ? `${opponent.acpl.toFixed(0)} cp` : "no data"}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}