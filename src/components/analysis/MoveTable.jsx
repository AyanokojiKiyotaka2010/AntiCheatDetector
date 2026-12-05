import { cn } from "@/lib/utils";
import { cplCell, cplTone } from "@/lib/analysis/format";

function MoveCell({ move, label }) {
  if (!move) return <div className="min-h-[34px] px-2 py-1.5" />;
  return (
    <div className={cn("flex min-h-[34px] items-center justify-between gap-2 px-2 py-1.5", cplCell(move.cpl))}>
      <span className="font-mono text-[0.72rem] text-signal-ink">{move.san}</span>
      <span className="flex items-center gap-2">
        {typeof move.think === "number" ? (
          <span className="font-mono text-[0.58rem] text-signal-label">{Math.round(move.think)}s</span>
        ) : null}
        <span className={cn("font-mono text-[0.62rem] tabular-nums", cplTone(move.cpl))}>{move.cpl}</span>
      </span>
      <span className="sr-only">{label}</span>
    </div>
  );
}

export default function MoveTable({ moves }) {
  if (!moves?.length) return null;

  const pairs = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({ number: i / 2 + 1, white: moves[i], black: moves[i + 1] || null });
  }

  return (
    <div className="border border-signal-line bg-signal-surface">
      <div className="flex items-center justify-between border-b border-signal-line px-3 py-2">
        <p className="label-xs">Move matrix</p>
        <p className="font-mono text-[0.58rem] uppercase tracking-[0.12em] text-signal-label">
          san · seconds · centipawn loss
        </p>
      </div>
      <div className="max-h-[420px] overflow-y-auto">
        <div className="sticky top-0 z-10 grid grid-cols-[42px_1fr_1fr] border-b border-signal-line bg-signal-elevated">
          <div className="px-2 py-1.5 font-mono text-[0.58rem] uppercase tracking-[0.12em] text-signal-label">#</div>
          <div className="px-2 py-1.5 font-mono text-[0.58rem] uppercase tracking-[0.12em] text-signal-label">White</div>
          <div className="px-2 py-1.5 font-mono text-[0.58rem] uppercase tracking-[0.12em] text-signal-label">Black</div>
        </div>
        {pairs.map((pair) => (
          <div key={pair.number} className="grid grid-cols-[42px_1fr_1fr] border-b border-signal-line/60 last:border-b-0">
            <div className="px-2 py-1.5 font-mono text-[0.62rem] text-signal-label">{pair.number}.</div>
            <MoveCell move={pair.white} label="white move" />
            <MoveCell move={pair.black} label="black move" />
          </div>
        ))}
      </div>
    </div>
  );
}