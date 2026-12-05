export default function OpponentGraph({ subject, opponents }) {
  const nodes = opponents.slice(0, 14);
  const size = 420;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 150;
  const maxGames = Math.max(1, ...nodes.map((o) => o.games));

  return (
    <div className="border border-signal-line bg-signal-surface">
      <div className="flex items-center justify-between border-b border-signal-line px-3 py-2">
        <p className="label-xs">Interaction graph</p>
        <p className="font-mono text-[0.58rem] uppercase tracking-[0.1em] text-signal-label">
          edge weight = encounters
        </p>
      </div>
      <div className="w-full p-2">
        <svg viewBox={`0 0 ${size} ${size}`} className="mx-auto h-auto w-full max-w-[420px]">
          <circle cx={cx} cy={cy} r={radius} fill="none" stroke="#2A3648" strokeDasharray="2 4" />
          {nodes.map((opponent, i) => {
            const angle = (i / Math.max(1, nodes.length)) * Math.PI * 2 - Math.PI / 2;
            const x = cx + Math.cos(angle) * radius;
            const y = cy + Math.sin(angle) * radius;
            const r = 4 + (opponent.games / maxGames) * 7;
            const flagged = opponent.flagged;
            return (
              <g key={opponent.name}>
                <line
                  x1={cx}
                  y1={cy}
                  x2={x}
                  y2={y}
                  stroke={flagged ? "#22D3EE" : "#374151"}
                  strokeOpacity={0.35 + 0.4 * (opponent.games / maxGames)}
                  strokeWidth={0.75 + (opponent.games / maxGames) * 1.75}
                />
                <circle
                  cx={x}
                  cy={y}
                  r={r}
                  fill={flagged ? "#22D3EE" : "#9CA3AF"}
                  fillOpacity={flagged ? 0.9 : 0.55}
                />
                <text
                  x={x + (Math.cos(angle) >= 0 ? r + 4 : -(r + 4))}
                  y={y + 3}
                  textAnchor={Math.cos(angle) >= 0 ? "start" : "end"}
                  fill="#9CA3AF"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="7"
                >
                  {opponent.name.length > 18 ? `${opponent.name.slice(0, 17)}…` : opponent.name}
                </text>
              </g>
            );
          })}
          <circle cx={cx} cy={cy} r={12} fill="#1F2937" stroke="#22D3EE" strokeWidth="1.5" />
          <text
            x={cx}
            y={cy + 26}
            textAnchor="middle"
            fill="#F3F4F6"
            fontFamily="JetBrains Mono, monospace"
            fontSize="9"
          >
            {subject.length > 20 ? `${subject.slice(0, 19)}…` : subject}
          </text>
        </svg>
      </div>
      <div className="flex items-center gap-4 border-t border-signal-line px-3 py-2 font-mono text-[0.58rem] uppercase tracking-[0.1em] text-signal-label">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-signal-engine" /> elevated acpl
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-signal-label/60" /> within range
        </span>
      </div>
    </div>
  );
}