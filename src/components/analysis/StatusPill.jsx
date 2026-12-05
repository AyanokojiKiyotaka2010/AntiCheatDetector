import { cn } from "@/lib/utils";

const STYLES = {
  elevated: "border-signal-flag/50 bg-signal-flag/10 text-signal-flag",
  normal: "border-signal-clean/50 bg-signal-clean/10 text-signal-clean",
  inconclusive: "border-signal-line bg-signal-elevated text-signal-label",
};

const LABELS = {
  elevated: "Elevated",
  normal: "Normal",
  inconclusive: "Inconclusive",
};

export default function StatusPill({ status, className }) {
  const tone = STYLES[status] || STYLES.inconclusive;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 border px-2 py-1 font-mono text-[0.65rem] uppercase tracking-[0.12em]",
        tone,
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {LABELS[status] || status}
    </span>
  );
}