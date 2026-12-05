import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { CodeField, CopyKeyButton, isTouchDevice, MfaNotice } from "@/components/auth/MfaParts";

export function MfaMethodSetup({ session, onDone, onBack }) {
  const [setup, setSetup] = useState(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    session
      .setupAuthenticator()
      .then(setSetup)
      .catch(setError);
  }, [session]);

  async function verify(value = code) {
    if (busy || value.length !== 6) return;
    setBusy(true);
    setError(null);
    try {
      await session.confirmAuthenticator(value, setup.id);
      onDone();
    } catch (verificationError) {
      setError(verificationError);
      setCode("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <h2 className="text-center text-lg font-semibold">Set up your authenticator app</h2>
      <MfaNotice error={error} />
      {!setup && !error && <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />}
      {setup && (
        <div className="space-y-3 text-center text-sm">
          {isTouchDevice() ? (
            <>
              <p className="text-muted-foreground">Add an account in your authenticator app, then enter the code it shows.</p>
              <code className="block break-all rounded-lg border border-border px-3 py-3 font-mono font-medium tracking-wider">
                {setup.secret_formatted}
              </code>
            </>
          ) : (
            <>
              <p className="font-medium">Scan this QR code with your authenticator app</p>
              <img src={setup.qr_code} alt="Authenticator app setup QR code" className="mx-auto h-36 w-36 rounded-lg border border-border bg-white p-1" />
              <code className="block break-all font-mono font-medium tracking-wider">{setup.secret_formatted}</code>
            </>
          )}
          <CopyKeyButton text={setup.secret_formatted} wide />
          <CodeField
            id="mfa-setup-code"
            value={code}
            onChange={setCode}
            onComplete={verify}
            hasError={Boolean(error)}
          />
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 pt-2">
        <Button type="button" variant="outline" disabled={busy} onClick={onBack}>Cancel</Button>
        <Button type="button" disabled={busy || !setup || code.length !== 6} onClick={() => verify()}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Verify
        </Button>
      </div>
    </div>
  );
}
