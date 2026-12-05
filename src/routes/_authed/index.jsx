import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import Board3D from "@/components/board/Board3D";
import CountUp from "@/components/common/CountUp";
import IntakeRail from "@/components/dashboard/IntakeRail";
import ReportStage from "@/components/dashboard/ReportStage";
import DetectorMatrix from "@/components/dashboard/DetectorMatrix";
import FocusStage from "@/components/dashboard/FocusStage";
import { useGames } from "@/hooks/useGames";
import { matrixRows } from "@/lib/analysis/matrix";
import {
  buildProfile,
  libraryBaseline,
  runDetectors,
  summarizeDetectors,
} from "@/lib/analysis/detectors";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/")({
  component: OverviewPage,
  head: () => ({ meta: [{ title: "Overview · Anti-Cheat Detection Tool" }] }),
});

const STEPS = [
  "Load the sample games to see the whole pipeline run end to end.",
  "Paste your own PGN and name the account you are studying.",
  "Read the method page before trusting any detector.",
];

function OverviewPage() {
  const { data: games = [] } = useGames();
  const [hovered, setHovered] = useState(null);

  const derived = useMemo(() => {
    const analysed = games.filter((game) => game.analysis?.movesAnalyzed);
    const subjects = [...new Set(games.map((game) => game.subject).filter(Boolean))];
    const totalMoves = analysed.reduce((acc, game) => acc + game.analysis.movesAnalyzed, 0);
    const library = libraryBaseline(games);

    const counts = new Map();
    for (const game of analysed) {
      counts.set(game.subject, (counts.get(game.subject) || 0) + game.analysis.movesAnalyzed);
    }
    const focusName = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    const profile = focusName
      ? buildProfile({
          subject: focusName,
          games: games.filter((game) => game.subject === focusName),
          allGames: games,
        })
      : null;
    const detectors = profile ? runDetectors(profile, library) : null;
    const summary = detectors ? summarizeDetectors(detectors) : null;

    return {
      analysed,
      subjects,
      totalMoves,
      profile,
      detectors,
      summary,
      matrix: matrixRows(detectors),
    };
  }, [games]);

  const metrics = [
    {
      label: "Games analysed",
      value: derived.analysed.length,
      note: games.length ? `${games.length} in library` : "library empty",
    },
    { label: "Accounts", value: derived.subjects.length, note: "under study" },
    { label: "Moves scored", value: derived.totalMoves, note: "across all games" },
    { label: "Determinations", value: 0, note: "signals only", tone: "clean" },
  ];

  return (
    <div className="space-y-14">
      <section className="grid items-center gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="label-xs text-signal-engine">Research instrument</p>
          <h1 className="mt-4 font-display text-[clamp(2rem,3.4vw,3.2rem)] font-semibold uppercase leading-[0.98] tracking-[-0.01em] text-signal-ink">
            Anti-cheat analysis intelligence system
          </h1>
          <p className="mt-5 max-w-xl text-[0.95rem] leading-relaxed text-signal-label">
            Move-selection, temporal, historical and opponent-network analysis over your own PGN
            collections. Five independent detectors, each reported on its own terms. No cheating
            determinations are made.
          </p>

          <div className="mt-8">
            <Link
              to="/games"
              className="inline-flex h-12 items-center gap-2 rounded-[10px] bg-signal-engine px-5 font-mono text-[0.68rem] uppercase tracking-[0.14em] text-signal-base transition-opacity hover:opacity-90"
            >
              Open PGN intake
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <p className="mt-4 font-mono text-[0.6rem] uppercase tracking-[0.12em] text-signal-label">
            Signals are research leads, not determinations.
          </p>
        </div>

        <div className="lg:col-span-7">
          <div className="mx-auto w-full max-w-[440px] px-2 py-8 lg:px-4">
            <Board3D
              markers={derived.matrix.rows}
              activeIndex={hovered}
              onHoverMarker={setHovered}
            />
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-y-8 md:grid-cols-4 md:divide-x md:divide-signal-line">
        {metrics.map((metric, index) => (
          <div key={metric.label} className={cn("md:px-8", index === 0 && "md:pl-0")}>
            <p
              className={cn(
                "font-display text-[clamp(2rem,3.4vw,2.75rem)] font-semibold leading-none tracking-tight",
                metric.tone === "clean" ? "text-signal-clean" : "text-signal-ink"
              )}
            >
              <CountUp value={metric.value} />
            </p>
            <p className="label-xs mt-3">{metric.label}</p>
            <p className="mt-1.5 font-mono text-[0.6rem] text-signal-label">{metric.note}</p>
          </div>
        ))}
      </section>

      {games.length === 0 ? (
        <section className="grid gap-6 border-t border-signal-line pt-10 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <div key={step}>
              <p className="font-mono text-[3rem] font-semibold leading-none text-signal-line">
                0{index + 1}
              </p>
              <p className="mt-3 text-[0.9rem] leading-relaxed text-signal-label">{step}</p>
            </div>
          ))}
        </section>
      ) : null}

      <DetectorMatrix
        rows={derived.matrix.rows}
        live={derived.matrix.live}
        activeIndex={hovered}
        onHover={setHovered}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        {derived.profile ? (
          <FocusStage profile={derived.profile} summary={derived.summary} />
        ) : (
          <ReportStage />
        )}
        <IntakeRail />
      </div>

      <p className="border-t border-signal-line pt-6 font-mono text-[0.62rem] leading-relaxed text-signal-label">
        Signals are research leads. Suspicious behaviour in a game, suspicious behaviour on an
        account and cheating are three different problems, and none of them is established by this
        platform.
      </p>
    </div>
  );
}