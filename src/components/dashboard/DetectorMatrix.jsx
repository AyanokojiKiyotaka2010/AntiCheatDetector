import StatusPill from "@/components/analysis/StatusPill";
import { cn } from "@/lib/utils";

export default function DetectorMatrix({ rows, live, activeIndex, onHover }) {
  return (
    <section>
      <div className="flex items-baseline justify-between border-b border-signal-line pb-3">
        <p className="label-xs">Detector matrix</p>
        <span className="font-mono text-[0.58rem] uppercase tracking-[0.12em] text-signal-label">
          {live ? "live output" : "illustrative"}
        </span>
      </div>

      <div className="divide-y divide-signal-line">
        {rows.map((row, index) => {
          const active = activeIndex === index;
          return (
            <div
              key={row.name}
              onMouseEnter={() => onHover?.(index)}
              onMouseLeave={() => onHover?.(null)}
              className={cn(
                "group relative grid gap-3 py-6 transition-colors md:grid-cols-[44px_minmax(0,1fr)_150px] md:items-start md:gap-6",
                active ? "bg-signal-surface/60" : "hover:bg-signal-surface/40"
              )}
            >
              <span
                className={cn(
                  "absolute left-0 top-0 h-full w-[2px] origin-top bg-signal-engine transition-transform duration-200",
                  active ? "scale-y-100" : "scale-y-0 group-hover:scale-y-100"
                )}
              />
              <span className="font-mono text-[0.68rem] text-signal-label">0{index + 1}</span>

              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="font-display text-[1.05rem] font-semibold tracking-tight text-signal-ink">
                    {row.name}
                  </h3>
                  <StatusPill status={row.status} />
                </div>
                <p className="mt-2 text-[0.86rem] leading-relaxed text-signal-label">
                  {row.evidence}
                </p>
                {row.caveat ? (
                  <p className="mt-2 font-mono text-[0.6rem] leading-relaxed text-signal-label/75">
                    <span className="uppercase tracking-[0.12em] text-signal-label/50">
                      Caveat{" "}
                    </span>
                    {row.caveat}
                  </p>
                ) : null}
              </div>

              <div className="md:text-right">
                <p className="font-mono text-[1.35rem] font-semibold leading-none text-signal-ink">
                  {row.score}
                </p>
                <div className="mt-2.5 h-[2px] w-full bg-signal-elevated md:ml-auto md:w-[120px]">
                  <div
                    className="h-full bg-signal-engine transition-all duration-500"
                    style={{ width: `${Math.max(2, Math.min(100, row.score))}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-4 font-mono text-[0.6rem] leading-relaxed text-signal-label">
        Detectors are never combined into a single weighted score.
      </p>
    </section>
  );
}