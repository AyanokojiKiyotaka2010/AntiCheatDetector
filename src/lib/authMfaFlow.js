import { getSupabaseClient } from "@/api/supabaseClient";

function throwOnError(error) {
  if (error) throw error;
}

async function findVerifiedTotpFactor() {
  const { data, error } = await getSupabaseClient().auth.mfa.listFactors();
  throwOnError(error);
  return data.totp.find((factor) => factor.status === "verified") ?? null;
}

export async function loginWithMfa(email, password) {
  const { data, error } = await getSupabaseClient().auth.signInWithPassword({ email, password });
  throwOnError(error);

  const { data: assurance, error: assuranceError } =
    await getSupabaseClient().auth.mfa.getAuthenticatorAssuranceLevel();
  throwOnError(assuranceError);
  if (assurance.nextLevel === "aal2" && assurance.currentLevel !== "aal2") {
    const factor = await findVerifiedTotpFactor();
    if (!factor) throw new Error("Your account requires multi-factor authentication, but no authenticator is enrolled.");
    const { data: challenge, error: challengeError } = await getSupabaseClient().auth.mfa.challenge({ factorId: factor.id });
    throwOnError(challengeError);
    return {
      mfa_required: true,
      next_step: "verify",
      mfa_methods: ["totp"],
      factorId: factor.id,
      challengeId: challenge.id,
    };
  }
  return { access_token: data.session?.access_token };
}

export async function currentMfaChallenge() {
  const { data: assurance, error: assuranceError } =
    await getSupabaseClient().auth.mfa.getAuthenticatorAssuranceLevel();
  throwOnError(assuranceError);
  if (assurance.nextLevel !== "aal2" || assurance.currentLevel === "aal2") return null;

  const factor = await findVerifiedTotpFactor();
  if (!factor) return null;
  const { data, error } = await getSupabaseClient().auth.mfa.challenge({ factorId: factor.id });
  throwOnError(error);
  return {
    next_step: "verify",
    mfa_methods: ["totp"],
    factorId: factor.id,
    challengeId: data.id,
  };
}

export function mfaSession(challenge = {}) {
  let setupFactorId;
  const auth = getSupabaseClient().auth;

  return {
    verify: async (code) => {
      const { data, error } = await auth.mfa.verify({
        factorId: challenge.factorId,
        challengeId: challenge.challengeId,
        code,
      });
      throwOnError(error);
      return { access_token: data.session?.access_token };
    },
    setupAuthenticator: async () => {
      const { data, error } = await auth.mfa.enroll({
        factorType: "totp",
        issuer: "Anti-Cheat Detection Tool",
      });
      throwOnError(error);
      setupFactorId = data.id;
      return {
        id: data.id,
        qr_code: data.totp.qr_code,
        secret_formatted: data.totp.secret,
      };
    },
    confirmAuthenticator: async (code, factorId = setupFactorId) => {
      if (!factorId) throw new Error("Start authenticator setup before verifying a code.");
      const { data, error } = await auth.mfa.challengeAndVerify({ factorId, code });
      throwOnError(error);
      return { access_token: data.session?.access_token };
    },
    status: async () => {
      const { data, error } = await auth.mfa.listFactors();
      throwOnError(error);
      return { factors: data.totp.filter((factor) => factor.status === "verified") };
    },
    removeMethod: async (factorId, code) => {
      const { data: challengeData, error: challengeError } = await auth.mfa.challenge({ factorId });
      throwOnError(challengeError);
      const { error: verifyError } = await auth.mfa.verify({
        factorId,
        challengeId: challengeData.id,
        code,
      });
      throwOnError(verifyError);
      const { error } = await auth.mfa.unenroll({ factorId });
      throwOnError(error);
    },
  };
}

export async function signInWithProvider(provider, returnTo) {
  const providers = { google: "google", microsoft: "azure", facebook: "facebook", apple: "apple" };
  const supabaseProvider = providers[provider];
  if (!supabaseProvider) throw new Error("Enterprise SSO is not available in the free migration.");

  const redirectTo = new URL(returnTo || "/", window.location.origin).href;
  const { error } = await getSupabaseClient().auth.signInWithOAuth({
    provider: supabaseProvider,
    options: { redirectTo },
  });
  throwOnError(error);
}

export function finishSignIn(returnTo) {
  window.location.href = returnTo || "/";
}
