import { getSupabaseClient } from "@/api/supabaseClient";

async function unwrap(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

async function currentUserId() {
  const { data, error } = await getSupabaseClient().auth.getSession();
  if (error) throw error;
  if (!data.session?.user.id) throw new Error("Sign in to manage your game library.");
  return data.session.user.id;
}

export async function purgeGamesWhere({ subject, dataset, gameDateBefore } = {}) {
  const client = getSupabaseClient();
  const userId = await currentUserId();
  let query = client.from("games").delete().eq("user_id", userId);

  if (subject !== undefined) query = query.eq("subject", subject);
  if (dataset !== undefined) query = query.eq("dataset", dataset);
  if (gameDateBefore !== undefined) query = query.lt("game_date", gameDateBefore);

  return unwrap(query);
}

export async function purgeGame(id) {
  const client = getSupabaseClient();
  return unwrap(client.from("games").delete().eq("id", id));
}

export async function normalizeLegacyGames(games) {
  const client = getSupabaseClient();
  let normalized = 0;

  for (const game of games) {
    const moves = game.analysis?.moves;
    if (!Array.isArray(moves) || moves.length === 0) continue;

    const summary = Object.fromEntries(
      Object.entries(game.analysis).filter(([key]) => key !== "moves"),
    );
    await unwrap(
      client.from("game_details").upsert(
        {
          game_id: game.id,
          subject: game.subject,
          game_date: game.game_date,
          dataset: game.dataset || "uploaded",
          engine_depth: game.engine_depth,
          moves,
        },
        { onConflict: "game_id" },
      ),
    );
    await unwrap(client.from("games").update({ analysis: summary }).eq("id", game.id));
    normalized += 1;
  }

  return normalized;
}
