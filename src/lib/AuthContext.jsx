import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useMemo } from "react";
import { useEffect } from "react";
import { getSupabaseClient } from "@/api/supabaseClient";
import { currentPath } from "@/lib/authReturnTo";

export const authQuery = queryOptions({
  queryKey: ["auth", "me"],
  enabled: typeof window !== "undefined",
  queryFn: async () => {
    if (typeof window === "undefined") return { user: null, error: null };
    const client = getSupabaseClient();
    const { data: sessionData, error: sessionError } = await client.auth.getSession();
    if (sessionError) throw sessionError;
    if (!sessionData.session) return { user: null, error: null };

    const { data, error } = await client.auth.getUser();
    if (error && (error.status === 401 || error.status === 403)) return { user: null, error: null };
    if (error) throw error;
    return { user: data.user, error: null };
  },
  staleTime: Infinity,
  retry: false,
});

const AuthContext = createContext(null);

/**
 * Client-side session state. The server renders every page anonymously and the
 * query only runs in the browser after hydration, so the first client render
 * matches the server markup. Gate user-specific UI on `isLoadingAuth`.
 */
export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const { data, error, isPending } = useQuery(authQuery);

  useEffect(() => {
    const client = getSupabaseClient();
    const { data: authListener } = client.auth.onAuthStateChange((_event, session) => {
      queryClient.setQueryData(authQuery.queryKey, { user: session?.user ?? null, error: null });
    });
    return () => authListener.subscription.unsubscribe();
  }, [queryClient]);

  const value = useMemo(
    () => ({
      user: data?.user ?? null,
      isAuthenticated: !!data?.user,
      isLoadingAuth: isPending,
      authError: data?.error ?? (error ? { type: "unknown", message: error.message ?? "Failed to load session" } : null),
      refresh: () => queryClient.fetchQuery({ ...authQuery, staleTime: 0 }),
      logout: async () => {
        const { error: logoutError } = await getSupabaseClient().auth.signOut();
        if (logoutError) throw logoutError;
        queryClient.setQueryData(authQuery.queryKey, { user: null, error: null });
      },
      navigateToLogin: () => {
        window.location.href = `/login?returnTo=${encodeURIComponent(currentPath())}`;
      },
    }),
    [data, error, isPending, queryClient],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
