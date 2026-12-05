import { useState } from "react";
import { Check, Copy, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { safeReturnTo } from "@/lib/authReturnTo";

export function MfaScreen({ children }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-sm">{children}</div>
    </div>
  );
}

export function MfaHeader({ title, description }) {
  return (
    <div className="mb-6 flex flex-col items-center text-center">
      <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary">
        <ShieldCheck className="h-7 w-7 text-primary-foreground" aria-hidden="true" />
      </div>
      <h1 className="min-h-[2rem] text-2xl font-bold tracking-tight text-foreground">{title}</h1>
      {description && <p className="mt-2 text-muted-foreground">{description}</p>}
    </div>
  );
}

export function CodeField({ id, value, onChange, onComplete, hasError = false }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="block text-center font-normal text-muted-foreground">
        Enter the 6-digit code from your authenticator app
      </Label>
      <InputOTP
        id={id}
        maxLength={6}
        value={value}
        autoFocus
        autoComplete="one-time-code"
        containerClassName="justify-center"
        onChange={(next) => {
          onChange(next);
          if (next.length === 6) onComplete?.(next);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && onComplete) {
            event.preventDefault();
            onComplete(value);
          }
        }}
      >
        <InputOTPGroup>
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <InputOTPSlot key={index} index={index} className={hasError ? "border-destructive" : undefined} />
          ))}
        </InputOTPGroup>
      </InputOTP>
    </div>
  );
}

export function CopyKeyButton({ text, wide = false }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text.replace(/\s/g, ""));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <Button type="button" variant="outline" className={wide ? "h-11 w-full" : "h-9"} onClick={copy}>
      {copied ? <Check className="mr-2 h-4 w-4" aria-hidden="true" /> : <Copy className="mr-2 h-4 w-4" aria-hidden="true" />}
      {copied ? "Copied" : "Copy key"}
    </Button>
  );
}

export function MfaNotice({ error }) {
  if (!error) return null;
  const returnTo = safeReturnTo();
  return (
    <div role="alert" className="mb-4 rounded-lg bg-destructive/10 p-3 text-center text-sm text-destructive">
      {error.message || "Verification failed. Please try again."}
      {error.mustSignInAgain && (
        <a href={`/login?returnTo=${encodeURIComponent(returnTo)}`} className="ml-1 font-medium underline">
          Sign in again
        </a>
      )}
    </div>
  );
}

export function isTouchDevice() {
  return typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
}
