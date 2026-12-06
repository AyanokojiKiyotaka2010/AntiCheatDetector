import { useEffect, useRef, useState } from "react";
import { fmtNum, fmtPct } from "@/lib/analysis/format";
import { analyzeGameWithStockfish } from "@/lib/chess/stockfishAnalysis";
import MetricTile from "@/components/analysis/MetricTile";
import MoveTable from "@/components/analysis/MoveTable";

const DEPTHS = [8, 10, 12];

export default function StockfishAnalysisPanel({ pgnText, subjectColor }) {
  const [depth, setDepth] = useState(8);
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState("");
  const controllerRef = useRef(null);

  useEffect(
    () => () => {
      controllerRef.current?.abort();
    },
    [],
  );

  async function runAnalysis() {
    const controller = new AbortController();
    controllerRef.current = controller;
    setRunning(true);
    setProgress({ completed: 0, total: 0 });
    setError("");
    setResult(null);

    try {
      const analysis = await analyzeGameWithStockfish({
        pgnText,
        subjectColor,
        depth,
        signal: controller.signal,
        onProgress: setProgress,
      });
      setResult(analysis);
    } catch (err) {
      if (err?.name !== "AbortError") {
        setError(err?.message || "Stockfish analysis failed.");
      }
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null;
      setRunning(false);
    }
  }

  function cancelAnalysis() {
    controllerRef.current?.abort();
  }

  return (
    <section className="space-y-3">
      <div className="border border-signal-line bg-signal-surface p-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="label-xs">Stockfish browser analysis</p>
            <p className="mt-1 font-mono text-[0.62rem] leading-relaxed text-signal-label">
              Runs locally in this browser; the PGN is not sent to Stockfish servers.
            </p>
          </div>
          <label className="flex items-center gap-2 font-mono text-[0.62rem] text-signal-label">
            Depth
            <select
              value={depth}
              onChange={(event) => setDepth(Number(event.target.value))}
              disabled={running}
              className="border border-signal-line bg-signal-elevated px-2 py-1.5 text-signal-ink disabled:opacity-50"
            >
              {DEPTHS.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={running ? cancelAnalysis : runAnalysis}
            className="border border-signal-engine px-3 py-2 font-mono text-[0.65rem] uppercase tracking-[0.1em] text-signal-engine transition-colors hover:bg-signal-engine/10"
          >
            {running ? "Cancel analysis" : result ? "Run again" : "Analyze with Stockfish"}
          </button>
          {running ? (
            <p aria-live="polite" className="font-mono text-[0.62rem] text-signal-label">
              Scoring move {progress?.completed ?? 0}
              {progress?.total ? ` of ${progress.total}` : ""}
              {progress?.san ? ` · ${progress.san}` : ""}
            </p>
          ) : null}
        </div>
        {error ? (
          <p role="alert" className="mt-3 border border-signal-flag/40 bg-signal-flag/10 px-3 py-2 font-mono text-[0.65rem] text-signal-flag">
            {error}
          </p>
        ) : null}
      </div>

      {result ? (
        <>
          <div className="grid grid-cols-2 gap-2">
            <MetricTile
              label="Stockfish ACPL"
              value={fmtNum(result.acpl, 1)}
              note={`Depth ${result.depth} · ${result.movesAnalyzed} scored moves`}
              accent="engine"
            />
            <MetricTile
              label="Best-move match"
              value={fmtPct(result.top1)}
              note={`Across ${result.subjectMoves} subject moves`}
            />
          </div>
          <MoveTable moves={result.moves} />
          <p className="font-mono text-[0.58rem] leading-relaxed text-signal-label">
            {result.engine} · This is move-quality analysis, not a finding of cheating. Results may differ
            from the stored lightweight analysis.
          </p>
        </>
      ) : null}
    </section>
  );
}
