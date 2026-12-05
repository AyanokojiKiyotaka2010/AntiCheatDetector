import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Info, ShieldAlert } from "lucide-react";
import { listHypotheses, seedHypothesesIfEmpty, updateHypothesisStatus } from "@/lib/appData";
import { SAMPLE_HYPOTHESES } from "@/lib/analysis/samples";
import HypothesisLog from "@/components/methdology/HypothesisLog";
import DetectorReference from "@/components/methdology/DetectorReference";

export const Route = createFileRoute("/_authed/methodology")({
  component: MethodologyPage,
  head: () => ({ meta: [{ title: "Method · Anti-Cheat Detection Tool" }] }),
});

const PRINCIPLES = [
  {
    index: "01",
    title: "What it does",
    body: "Scores every move of a finished game, extracts timing where clocks exist, aggregates an account's history and reports five detectors independently.",
  },
  {
    index: "02",
    title: "What it refuses",
    body: "No live positions, no move suggestions, no platform internals, no private data, no single weighted score, no verdicts.",
  },
  {
    index: "03",
    title: "What it runs on",
    body: "A local evaluator in your browser, storage in your own account, and public game data. No paid API and no key.",
  },
];

const LIMITS = [
  "The evaluator is a material and piece-square baseline with shallow search, not Stockfish. Absolute centipawn values are not comparable with platform Game Review.",
  "Clock analysis needs [%clk] or [%emt] annotations. Increment is inferred from the TimeControl header and may be wrong.",
  "Rating priors are illustrative. A real conclusion needs a matched control group, not a single account.",
  "Phase boundaries are fixed rules of thumb, not a model.",
  "Nothing here observes live games, accounts or devices, and it never will.",
];

function MethodologyPage() {
  const queryClient = useQueryClient();
  const seeded = useRef(false);

  const { data: hypotheses = [], isLoading } = useQuery({
    queryKey: ["hypotheses"],
    queryFn: listHypotheses,
  });

  useEffect(() => {
    if (isLoading || seeded.current || hypotheses.length > 0) return;
    seeded.current = true;
    seedHypothesesIfEmpty(SAMPLE_HYPOTHESES)
      .then(() => queryClient.invalidateQueries({ queryKey: ["hypotheses"] }))
      .catch((error) => console.error("Could not seed methodology hypotheses:", error));
  }, [isLoading, hypotheses.length, queryClient]);

  async function updateStatus(hypothesis, status) {
    await updateHypothesisStatus(hypothesis.id, status);
    queryClient.invalidateQueries({ queryKey: ["hypotheses"] });
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-6 border-b border-signal-line pb-5">
        <div>
          <p className="label-xs">Method</p>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-signal-ink">
            Method and limits
          </h1>
          <p className="mt-2 max-w-2xl text-[0.82rem] leading-relaxed text-signal-label">
            Suspicious chess behaviour, suspicious account behaviour and cheating are three different
            problems. This platform measures the first two and never concludes the third.
          </p>
        </div>
        <dl className="flex gap-px bg-signal-line">
          {[
            ["Detectors", "5"],
            ["Hypotheses", hypotheses.length ? String(hypotheses.length) : "—"],
            ["Verdicts", "0"],
          ].map(([label, value]) => (
            <div key={label} className="min-w-[92px] bg-signal-surface px-4 py-3">
              <dt className="label-xs">{label}</dt>
              <dd className="mt-1.5 font-mono text-lg font-semibold text-signal-ink">{value}</dd>
            </div>
          ))}
        </dl>
      </header>

      <section className="grid gap-px bg-signal-line md:grid-cols-3">
        {PRINCIPLES.map((card) => (
          <div key={card.index} className="bg-signal-surface p-4">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-[0.56rem] text-signal-engine">{card.index}</span>
              <p className="label-xs">{card.title}</p>
            </div>
            <p className="mt-2 text-[0.78rem] leading-relaxed text-signal-label">{card.body}</p>
          </div>
        ))}
      </section>

      <HypothesisLog hypotheses={hypotheses} loading={isLoading} onStatus={updateStatus} />

      <DetectorReference />

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="border border-signal-line bg-signal-surface p-4">
          <div className="flex items-center gap-2">
            <Info className="h-3.5 w-3.5 text-signal-engine" />
            <p className="label-xs">Known limitations</p>
          </div>
          <ul className="mt-3 space-y-2.5">
            {LIMITS.map((limit) => (
              <li key={limit} className="flex gap-2">
                <span className="mt-[7px] h-1 w-1 shrink-0 bg-signal-label" />
                <span className="font-mono text-[0.62rem] leading-relaxed text-signal-label">{limit}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="border border-signal-line bg-signal-surface p-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-3.5 w-3.5 text-signal-flag" />
            <p className="label-xs">False positives</p>
          </div>
          <p className="mt-3 text-[0.78rem] leading-relaxed text-signal-label">
            A detector that flags 1,000 accounts where 100 are genuinely assisted produces 900 wrongly
            accused people. Precision, recall, calibration and independent human review all matter
            before any threshold is used on a real account. This build reports ratios and sample sizes
            so those numbers can be computed, and it deliberately stops short of a verdict.
          </p>
          <p className="mt-3 border-t border-signal-line pt-3 font-mono text-[0.62rem] leading-relaxed text-signal-label">
            Report status is deliberately conservative: two independent elevated detectors are
            required before the status reads “requires further investigation”.
          </p>
        </div>
      </section>
    </div>
  );
}