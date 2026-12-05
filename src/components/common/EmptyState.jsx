export default function EmptyState({ title, text, action }) {
  return (
    <div className="border border-dashed border-signal-line bg-signal-surface px-6 py-12 text-center">
      <p className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-signal-ink">
        {title}
      </p>
      <p className="mx-auto mt-3 max-w-md text-[0.8rem] leading-relaxed text-signal-label">{text}</p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}