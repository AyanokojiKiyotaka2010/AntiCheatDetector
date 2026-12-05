export function getSupabaseConfig() {
  const { VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY } = import.meta.env;
  if (!VITE_SUPABASE_URL || !VITE_SUPABASE_ANON_KEY) {
    throw new Error("Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to connect Supabase.");
  }
  return { url: VITE_SUPABASE_URL, anonKey: VITE_SUPABASE_ANON_KEY };
}
