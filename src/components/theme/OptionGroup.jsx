import { cn } from "@/lib/utils";

const COLUMNS = {
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
};

export default function OptionGroup({ label, options, value, onChange, columns = 2, renderPreview }) {
  return (
    <div>
      <p className="label-xs">{label}</p>
      <div className={cn("mt-3 grid gap-2", COLUMNS[columns] || COLUMNS[2])}>
        {options.map((option) => {
          const selected = value === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onChange(option.id)}
              aria-pressed={selected}
              className={cn(
                "flex flex-col gap-2 rounded-[10px] border p-2 text-left transition-colors",
                selected
                  ? "border-signal-engine bg-signal-engine/10"
                  : "border-signal-line hover:border-signal-label"
              )}
            >
              {renderPreview ? renderPreview(option) : null}
              <span
                className={cn(
                  "font-mono text-[0.56rem] uppercase tracking-[0.1em]",
                  selected ? "text-signal-engine" : "text-signal-label"
                )}
              >
                {option.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}