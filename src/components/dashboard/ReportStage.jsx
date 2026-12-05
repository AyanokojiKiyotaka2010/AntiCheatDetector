const PHASES = [
  { label: "Opening", acpl: 11, n: 18 },
  { label: "Middlegame", acpl: 24, n: 42 },
  { label: "Endgame", acpl: 9, n: 20 },
];

// Fixed illustrative centipawn-loss sequence for the heat strip.
const STRIP = [
  4, 6, 2, 9, 14, 3, 7, 22, 5, 2, 8, 11, 4, 3, 16, 28, 6, 4, 9, 2, 5, 12, 7, 3, 41, 18, 6, 4, 9, 3,
  2, 7, 15, 5, 3, 8, 4, 26, 6, 2, 5, 3, 9, 4, 2, 6, 12, 3,
];

function tone(cpl) {
  if (cpl <= 5) return "bg-signal-clean/80";
  if (cpl <= 15) return "bg-signal-clean/40";
  if (cpl <= 30) return "bg-signal-engine/50";
  return "bg-signal-flag/70";
}

export default function ReportStage() {
  return (
    <section className="rounded-2xl bg-signal-surface p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="label-xs">Analysis status</p>
          <h2 className="mt-2 font-display text-lg font-semibold tracking-tight text-signal-engine">
            Requires further investigation
          </h2>
        </div>
        <span className="border border-signal-line bg-signal-elevated px-2 py-1 font-mono text-[0.6rem] uppercase tracking-[0.14em] text-signal-label">
          Illustrative · not a real player
        </span>
      </div>

      <p className="mt-3 max-w-xl text-[0.8rem] leading-relaxed text-signal-label">
        Two independent signals are elevated. Multiple signals warrant review; this is a research
        lead, not a determination.
      </p>

      <div className="mt-6">
        <div className="flex items-center justify-between">
          <p className="label-xs">Move-quality deviation</p>
          <p className="font-mono text-[0.6rem] uppercase tracking-[0.12em] text-signal-label">
            centipawn loss per ply
          </p>
        </div>
        <div className="mt-3 flex h-12 w-full gap-[2px]">
          {STRIP.map((cpl, i) => (
            <div
              key={i}
              className={`flex-1 ${tone(cpl)}`}
              style={{ opacity: 0.35 + Math.min(0.65, cpl / 60) }}
              title={`ply ${i + 1} · ${cpl} cp`}
            />
          ))}
        </div>
        <div className="mt-2 flex items-center justify-between font-mono text-[0.58rem] uppercase tracking-[0.1em] text-signal-label">
          <span>0 cp</span>
          <span>60+ cp</span>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-px bg-signal-line">
        {PHASES.map((phase) => (
          <div key={phase.label} className="bg-signal-surface px-3 py-4">
            <p className="label-xs">{phase.label}</p>
            <p className="mt-2 font-mono text-xl font-semibold text-signal-ink">{phase.acpl}</p>
            <p className="mt-1 font-mono text-[0.6rem] text-signal-label">acpl · n={phase.n}</p>
          </div>
        ))}
      </div>

      <p className="mt-5 border-t border-signal-line pt-4 font-mono text-[0.62rem] leading-relaxed text-signal-label">
        Illustrative output only. Not an actual player's analysis and not a validated detection
        model. No cheating determination is made.
      </p>
    </section>
  );
}