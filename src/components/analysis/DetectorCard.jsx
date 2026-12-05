import StatusPill from "@/components/analysis/StatusPill";
import { cn } from "@/lib/utils";

export default function DetectorCard({ name, status, score = 0, evidence, caveat }) {
  const barTone =
    status === "elevated"
      ? "bg-signal-flag"
      : status === "normal"
        ? "bg-signal-clean"
        : "bg-signal-line";

  return (
    <div className={cn("border border-signal-line bg-signal-surface p-4", status === "elevated" && "panel-inset")}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[0.82rem] font-medium leading-snug text-signal-ink">{name}</h3>
        <StatusPill status={status} />
      </div>
      <div className="mt-3 h-1 w-full overflow-hidden bg-signal-elevated">
        <div className={cn("h-full transition-all", barTone)} style={{ width: `${Math.max(2, Math.min(100, score))}%` }} />
      </div>
      <p className="mt-3 font-mono text-[0.68rem] leading-relaxed text-signal-label">{evidence}</p>
      {caveat ? (
        <p className="mt-2 font-mono text-[0.62rem] leading-relaxed text-signal-label/70">{caveat}</p>
      ) : null}
    </div>
  );
}