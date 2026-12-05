import { Link } from "@tanstack/react-router";
import { ArrowRight, FileUp } from "lucide-react";

const RULES = [
  "Post-game PGN only — never live positions",
  "No external APIs, keys or paid services",
  "Every number recomputed in your browser",
];

export default function IntakeRail() {
  return (
    <aside className="rounded-2xl bg-signal-surface p-6">
      <p className="label-xs">Data ingestion</p>

      <Link
        to="/games"
        className="mt-4 flex h-[180px] flex-col items-center justify-center gap-3 rounded-[10px] border-[1.5px] border-dashed border-signal-line bg-signal-base/50 px-4 text-center transition-colors hover:border-signal-engine hover:bg-signal-engine/5"
      >
        <FileUp className="h-6 w-6 text-signal-engine" />
        <span className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-signal-ink">
          Paste or drop a PGN
        </span>
        <span className="font-mono text-[0.6rem] leading-relaxed text-signal-label">
          Single game or full archive
        </span>
      </Link>

      <div className="mt-5 space-y-2.5">
        {RULES.map((rule, index) => (
          <div key={rule} className="flex items-start gap-2.5">
            <span className="mt-[2px] font-mono text-[0.55rem] text-signal-engine">
              0{index + 1}
            </span>
            <p className="font-mono text-[0.62rem] leading-relaxed text-signal-label">{rule}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 border-t border-signal-line pt-4">
        <p className="label-xs">Engine</p>
        <p className="mt-2 font-mono text-[0.68rem] leading-relaxed text-signal-ink">
          Local evaluator
          <span className="text-signal-label"> · alpha-beta, material + piece-square</span>
        </p>
        <p className="mt-1 font-mono text-[0.6rem] leading-relaxed text-signal-label">
          A transparent baseline, not Stockfish. Depth is configurable per run.
        </p>
      </div>

      <Link
        to="/games"
        className="mt-6 flex items-center justify-between rounded-[10px] border border-signal-line px-3 py-2.5 font-mono text-[0.64rem] uppercase tracking-[0.14em] text-signal-label transition-colors hover:border-signal-engine hover:text-signal-engine"
      >
        Open intake
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </aside>
  );
}