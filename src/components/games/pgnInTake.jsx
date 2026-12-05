import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { createGame, updateSyncTarget } from "@/lib/appData";
import { parsePgn } from "@/lib/chess/pgn";
import { accountNames, entriesForSubject } from "@/lib/chess/entries";
import { analyzeGame } from "@/lib/analysis/analyze";
import { samplePgns } from "@/lib/analysis/samples";
import { provenanceFor, sourceUrl } from "@/lib/chess/provenance";
import { importPlatformGames } from "@/lib/server-fns";
import PlatformImport from "@/components/games/PlateformImport";
import SavedAccounts from "@/components/games/SavedAccounts";

const DEPTHS = [
  { value: 1, label: "Quick · 1 ply" },
  { value: 2, label: "Standard · 2 ply" },
  { value: 3, label: "Thorough · 3 ply" },
];

const SECONDS_PER_GAME = { 1: 0.4, 2: 5, 3: 90 };

function estimateLabel(count, depth) {
  const seconds = count * (SECONDS_PER_GAME[depth] ?? 5);
  if (seconds < 90) return "under 2 minutes";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `about ${minutes} minutes`;
  return `about ${Math.round(minutes / 60)} hours`;
}

export default function PgnIntake({ existingPgns }) {
  const fetchGames = useServerFn(importPlatformGames);
  const [text, setText] = useState("");
  const [subject, setSubject] = useState("");
  const [depth, setDepth] = useState(2);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [imported, setImported] = useState(null);
  const [syncing, setSyncing] = useState(null);
  const queryClient = useQueryClient();

  async function storeGame(entry, dataset, sourceOverride) {
    const { headers, analysis, plyCount } = await analyzeGame({
      pgnText: entry.raw,
      subjectColor: entry.subjectColor,
      depth,
      onProgress: (ply, plies) => setProgress((prev) => (prev ? { ...prev, ply, plies } : prev)),
    });

    const { moves, ...summary } = analysis;
    const url = sourceUrl(headers);
    const provenance = provenanceFor(url);
    const timestamp = new Date().toISOString();
    const record = {
      title: `${headers.white} - ${headers.black}`,
      subject: entry.subjectName,
      subject_color: entry.subjectColor,
      white: headers.white,
      black: headers.black,
      result: headers.result,
      event: headers.event,
      game_date: headers.date,
      time_control: headers.timeControl,
      eco: headers.eco,
      ply_count: plyCount,
      has_clocks: (analysis.clocks?.coverage || 0) >= 0.5,
      dataset,
      source: sourceOverride || provenance.source,
      pgn: entry.raw,
      engine_depth: depth,
      analysis: summary,
      analysis_version: analysis.version ?? null,
      imported_at: timestamp,
      analyzed_at: timestamp,
    };
    if (typeof headers.whiteRating === "number") record.white_rating = headers.whiteRating;
    if (typeof headers.blackRating === "number") record.black_rating = headers.blackRating;
    if (url) record.source_url = url;
    if (provenance.external_id) record.external_id = provenance.external_id;

    return createGame(record, moves || []);
  }

  async function runBatch(entries, dataset, { source, skipped = 0 } = {}) {
    setBusy(true);
    setError("");
    setDone("");
    try {
      for (let i = 0; i < entries.length; i++) {
        setProgress({ index: i + 1, total: entries.length, ply: 0, plies: 0, label: entries[i].title });
        await storeGame(entries[i], dataset, source);
      }
      setDone(
        `Analysed ${entries.length} game${entries.length === 1 ? "" : "s"}.${
          skipped ? ` ${skipped} already in the library were skipped.` : ""
        }`
      );
      setText("");
      setImported(null);
      await queryClient.invalidateQueries({ queryKey: ["games"] });
      return true;
    } catch (err) {
      setError(err?.message || "Analysis failed. Check that the PGN contains legal moves.");
      return false;
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  async function handleAnalyse() {
    const name = subject.trim();
    if (!text.trim()) {
      setError("Paste a PGN first.");
      return;
    }
    if (!name) {
      setError("Name the account you want to study, exactly as it appears in the PGN.");
      return;
    }

    let parsed;
    try {
      parsed = parsePgn(text);
    } catch (err) {
      setError(err.message);
      return;
    }
    if (!parsed.length) {
      setError("No legal games found in that PGN.");
      return;
    }

    const { entries, skipped } = entriesForSubject(parsed, name, existingPgns);

    if (!entries.length) {
      setError(
        skipped
          ? `Those ${skipped} games are already in the library.`
          : `No games for "${name}". Accounts in this PGN: ${accountNames(parsed)}`
      );
      return;
    }

    await runBatch(entries, "uploaded", { skipped });
  }

  async function handleSync(target) {
    setSyncing(target.id);
    setError("");
    setDone("");
    try {
      const since = target.last_synced_at
        ? new Date(target.last_synced_at).getTime() - 60 * 60 * 1000
        : undefined;
      const result = await fetchGames({
        data: {
          source: target.source,
          username: target.username,
          format: target.format,
          period: "latest",
          since,
          max: 500,
        },
      });
      const { entries } = entriesForSubject(parsePgn(result.pgnText), target.username, existingPgns);

      if (entries.length) {
        const stored = await runBatch(entries, "uploaded", { source: target.source });
        if (!stored) return;
      } else {
        setDone(`No new games for ${target.username}.`);
      }

      await updateSyncTarget(target.id, {
        last_synced_at: new Date().toISOString(),
        last_count: entries.length,
      });
      queryClient.invalidateQueries({ queryKey: ["syncTargets"] });
    } catch (err) {
      setError(err?.message || "Sync failed.");
    } finally {
      setSyncing(null);
    }
  }

  async function handleSample() {
    const entries = samplePgns().map((sample) => ({
      raw: sample.pgn,
      subjectName: sample.white,
      subjectColor: "white",
      title: `${sample.white} - ${sample.black}`,
    }));
    await runBatch(entries, "sample", { source: "sample" });
  }

  function handleImported(result) {
    setText(result.pgnText);
    setSubject(result.username);
    setImported(result);
    setError("");
    setDone("");
  }

  function handleFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setText(String(reader.result || ""));
    reader.readAsText(file);
  }

  return (
    <div className="border border-signal-line bg-signal-surface">
      <div className="flex items-center justify-between border-b border-signal-line px-4 py-2.5">
        <p className="label-xs">PGN intake</p>
        <p className="font-mono text-[0.58rem] uppercase tracking-[0.1em] text-signal-label">
          post-game only
        </p>
      </div>

      <div className="space-y-3 p-4">
        <PlatformImport onLoaded={handleImported} busy={busy} />

        <SavedAccounts onSync={handleSync} syncingId={syncing} busy={busy || Boolean(syncing)} />

        <div className="h-px w-full bg-signal-line" />

        <div>
          <label className="label-xs" htmlFor="pgn-subject">
            Account under study
          </label>
          <input
            id="pgn-subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Exactly as it appears in the PGN"
            className="mt-2 w-full border border-signal-line bg-signal-base px-3 py-2 font-mono text-[0.75rem] text-signal-ink placeholder:text-signal-label/60 focus:border-signal-engine focus:outline-none"
          />
        </div>

        <div>
          <label className="label-xs" htmlFor="pgn-text">
            PGN
          </label>
          <textarea
            id="pgn-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={7}
            placeholder={'[Event "Club Championship"]\n[White "Player A"]\n[Black "Player B"]\n\n1. e4 e5 2. Nf3 Nc6 ...'}
            className="mt-2 w-full resize-y border border-signal-line bg-signal-base px-3 py-2 font-mono text-[0.7rem] leading-relaxed text-signal-ink placeholder:text-signal-label/50 focus:border-signal-engine focus:outline-none"
          />
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <label className="cursor-pointer border border-signal-line px-2.5 py-1.5 font-mono text-[0.6rem] uppercase tracking-[0.12em] text-signal-label transition-colors hover:border-signal-engine hover:text-signal-engine">
              Load .pgn file
              <input type="file" accept=".pgn,.txt" onChange={handleFile} className="hidden" />
            </label>
            <span className="font-mono text-[0.6rem] text-signal-label">
              Multi-game archives supported
            </span>
          </div>
          {imported ? (
            <p className="mt-2 border border-signal-engine/30 bg-signal-engine/5 px-2.5 py-1.5 font-mono text-[0.6rem] leading-relaxed text-signal-engine">
              {imported.count} games · {imported.label}
              {imported.capped ? " · capped" : ""}
            </p>
          ) : null}
        </div>

        <div>
          <label className="label-xs" htmlFor="pgn-depth">
            Search depth
          </label>
          <select
            id="pgn-depth"
            value={depth}
            onChange={(e) => setDepth(Number(e.target.value))}
            className="mt-2 w-full border border-signal-line bg-signal-base px-3 py-2 font-mono text-[0.7rem] text-signal-ink focus:border-signal-engine focus:outline-none"
          >
            {DEPTHS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <p className="mt-1.5 font-mono text-[0.58rem] leading-relaxed text-signal-label">
            Deeper search is slower. Every metric is recomputed in your browser.
            {imported && imported.count > 10 ? (
              <span className="mt-1 block text-signal-ink">
                {imported.count} games at this depth: {estimateLabel(imported.count, depth)}.
              </span>
            ) : null}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleAnalyse}
            disabled={busy}
            className="border border-signal-engine bg-signal-engine px-4 py-2.5 font-mono text-[0.65rem] uppercase tracking-[0.14em] text-signal-base transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            {busy ? "Analysing…" : "Analyse PGN"}
          </button>
          <button
            type="button"
            onClick={handleSample}
            disabled={busy}
            className="border border-signal-line px-4 py-2.5 font-mono text-[0.65rem] uppercase tracking-[0.14em] text-signal-label transition-colors hover:border-signal-engine hover:text-signal-engine disabled:opacity-40"
          >
            Load sample games
          </button>
        </div>

        {busy && progress ? (
          <div>
            <div className="flex items-center justify-between font-mono text-[0.6rem] text-signal-label">
              <span className="truncate pr-3">{progress.label}</span>
              <span>
                game {progress.index}/{progress.total}
              </span>
            </div>
            <div className="mt-2 h-1 w-full bg-signal-elevated">
              <div
                className="h-full bg-signal-engine transition-all"
                style={{
                  width: `${
                    progress.plies
                      ? Math.round(
                          ((progress.index - 1 + progress.ply / progress.plies) / progress.total) * 100
                        )
                      : Math.round(((progress.index - 1) / progress.total) * 100)
                  }%`,
                }}
              />
            </div>
          </div>
        ) : null}

        {error ? (
          <p className="border border-signal-flag/40 bg-signal-flag/10 px-3 py-2 font-mono text-[0.65rem] leading-relaxed text-signal-flag">
            {error}
          </p>
        ) : null}
        {done ? (
          <p className="border border-signal-clean/40 bg-signal-clean/10 px-3 py-2 font-mono text-[0.65rem] text-signal-clean">
            {done}
          </p>
        ) : null}
      </div>
    </div>
  );
}