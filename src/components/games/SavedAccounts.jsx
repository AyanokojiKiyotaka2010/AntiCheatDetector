import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw, Trash2 } from "lucide-react";
import { deleteSyncTarget, listSyncTargets } from "@/lib/appData";

const SOURCE_LABEL = { chesscom: "chess.com", lichess: "lichess" };

function relativeTime(iso) {
  if (!iso) return "never synced";
  const diff = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diff)) return "never synced";
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "synced just now";
  if (minutes < 60) return `synced ${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `synced ${hours}h ago`;
  return `synced ${Math.round(hours / 24)}d ago`;
}

export default function SavedAccounts({ onSync, syncingId, busy }) {
  const queryClient = useQueryClient();

  const { data: targets = [] } = useQuery({
    queryKey: ["syncTargets"],
    queryFn: listSyncTargets,
  });

  async function remove(target) {
    await deleteSyncTarget(target.id);
    queryClient.invalidateQueries({ queryKey: ["syncTargets"] });
  }

  if (!targets.length) return null;

  return (
    <div className="border border-signal-line bg-signal-base/40">
      <div className="flex items-center justify-between border-b border-signal-line px-3 py-2">
        <p className="label-xs">Saved accounts</p>
        <p className="font-mono text-[0.55rem] uppercase tracking-[0.1em] text-signal-label">
          pull only new games
        </p>
      </div>
      <div>
        {targets.map((target) => (
          <div
            key={target.id}
            className="flex items-center gap-2 border-b border-signal-line/60 px-3 py-2 last:border-b-0"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate font-mono text-[0.66rem] text-signal-ink">{target.username}</p>
              <p className="mt-0.5 truncate font-mono text-[0.55rem] uppercase tracking-[0.08em] text-signal-label">
                {SOURCE_LABEL[target.source] || target.source} · {target.format} ·{" "}
                {relativeTime(target.last_synced_at)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSync(target)}
              disabled={busy}
              className="inline-flex items-center gap-1.5 border border-signal-line px-2 py-1 font-mono text-[0.56rem] uppercase tracking-[0.1em] text-signal-label transition-colors hover:border-signal-engine hover:text-signal-engine disabled:opacity-40"
            >
              <RefreshCw
                className={syncingId === target.id ? "h-3 w-3 animate-spin" : "h-3 w-3"}
              />
              Sync
            </button>
            <button
              type="button"
              onClick={() => remove(target)}
              disabled={busy}
              aria-label={`Stop tracking ${target.username}`}
              className="flex h-6 w-6 items-center justify-center border border-signal-line text-signal-label transition-colors hover:border-signal-flag hover:text-signal-flag disabled:opacity-40"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}