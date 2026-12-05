import {
  CartesianGrid,
  Line,
  LineChart,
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

export default function PlayerTrend({ games }) {
  const data = games.map((g, i) => ({
    index: i + 1,
    acpl:
      g.analysis?.acpl !== null && g.analysis?.acpl !== undefined
        ? Number(g.analysis.acpl.toFixed(1))
        : null,
  }));

  return (
    <div className="border border-signal-line bg-signal-surface">
      <div className="flex items-center justify-between border-b border-signal-line px-3 py-2">
        <p className="label-xs">acpl by game</p>
        <p className="font-mono text-[0.58rem] uppercase tracking-[0.1em] text-signal-label">
          chronological
        </p>
      </div>
      <div className="h-[200px] w-full px-2 py-3">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 4, right: 10, left: -18, bottom: 0 }}>
            <CartesianGrid stroke="#2A3648" vertical={false} />
            <XAxis dataKey="index" tick={{ fill: "#9CA3AF", fontSize: 10 }} stroke="#374151" />
            <YAxis tick={{ fill: "#9CA3AF", fontSize: 10 }} stroke="#374151" />
            <Tooltip
              contentStyle={tooltipStyle}
              labelFormatter={(v) => `game ${v}`}
              formatter={(value) => [`${value} cp`, "acpl"]}
            />
            <Line type="monotone" dataKey="acpl" stroke="#22D3EE" strokeWidth={1.5} dot={{ r: 2 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}