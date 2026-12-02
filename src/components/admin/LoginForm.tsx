"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2, Lock, ShieldCheck } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

interface LoginFormProps {
  initialError?: string;
}

const ERROR_MESSAGES: Record<string, string> = {
  unauthorized:
    "Signed-in account does not match ADMIN_EMAIL. Access denied.",
  config:
    "Supabase or ADMIN_EMAIL environment variables are missing on the server.",
};

export function LoginForm({ initialError }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [error, setError] = useState<string | null>(
    initialError ? (ERROR_MESSAGES[initialError] ?? null) : null
  );
  const [isLoading, setIsLoading] = useState(false);

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const supabase = createBrowserSupabaseClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(signInError.message);
        setIsLoading(false);
        return;
      }

      const [aalResult, factorsResult] = await Promise.all([
        supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
        supabase.auth.mfa.listFactors(),
      ]);

      const verifiedTotp =
        factorsResult.data?.totp?.find((f) => f.status === "verified") ?? null;

      if (
        aalResult.data?.nextLevel === "aal2" &&
        aalResult.data?.currentLevel !== "aal2" &&
        verifiedTotp
      ) {
        setMfaFactorId(verifiedTotp.id);
        setPassword("");
        setIsLoading(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to sign in. Check configuration."
      );
      setIsLoading(false);
    }
  }

  async function handleMfaSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!mfaFactorId) return;
    setError(null);
    setIsLoading(true);

    try {
      const supabase = createBrowserSupabaseClient();
      const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({
        factorId: mfaFactorId,
        code: otpCode.trim(),
      });

      if (verifyError) {
        setError(verifyError.message);
        setIsLoading(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to verify 2FA code."
      );
      setIsLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-2 font-mono text-xs text-stone-500 transition-colors hover:text-[#111110]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Portfolio</span>
      </Link>

      <div className="rounded-2xl border border-stone-200 bg-white p-8">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-stone-50 text-stone-700">
            {mfaFactorId ? (
              <ShieldCheck className="h-4 w-4" />
            ) : (
              <Lock className="h-4 w-4" />
            )}
          </span>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-stone-500">
              {mfaFactorId ? "Two-Factor Authentication" : "Admin Access"}
            </p>
            <h1 className="text-lg font-semibold tracking-tight text-[#111110]">
              {mfaFactorId ? "Verify Authenticator Code" : "Sign in to Manager"}
            </h1>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs leading-relaxed text-red-700"
          >
            {error}
          </div>
        )}

        {mfaFactorId ? (
          <form onSubmit={handleMfaSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="otpCode"
                className="block font-mono text-xs text-stone-600"
              >
                6-Digit Verification Code
              </label>
              <input
                id="otpCode"
                name="otpCode"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                autoFocus
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                placeholder="000000"
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2.5 font-mono text-center text-lg tracking-[0.35em] text-[#111110] outline-none transition-colors focus:border-[#111110] focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading || otpCode.length !== 6}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#111110] px-4 py-2.5 text-sm font-medium text-[#FAFAF9] transition-colors hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isLoading ? "Verifying..." : "Verify & Continue"}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handlePasswordSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block font-mono text-xs text-stone-600"
              >
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2.5 text-sm text-[#111110] outline-none transition-colors focus:border-[#111110] focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block font-mono text-xs text-stone-600"
              >
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2.5 text-sm text-[#111110] outline-none transition-colors focus:border-[#111110] focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#111110] px-4 py-2.5 text-sm font-medium text-[#FAFAF9] transition-colors hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isLoading ? "Signing in..." : "Sign In"}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
