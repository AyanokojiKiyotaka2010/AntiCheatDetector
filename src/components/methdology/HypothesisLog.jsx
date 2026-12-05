import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const STATUSES = ["draft", "testing", "supported", "inconclusive", "rejected"];

const STATUS_TONE = {
  draft: "border-signal-line bg-signal-elevated text-signal-label",
  testing: "border-signal-engine/40 bg-signal-engine/10 text-signal-engine",
  supported: "border-signal-clean/40 bg-signal-clean/10 text-signal-clean",
  inconclusive: "border-amber-400/40 bg-amber-400/10 text-amber-400",
  rejected: "border-signal-flag/40 bg-signal-flag/10 text-signal-flag",
};

const STATUS_BAR = {
  draft: "bg-signal-label",
  testing: "bg-signal-engine",
  supported: "bg-signal-clean",
  inconclusive: "bg-amber-400",
  rejected: "bg-signal-flag",
};

const FIELDS = [
  ["metric", "Metric"],
  ["prediction", "Prediction"],
  ["falsifier", "Falsifier"],
];

export default function HypothesisLog({ hypotheses, loading, onStatus }) {
  const [filter, setFilter] = useState("all");
  const [openId, setOpenId] = useState(null);

  const counts = useMemo(() => {
    const next = { all: hypotheses.length };
    STATUSES.forEach((status) => {
      next[status] = hypotheses.filter((item) => item.status === status).length;
    });
    return next;
  }, [hypotheses]);

  const visible = filter === "all" ? hypotheses : hypotheses.filter((item) => item.status === filter);

  return (
    <section>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-signal-ink">
          Research log
        </h2>
        <span className="font-mono text-[0.6rem] uppercase tracking-[0.12em] text-signal-label">
          {hypotheses.length} hypotheses · click a row for the test
        </span>
      </div>

      <div className="mt-3 border border-signal-line bg-signal-surface">
        <div className="border-b border-signal-line px-3 py-2.5">
          <div className="flex h-1 w-full overflow-hidden bg-signal-elevated">
            {STATUSES.map((status) =>
              counts[status] ? (
                <div
                  key={status}
                  className={STATUS_BAR[status]}
                  style={{ width: `${(counts[status] / Math.max(1, counts.all)) * 100}%` }}
                />
              ) : null
            )}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1">
            {["all", ...STATUSES].map((status) => {
              const active = filter === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setFilter(status)}
                  className={cn(
                    "border px-2 py-1 font-mono text-[0.56rem] uppercase tracking-[0.1em] transition-colors",
                    active
                      ? "border-signal-engine bg-signal-engine/10 text-signal-engine"
                      : "border-signal-line text-signal-label hover:text-signal-ink"
                  )}
                >
                  {status}
                  <span className={active ? "ml-1 text-signal-engine/70" : "ml-1 text-signal-label/60"}>
                    {counts[status]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <p className="px-4 py-6 font-mono text-[0.65rem] text-signal-label">Loading…</p>
        ) : visible.length === 0 ? (
          <p className="px-4 py-6 font-mono text-[0.65rem] text-signal-label">
            Nothing in this state yet.
          </p>
        ) : (
          visible.map((hypothesis) => {
            const open = openId === hypothesis.id;
            return (
              <div key={hypothesis.id} className="border-b border-signal-line/60 last:border-b-0">
                <div className="flex flex-wrap items-start gap-2 px-3 py-3">
                  <button
                    type="button"
                    onClick={() => setOpenId(open ? null : hypothesis.id)}
                    className="flex min-w-0 flex-1 items-start gap-3 text-left"
                  >
                    <span className="mt-0.5 font-mono text-[0.6rem] uppercase tracking-[0.12em] text-signal-engine">
                      {hypothesis.code}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[0.8rem] leading-relaxed text-signal-ink">
                        {hypothesis.statement}
                      </span>
                      <span className="mt-1 block font-mono text-[0.55rem] uppercase tracking-[0.1em] text-signal-label">
                        {hypothesis.category}
                      </span>
                    </span>
                    <ChevronDown
                      className={cn(
                        "mt-0.5 h-3.5 w-3.5 shrink-0 text-signal-label transition-transform",
                        open && "rotate-180 text-signal-engine"
                      )}
                    />
                  </button>
                  <select
                    value={hypothesis.status}
                    onChange={(event) => onStatus(hypothesis, event.target.value)}
                    className={cn(
                      "shrink-0 border px-2 py-1 font-mono text-[0.56rem] uppercase tracking-[0.1em] focus:outline-none",
                      STATUS_TONE[hypothesis.status] || STATUS_TONE.inconclusive
                    )}
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
                {open ? (
                  <div className="grid gap-3 border-t border-signal-line/60 bg-signal-base/30 px-3 py-3 sm:grid-cols-3">
                    {FIELDS.map(([key, label]) =>
                      hypothesis[key] ? (
                        <div key={key}>
                          <p className="font-mono text-[0.54rem] uppercase tracking-[0.12em] text-signal-label">
                            {label}
                          </p>
                          <p className="mt-1 font-mono text-[0.62rem] leading-relaxed text-signal-ink/80">
                            {hypothesis[key]}
                          </p>
                        </div>
                      ) : null
                    )}
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}