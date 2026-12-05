import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "@/lib/supabase-config";

let client;

export function getSupabaseClient() {
  if (typeof window === "undefined") {
    throw new Error("Supabase client access is only available in the browser.");
  }
  if (client) return client;

  const { url, anonKey } = getSupabaseConfig();

  client = createClient(url, anonKey, {
    auth: {
      autoRefreshToken: true,
      detectSessionInUrl: true,
      persistSession: true,
    },
  });
  return client;
}
