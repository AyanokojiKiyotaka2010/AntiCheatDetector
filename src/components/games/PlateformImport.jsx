import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { saveSyncTarget } from "@/lib/appData";
import { importPlatformGames } from "@/lib/server-fns";

const SOURCES = [
  { id: "chesscom", label: "chess.com" },
  { id: "lichess", label: "Lichess" },
];

const FORMATS = [
  { value: "all", label: "All formats" },
  { value: "bullet", label: "Bullet" },
  { value: "blitz", label: "Blitz" },
  { value: "rapid", label: "Rapid" },
  { value: "classical", label: "Classical / Daily" },
];

const PERIODS = [
  { value: "latest", label: "Latest games" },
  { value: "month", label: "One month" },
  { value: "year", label: "One year" },
];

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

const inputClass =
  "w-full border border-signal-line bg-signal-base px-2.5 py-1.5 font-mono text-[0.7rem] text-signal-ink [color-scheme:dark] placeholder:text-signal-label/60 focus:border-signal-engine focus:outline-none";

export default function PlatformImport({ onLoaded, busy }) {
  const fetchGames = useServerFn(importPlatformGames);
  const queryClient = useQueryClient();
  const [source, setSource] = useState("chesscom");
  const [username, setUsername] = useState("");
  const [format, setFormat] = useState("all");
  const [period, setPeriod] = useState("latest");
  const [month, setMonth] = useState(currentMonth);
  const [year, setYear] = useState(() => String(new Date().getFullYear()));
  const [max, setMax] = useState(100);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  const years = [];
  for (let y = new Date().getFullYear(); y >= 2007; y--) years.push(String(y));

  async function rememberAccount(name) {
    await saveSyncTarget({ source, username: name, format });
    queryClient.invalidateQueries({ queryKey: ["syncTargets"] });
  }

  async function handleFetch() {
    const name = username.trim();
    if (!name) {
      setError(`Enter the account name on ${source === "chesscom" ? "chess.com" : "Lichess"}.`);
      return;
    }
    if (period === "month" && !/^\d{4}-\d{2}$/.test(month)) {
      setError("Pick the month you want to pull.");
      return;
    }
    setFetching(true);
    setError("");
    setNote("");
    try {
      const result = await fetchGames({
        data: {
          source,
          username: name,
          format,
          period,
          month: period === "month" ? month : undefined,
          year: period === "year" ? year : undefined,
          max: Math.max(1, Math.min(500, Number(max) || 100)),
        },
      });
      onLoaded(result);
      // The bookmark is a convenience for later syncs; never fail the import over it.
      rememberAccount(name).catch((saveError) => {
        console.error("Could not save the synced account:", saveError);
        setNote(`${result.count} games pulled, but the account could not be saved for later syncs.`);
      });
      setNote(`${result.count} games pulled. Check the PGN below, then analyse.`);
    } catch (err) {
      setError(err?.message || "Could not reach that platform.");
    } finally {
      setFetching(false);
    }
  }

  return (
    <div className="border border-signal-line bg-signal-base/40">
      <div className="flex items-center justify-between border-b border-signal-line px-3 py-2">
        <p className="label-xs">Pull from platform</p>
        <p className="font-mono text-[0.55rem] uppercase tracking-[0.1em] text-signal-label">
          free public API
        </p>
      </div>

      <div className="space-y-2.5 p-3">
        <div className="grid grid-cols-2 gap-1">
          {SOURCES.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setSource(option.id)}
              className={`border px-2 py-1.5 font-mono text-[0.6rem] uppercase tracking-[0.1em] transition-colors ${
                source === option.id
                  ? "border-signal-engine bg-signal-engine/10 text-signal-engine"
                  : "border-signal-line text-signal-label hover:text-signal-ink"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder={`Username on ${source === "chesscom" ? "chess.com" : "Lichess"}`}
          className={inputClass}
        />

        <div className="grid grid-cols-2 gap-1.5">
          <select value={format} onChange={(e) => setFormat(e.target.value)} className={inputClass}>
            {FORMATS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select value={period} onChange={(e) => setPeriod(e.target.value)} className={inputClass}>
            {PERIODS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {period === "month" ? (
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className={inputClass}
          />
        ) : null}

        {period === "year" ? (
          <select value={year} onChange={(e) => setYear(e.target.value)} className={inputClass}>
            {years.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        ) : null}

        <div className="flex items-center gap-2">
          <label className="label-xs shrink-0" htmlFor="import-max">
            Max games
          </label>
          <input
            id="import-max"
            type="number"
            min={1}
            max={500}
            value={max}
            onChange={(e) => setMax(e.target.value)}
            className="w-20 border border-signal-line bg-signal-base px-2 py-1.5 font-mono text-[0.7rem] text-signal-ink [color-scheme:dark] focus:border-signal-engine focus:outline-none"
          />
          <span className="font-mono text-[0.55rem] text-signal-label">up to 500</span>
        </div>

        <button
          type="button"
          onClick={handleFetch}
          disabled={fetching || busy}
          className="w-full border border-signal-engine/60 bg-signal-engine/10 px-3 py-2 font-mono text-[0.62rem] uppercase tracking-[0.12em] text-signal-engine transition-colors hover:bg-signal-engine/20 disabled:opacity-40"
        >
          {fetching ? "Fetching…" : "Fetch games"}
        </button>

        {note ? (
          <p className="border border-signal-clean/40 bg-signal-clean/10 px-2.5 py-1.5 font-mono text-[0.6rem] leading-relaxed text-signal-clean">
            {note}
          </p>
        ) : null}
        {error ? (
          <p className="border border-signal-flag/40 bg-signal-flag/10 px-2.5 py-1.5 font-mono text-[0.6rem] leading-relaxed text-signal-flag">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}