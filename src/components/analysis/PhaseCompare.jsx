import { fmtNum, fmtPct } from "@/lib/analysis/format";

const PHASES = [
  { key: "opening", label: "Opening" },
  { key: "middlegame", label: "Middlegame" },
  { key: "endgame", label: "Endgame" },
];

export default function PhaseCompare({ phases }) {
  if (!phases) return null;
  const max = Math.max(
    1,
    ...PHASES.map((p) => (phases[p.key]?.acpl ? phases[p.key].acpl : 0))
  );

  return (
    <div className="border border-signal-line bg-signal-surface">
      <div className="border-b border-signal-line px-3 py-2">
        <p className="label-xs">Phase profile</p>
      </div>
      <div className="grid grid-cols-3 gap-px bg-signal-line">
        {PHASES.map((phase) => {
          const value = phases[phase.key];
          const acpl = value?.acpl ?? null;
          return (
            <div key={phase.key} className="bg-signal-surface px-3 py-4">
              <p className="label-xs">{phase.label}</p>
              <p className="mt-2 font-mono text-xl font-semibold text-signal-ink">{fmtNum(acpl, 1)}</p>
              <p className="mt-1 font-mono text-[0.58rem] text-signal-label">
                acpl · n={value?.n ?? 0}
              </p>
              <div className="mt-3 h-1 w-full bg-signal-elevated">
                <div
                  className="h-full bg-signal-engine"
                  style={{ width: `${acpl === null ? 0 : Math.min(100, (acpl / max) * 100)}%` }}
                />
              </div>
              <p className="mt-2 font-mono text-[0.58rem] text-signal-label">
                top-1 {fmtPct(value?.top1)}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}