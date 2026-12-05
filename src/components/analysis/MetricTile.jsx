import { cn } from "@/lib/utils";

export default function MetricTile({ label, value, note, accent = "ink", className }) {
  const valueTone =
    accent === "engine"
      ? "text-signal-engine"
      : accent === "clean"
        ? "text-signal-clean"
        : accent === "flag"
          ? "text-signal-flag"
          : "text-signal-ink";

  return (
    <div className={cn("border border-signal-line bg-signal-surface p-4", className)}>
      <p className="label-xs">{label}</p>
      <p className={cn("mt-2 font-mono text-2xl font-semibold leading-none tracking-tight", valueTone)}>
        {value}
      </p>
      {note ? (
        <p className="mt-2 font-mono text-[0.65rem] leading-relaxed text-signal-label">{note}</p>
      ) : null}
    </div>
  );
}