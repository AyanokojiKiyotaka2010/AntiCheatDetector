export async function keepSupabaseAlive(env) {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    throw new Error("Set the SUPABASE_URL and SUPABASE_ANON_KEY Worker secrets before enabling the scheduled health check.");
  }

  const url = new URL("/rest/v1/rpc/healthcheck", env.SUPABASE_URL);
  const response = await fetch(url, {
    method: "POST",
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`,
      "Content-Type": "application/json",
    },
    body: "{}",
  });
  if (!response.ok) {
    throw new Error(`Supabase health check returned HTTP ${response.status}.`);
  }
  const result = await response.json();
  if (result !== true) throw new Error("Supabase health check returned an unexpected response.");
}
