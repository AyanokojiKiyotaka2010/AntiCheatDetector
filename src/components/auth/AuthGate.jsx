import { Link, redirect } from "@tanstack/react-router";
import { AlertTriangle } from "lucide-react";
import { getSupabaseClient } from "@/api/supabaseClient";
import { authQuery } from "@/lib/AuthContext";

export async function requireSignedIn({ context, location }) {
  const { user } = await context.queryClient.ensureQueryData(authQuery);
  if (!user) {
    throw redirect({ to: "/login", search: { returnTo: location.href } });
  }

  const { data, error } = await getSupabaseClient().auth.mfa.getAuthenticatorAssuranceLevel();
  if (error) throw error;
  if (data.nextLevel === "aal2" && data.currentLevel !== "aal2") {
    throw redirect({ to: "/mfa", search: { returnTo: location.href, challenge: "1" } });
  }
  return { user };
}

export function AuthGateError({ error }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md rounded-xl border border-border bg-card p-8 text-center">
        <AlertTriangle className="mx-auto mb-4 h-8 w-8 text-destructive" aria-hidden="true" />
        <h1 className="text-xl font-semibold">Unable to open this page</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error?.message || "Please try again."}</p>
        <Link to="/login" className="mt-6 inline-block font-medium text-primary hover:underline">
          Sign in
        </Link>
      </div>
    </div>
  );
}
