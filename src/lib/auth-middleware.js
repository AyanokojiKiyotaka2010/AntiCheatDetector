import { createMiddleware } from "@tanstack/react-start";
import { getRequest, setResponseStatus } from "@tanstack/react-start/server";
import { getSupabaseClient } from "@/api/supabaseClient";
import { getSupabaseConfig } from "@/lib/supabase-config";

export const authMiddleware = createMiddleware({ type: "function" })
  .client(async ({ next }) => {
    const { data, error } = await getSupabaseClient().auth.getSession();
    if (error) throw error;
    const token = data.session?.access_token;
    return next({ headers: token ? { Authorization: `Bearer ${token}` } : {} });
  })
  .server(({ next }) => next());

export const requireUser = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const authorization = getRequest().headers.get("Authorization");
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) {
    setResponseStatus(401);
    throw Object.assign(new Error("Unauthorized"), { status: 401, code: "UNAUTHORIZED" });
  }

  const { url, anonKey } = getSupabaseConfig();
  const response = await fetch(new URL("/auth/v1/user", url), {
    headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
  });
  if (response.status === 401 || response.status === 403) {
    setResponseStatus(401);
    throw Object.assign(new Error("Unauthorized"), { status: 401, code: "UNAUTHORIZED" });
  }
  if (!response.ok) {
    throw new Error(`Supabase user verification failed with HTTP ${response.status}.`);
  }
  const user = await response.json();
  return next({ context: { user } });
});
