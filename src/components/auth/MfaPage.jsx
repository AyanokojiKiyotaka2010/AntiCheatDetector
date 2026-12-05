import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { MfaFlow } from "@/components/auth/MfaFlow";
import { MfaManage } from "@/components/auth/MfaManage";
import { MfaHeader, MfaNotice, MfaScreen } from "@/components/auth/MfaParts";
import { useAuth } from "@/lib/AuthContext";
import { currentMfaChallenge } from "@/lib/authMfaFlow";
import { safeReturnTo } from "@/lib/authReturnTo";

export function MfaPage() {
  const returnTo = safeReturnTo();
  const isChallenge = new URLSearchParams(window.location.search).get("challenge") === "1";
  const { user, isLoadingAuth } = useAuth();
  const [challenge, setChallenge] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [manage, setManage] = useState(false);

  useEffect(() => {
    if (isLoadingAuth) return;
    if (!user) {
      const mfaReturn = `/mfa?returnTo=${encodeURIComponent(returnTo)}`;
      window.location.replace(`/login?returnTo=${encodeURIComponent(mfaReturn)}`);
      return;
    }

    currentMfaChallenge()
      .then((result) => {
        if (result) setChallenge(result);
        else if (isChallenge) window.location.replace(returnTo);
        else setManage(true);
      })
      .catch(setError)
      .finally(() => setLoading(false));
  }, [isLoadingAuth, user, returnTo, isChallenge]);

  if (loading || isLoadingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <MfaScreen>
      {error ? (
        <>
          <MfaHeader title="Could not verify your account" />
          <MfaNotice error={error} />
        </>
      ) : challenge ? (
        <MfaFlow
          challenge={challenge}
          returnTo={returnTo}
          onComplete={() => {
            if (isChallenge) {
              window.location.href = returnTo;
            } else {
              setChallenge(null);
              setManage(true);
            }
          }}
        />
      ) : manage ? (
        <MfaManage returnTo={returnTo} />
      ) : null}
    </MfaScreen>
  );
}
