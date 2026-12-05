import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const DETECTORS = [
  {
    name: "Move-selection anomaly",
    question: "Is move quality surprising given the position and the player's strength?",
    metric: "acpl against a library baseline or a rating prior",
    threshold: "ratio ≤ 0.75 over 80+ scored moves",
    needs: "80 scored moves, plus a comparable baseline",
    confounder: "Shallow search flatters everyone; priors are heuristic.",
  },
  {
    name: "Performance inconsistency",
    question: "Does strength differ between critical and routine positions?",
    metric: "critical acpl ÷ routine acpl, and the spread across phases",
    threshold: "ratio ≤ 0.60 or phase spread ≤ 0.45",
    needs: "25+ critical and 25+ routine positions",
    confounder: "Strong players naturally play better when it matters.",
  },
  {
    name: "Temporal thinking pattern",
    question: "Do unusually long thinks end in unusually strong moves?",
    metric: "long-think top-1 rate minus the base top-1 rate",
    threshold: "gap ≥ 25 points over 15+ long thinks",
    needs: "clock annotations on half the moves",
    confounder: "That is also how humans calculate. Needs many samples.",
  },
  {
    name: "Historical deviation",
    question: "Has playing strength shifted beyond what rating explains?",
    metric: "recent acpl versus the account's own earlier baseline",
    threshold: "≥ 25% improvement with a rating change under 100",
    needs: "4+ dated games",
    confounder: "Improvement, transfer and recalibration all look the same.",
  },
  {
    name: "Opponent-network density",
    question: "Does the account meet suspicious accounts more often than chance?",
    metric: "D(p) = flagged opponents ÷ total opponents",
    threshold: "D(p) ≥ 0.25 with 5+ opponents",
    needs: "5+ opponents, at least 2 with analysed games",
    confounder: "Selection bias from rating band and playing hours.",
  },
];

function Field({ label, value, wide }) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <p className="font-mono text-[0.54rem] uppercase tracking-[0.12em] text-signal-label">{label}</p>
      <p className="mt-1 font-mono text-[0.62rem] leading-relaxed text-signal-ink/80">{value}</p>
    </div>
  );
}

export default function DetectorReference() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-signal-ink">
          Detector reference
        </h2>
        <span className="font-mono text-[0.6rem] uppercase tracking-[0.12em] text-signal-label">
          five independent signals · never combined into one score
        </span>
      </div>

      <div className="mt-3 border border-signal-line bg-signal-surface">
        {DETECTORS.map((detector, index) => {
          const open = openIndex === index;
          return (
            <div key={detector.name} className="border-b border-signal-line/60 last:border-b-0">
              <button
                type="button"
                onClick={() => setOpenIndex(open ? -1 : index)}
                className="flex w-full items-center gap-3 px-3 py-3 text-left transition-colors hover:bg-signal-elevated/30"
              >
                <span className="font-mono text-[0.56rem] text-signal-label">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0 flex-1 text-[0.8rem] text-signal-ink">{detector.name}</span>
                <span className="hidden shrink-0 font-mono text-[0.58rem] text-signal-label md:block">
                  {detector.threshold}
                </span>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 shrink-0 text-signal-label transition-transform",
                    open && "rotate-180 text-signal-engine"
                  )}
                />
              </button>
              {open ? (
                <div className="grid gap-3 border-t border-signal-line/60 bg-signal-base/30 px-3 py-3 sm:grid-cols-2">
                  <Field label="Question" value={detector.question} wide />
                  <Field label="Metric" value={detector.metric} />
                  <Field label="Elevated when" value={detector.threshold} />
                  <Field label="Needs" value={detector.needs} />
                  <Field label="Confounder" value={detector.confounder} wide />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}