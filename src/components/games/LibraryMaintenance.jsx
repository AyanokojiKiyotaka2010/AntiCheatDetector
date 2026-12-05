import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { normalizeLegacyGames, purgeGamesWhere } from "@/lib/games/library";

const AGES = [
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
  { value: 180, label: "6 months" },
  { value: 365, label: "12 months" },
];

function cutoffIso(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().slice(0, 10);
}

const rowClass = "flex flex-wrap items-center gap-2 px-3 py-2.5";
const labelClass =
  "min-w-[104px] flex-1 font-mono text-[0.6rem] uppercase tracking-[0.12em] text-signal-label";
const selectClass =
  "border border-signal-line bg-signal-base px-2 py-1.5 font-mono text-[0.65rem] text-signal-ink focus:border-signal-engine focus:outline-none";
const actionClass =
  "border border-signal-line px-2.5 py-1.5 font-mono text-[0.58rem] uppercase tracking-[0.12em] text-signal-label transition-colors hover:border-signal-flag hover:text-signal-flag disabled:opacity-40";

export default function LibraryMaintenance({ games, subjects }) {
  const queryClient = useQueryClient();
  const [account, setAccount] = useState("");
  const [days, setDays] = useState(90);
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const activeAccount = subjects.includes(account) ? account : subjects[0] || "";
  const cutoff = cutoffIso(days);
  const accountGames = games.filter((game) => game.subject === activeAccount).length;
  const agedGames = games.filter((game) => game.game_date && game.game_date < cutoff).length;
  const sampleGames = games.filter((game) => game.dataset === "sample").length;
  const legacyGames = games.filter(
    (game) => Array.isArray(game.analysis?.moves) && game.analysis.moves.length,
  );

  function stage(action) {
    setPending(action);
    setError("");
    setDone("");
  }

  async function normalize() {
    setBusy(true);
    setError("");
    setDone("");
    try {
      const count = await normalizeLegacyGames(legacyGames);
      setDone(`${count} older game${count === 1 ? "" : "s"} moved to the detail table.`);
      await queryClient.invalidateQueries({ queryKey: ["games"] });
    } catch (err) {
      setError(err?.message || "Could not move older move data.");
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    if (!pending) return;
    setBusy(true);
    setError("");
    try {
      await purgeGamesWhere(pending.filter);
      setDone(`${pending.label} removed.`);
      setPending(null);
      await queryClient.invalidateQueries({ queryKey: ["games"] });
    } catch (err) {
      setError(err?.message || "Delete failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="border border-signal-line bg-signal-surface">
      <div className="flex items-center justify-between border-b border-signal-line px-3 py-2">
        <p className="label-xs">Library maintenance</p>
        <p className="font-mono text-[0.58rem] uppercase tracking-[0.1em] text-signal-label">
          {games.length} games
        </p>
      </div>

      <div className="divide-y divide-signal-line/60">
        {subjects.length ? (
          <div className={rowClass}>
            <span className={labelClass}>Delete one account</span>
            <select
              value={activeAccount}
              onChange={(event) => setAccount(event.target.value)}
              className={selectClass}
            >
              {subjects.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() =>
                stage({
                  label: `${accountGames} game${accountGames === 1 ? "" : "s"} for ${activeAccount}`,
                  filter: { subject: activeAccount },
                })
              }
              disabled={busy}
              className={actionClass}
            >
              Delete
            </button>
          </div>
        ) : null}

        <div className={rowClass}>
          <span className={labelClass}>Delete older than</span>
          <select
            value={days}
            onChange={(event) => setDays(Number(event.target.value))}
            className={selectClass}
          >
            {AGES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() =>
              stage({
                label: `${agedGames} game${agedGames === 1 ? "" : "s"} older than ${days} days`,
                filter: { gameDateBefore: cutoff },
              })
            }
            disabled={busy}
            className={actionClass}
          >
            Delete
          </button>
        </div>

        <div className={rowClass}>
          <span className={labelClass}>Delete sample games</span>
          <button
            type="button"
            disabled={busy || sampleGames === 0}
            onClick={() =>
              stage({
                label: `${sampleGames} sample game${sampleGames === 1 ? "" : "s"}`,
                filter: { dataset: "sample" },
              })
            }
            className={actionClass}
          >
            Delete
          </button>
        </div>

        {legacyGames.length ? (
          <div className={rowClass}>
            <span className={labelClass}>Normalize older games</span>
            <span className="font-mono text-[0.58rem] text-signal-label">
              {legacyGames.length} still store move data inline
            </span>
            <button type="button" onClick={normalize} disabled={busy} className={actionClass}>
              Move
            </button>
          </div>
        ) : null}

        <div className={rowClass}>
          <span className={labelClass}>Clear entire library</span>
          <button
            type="button"
            disabled={busy || games.length === 0}
            onClick={() =>
              stage({
                label: `all ${games.length} game${games.length === 1 ? "" : "s"}`,
                filter: {},
              })
            }
            className={actionClass}
          >
            Delete
          </button>
        </div>
      </div>

      {pending ? (
        <div className="border-t border-signal-flag/40 bg-signal-flag/5 px-3 py-2.5">
          <p className="font-mono text-[0.62rem] leading-relaxed text-signal-flag">
            Delete {pending.label}? This cannot be undone.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={confirm}
              disabled={busy}
              className="border border-signal-flag bg-signal-flag px-3 py-1.5 font-mono text-[0.58rem] uppercase tracking-[0.12em] text-signal-base transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              {busy ? "Deleting…" : "Confirm delete"}
            </button>
            <button
              type="button"
              onClick={() => setPending(null)}
              disabled={busy}
              className={actionClass}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="border-t border-signal-flag/40 bg-signal-flag/10 px-3 py-2 font-mono text-[0.62rem] text-signal-flag">
          {error}
        </p>
      ) : null}
      {done ? (
        <p className="border-t border-signal-clean/40 bg-signal-clean/10 px-3 py-2 font-mono text-[0.62rem] text-signal-clean">
          {done}
        </p>
      ) : null}

      <p className="border-t border-signal-line px-3 py-2 font-mono text-[0.56rem] leading-relaxed text-signal-label">
        Counts reflect the games loaded in this view. Deletes apply to every matching game on your
        account, including its per-move detail.
      </p>
    </div>
  );
}
