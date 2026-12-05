import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Smartphone } from "lucide-react";
import { MfaMethodSetup } from "@/components/auth/MfaMethodSetup";
import { MfaHeader, MfaNotice } from "@/components/auth/MfaParts";
import { mfaSession } from "@/lib/authMfaFlow";

export function MfaManage({ returnTo }) {
  const session = useMemo(() => mfaSession(), []);
  const [factors, setFactors] = useState(null);
  const [setup, setSetup] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function loadFactors() {
    setError(null);
    try {
      const result = await session.status();
      setFactors(result.factors);
    } catch (loadError) {
      setError(loadError);
    }
  }

  useEffect(() => {
    loadFactors();
  }, [session]);

  async function removeFactor() {
    if (!removing || code.length !== 6 || busy) return;
    setBusy(true);
    setError(null);
    try {
      await session.removeMethod(removing.id, code);
      setRemoving(null);
      setCode("");
      await loadFactors();
    } catch (removeError) {
      setError(removeError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="session-record-block">
      <MfaHeader title="Two-factor authentication" description="Manage authenticator apps for your account." />
      <MfaNotice error={error} />
      {setup ? (
        <MfaMethodSetup
          session={session}
          onDone={() => {
            setSetup(false);
            loadFactors();
          }}
          onBack={() => setSetup(false)}
        />
      ) : (
        <div className="space-y-4">
          {factors === null ? (
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
          ) : factors.map((factor) => (
            <div key={factor.id} className="rounded-lg border border-border p-4">
              <div className="flex items-center gap-3">
                <Smartphone className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">Authenticator app</p>
                  <p className="text-sm text-muted-foreground">{factor.friendly_name || "Enabled"}</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => setRemoving(factor)}>Disable</Button>
              </div>
              {removing?.id === factor.id && (
                <div className="mt-4 space-y-3">
                  <p className="text-sm text-muted-foreground">Verify with your current authenticator code to disable it.</p>
                  <Input
                    value={code}
                    onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="6-digit code"
                    aria-label="Authenticator code"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <Button type="button" variant="outline" onClick={() => { setRemoving(null); setCode(""); }}>Cancel</Button>
                    <Button type="button" disabled={busy || code.length !== 6} onClick={removeFactor}>
                      {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Disable
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
          {factors?.length < 10 && (
            <Button className="h-11 w-full" variant="outline" onClick={() => setSetup(true)}>
              Add authenticator app
            </Button>
          )}
          <Button className="h-11 w-full" onClick={() => { window.location.href = returnTo; }}>
            Done
          </Button>
        </div>
      )}
    </div>
  );
}
