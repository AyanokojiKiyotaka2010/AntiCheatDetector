import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { CodeField, MfaHeader, MfaNotice } from "@/components/auth/MfaParts";
import { finishSignIn, mfaSession } from "@/lib/authMfaFlow";

export function MfaFlow({ challenge, returnTo, onComplete }) {
  const session = useMemo(() => mfaSession(challenge), [challenge]);
  const [code, setCode] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function verify(value = code) {
    if (busy || value.length !== 6) return;
    setBusy(true);
    setError(null);
    try {
      const result = await session.verify(value);
      if (onComplete) onComplete(result);
      else finishSignIn(returnTo);
    } catch (verificationError) {
      setError(verificationError);
      setCode("");
      setBusy(false);
    }
  }

  return (
    <div className="session-record-block space-y-4">
      <MfaHeader title="Verify your identity" description="Enter the code from your authenticator app." />
      <MfaNotice error={error} />
      <CodeField id="mfa-code" value={code} onChange={setCode} onComplete={verify} hasError={Boolean(error)} />
      <Button className="h-12 w-full font-medium" disabled={busy || code.length !== 6} onClick={() => verify()}>
        {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {busy ? "Verifying..." : "Verify"}
      </Button>
      <a href={`/login?returnTo=${encodeURIComponent(returnTo)}`} className="block text-center text-sm text-muted-foreground hover:underline">
        Back to sign in
      </a>
    </div>
  );
}
