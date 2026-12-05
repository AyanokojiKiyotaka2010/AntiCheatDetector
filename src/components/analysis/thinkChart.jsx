import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const tooltipStyle = {
  background: "#1F2937",
  border: "1px solid #374151",
  borderRadius: 0,
  fontFamily: "JetBrains Mono, monospace",
  fontSize: 11,
  color: "#F3F4F6",
};

export default function ThinkChart({ moves }) {
  const hasClocks = moves?.some((m) => typeof m.think === "number");
  const data = (moves || []).map((m, i) => ({
    ply: i + 1,
    think: typeof m.think === "number" ? Math.round(m.think) : null,
    cpl: m.cpl,
  }));

  return (
    <div className="border border-signal-line bg-signal-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-signal-line px-3 py-2">
        <p className="label-xs">Time and loss by ply</p>
        <div className="flex items-center gap-3 font-mono text-[0.58rem] uppercase tracking-[0.1em] text-signal-label">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 bg-signal-label" /> think
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 bg-signal-engine" /> cpl
          </span>
        </div>
      </div>
      <div className="h-[220px] w-full px-2 py-3">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid stroke="#2A3648" vertical={false} />
            <XAxis dataKey="ply" tick={{ fill: "#9CA3AF", fontSize: 10 }} stroke="#374151" />
            <YAxis yAxisId="left" tick={{ fill: "#9CA3AF", fontSize: 10 }} stroke="#374151" />
            <YAxis yAxisId="right" orientation="right" tick={{ fill: "#9CA3AF", fontSize: 10 }} stroke="#374151" />
            <Tooltip contentStyle={tooltipStyle} labelFormatter={(v) => `ply ${v}`} />
            {hasClocks ? (
              <Bar yAxisId="left" dataKey="think" fill="#9CA3AF" opacity={0.35} maxBarSize={10} />
            ) : null}
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="cpl"
              stroke="#22D3EE"
              strokeWidth={1.5}
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      {!hasClocks ? (
        <p className="border-t border-signal-line px-3 py-2 font-mono text-[0.6rem] text-signal-label">
          No clock annotations in this PGN, so thinking time cannot be shown.
        </p>
      ) : null}
    </div>
  );
}