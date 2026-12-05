import { getSupabaseClient } from "@/api/supabaseClient";

async function unwrap(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

async function currentUserId() {
  const { data, error } = await getSupabaseClient().auth.getSession();
  if (error) throw error;
  if (!data.session?.user.id) throw new Error("Sign in to save app data.");
  return data.session.user.id;
}

export function listGames() {
  return unwrap(getSupabaseClient().from("games").select("*").order("created_at", { ascending: false }).limit(500));
}

export function getGame(id) {
  return unwrap(getSupabaseClient().from("games").select("*").eq("id", id).single());
}

export function createGame(record) {
  return unwrap(getSupabaseClient().from("games").insert(record).select().single());
}

export function listSyncTargets() {
  return unwrap(getSupabaseClient().from("sync_targets").select("*").order("created_at", { ascending: false }).limit(20));
}

export async function saveSyncTarget({ source, username, format }) {
  const userId = await currentUserId();
  return unwrap(
    getSupabaseClient()
      .from("sync_targets")
      .upsert({ user_id: userId, source, username, format }, { onConflict: "user_id,source,username" })
      .select()
      .single(),
  );
}

export function updateSyncTarget(id, updates) {
  return unwrap(getSupabaseClient().from("sync_targets").update(updates).eq("id", id).select().single());
}

export function deleteSyncTarget(id) {
  return unwrap(getSupabaseClient().from("sync_targets").delete().eq("id", id));
}

export function listHypotheses() {
  return unwrap(getSupabaseClient().from("hypotheses").select("*").order("code").limit(100));
}

export async function seedHypothesesIfEmpty(hypotheses) {
  const client = getSupabaseClient();
  const existing = await unwrap(client.from("hypotheses").select("id").limit(1));
  if (existing.length) return;
  const userId = await currentUserId();
  await unwrap(
    client
      .from("hypotheses")
      .upsert(hypotheses.map((hypothesis) => ({ ...hypothesis, user_id: userId })), {
        onConflict: "user_id,code",
        ignoreDuplicates: true,
      }),
  );
}

export function updateHypothesisStatus(id, status) {
  return unwrap(getSupabaseClient().from("hypotheses").update({ status }).eq("id", id).select().single());
}
