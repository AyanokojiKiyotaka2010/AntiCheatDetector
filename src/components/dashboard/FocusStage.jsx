import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import StatusPill from "@/components/analysis/StatusPill";
import { fmtNum, fmtPct } from "@/lib/analysis/format";

const PHASES = ["opening", "middlegame", "endgame"];

export default function FocusStage({ profile, summary }) {
  const stats = [
    { label: "acpl", value: fmtNum(profile.acpl, 1) },
    { label: "accuracy", value: fmtNum(profile.accuracy, 1) },
    { label: "top-1", value: fmtPct(profile.top1, 1) },
    { label: "moves scored", value: String(profile.moves) },
  ];
  const maxAcpl = Math.max(1, ...PHASES.map((phase) => profile.phases[phase]?.acpl || 0));

  return (
    <section className="rounded-2xl bg-signal-surface p-6 lg:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="label-xs">Focus account</p>
          <h2 className="mt-2 font-display text-[1.85rem] font-semibold leading-none tracking-tight text-signal-ink">
            {profile.subject}
          </h2>
          <p className="mt-2 font-mono text-[0.62rem] text-signal-label">
            {profile.n} analysed games · {profile.moves} scored moves
          </p>
        </div>
        <StatusPill status={summary.tone} />
      </div>

      <p className="mt-5 font-display text-[1.05rem] font-semibold tracking-tight text-signal-engine">
        {summary.status}
      </p>
      <p className="mt-2 max-w-2xl text-[0.9rem] leading-relaxed text-signal-label">
        {summary.text}
      </p>

      <div className="mt-7 grid grid-cols-2 gap-6 md:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label}>
            <p className="label-xs">{stat.label}</p>
            <p className="mt-2 font-mono text-[1.55rem] font-semibold leading-none text-signal-ink">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-7 space-y-3 border-t border-signal-line pt-6">
        {PHASES.map((phase) => {
          const value = profile.phases[phase]?.acpl;
          const width = Math.min(100, ((value || 0) / maxAcpl) * 100);
          return (
            <div
              key={phase}
              className="grid grid-cols-[74px_minmax(0,1fr)_56px] items-center gap-3"
            >
              <p className="font-mono text-[0.58rem] uppercase tracking-[0.1em] text-signal-label">
                {phase}
              </p>
              <div className="h-[10px] w-full overflow-hidden rounded-full bg-signal-elevated">
                <div
                  className="h-full rounded-full bg-signal-engine transition-all duration-700"
                  style={{ width: `${Math.max(3, width)}%` }}
                />
              </div>
              <p className="text-right font-mono text-[0.7rem] text-signal-ink">
                {fmtNum(value, 1)}
              </p>
            </div>
          );
        })}
      </div>

      <Link
        to="/players/$playerName"
        params={{ playerName: profile.subject }}
        className="mt-7 inline-flex items-center gap-2 font-mono text-[0.64rem] uppercase tracking-[0.14em] text-signal-engine underline-offset-4 hover:underline"
      >
        Full report
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </section>
  );
}