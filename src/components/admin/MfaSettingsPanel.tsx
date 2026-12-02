"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, KeyRound, Loader2, ShieldAlert, ShieldCheck, Trash2 } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import type { AdminMfaStatus } from "@/lib/auth";
import { AdminNav } from "@/components/admin/AdminNav";

interface MfaSettingsPanelProps {
  adminEmail: string;
  initialStatus: AdminMfaStatus;
}

interface EnrollmentData {
  factorId: string;
  qrCode: string;
  secret: string;
}

export function MfaSettingsPanel({
  adminEmail,
  initialStatus,
}: MfaSettingsPanelProps) {
  const router = useRouter();
  const [status, setStatus] = useState<AdminMfaStatus>(initialStatus);
  const [enrollment, setEnrollment] = useState<EnrollmentData | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [confirmUnenroll, setConfirmUnenroll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  async function refreshStatus() {
    const supabase = createBrowserSupabaseClient();
    const [aalResult, factorsResult] = await Promise.all([
      supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
      supabase.auth.mfa.listFactors(),
    ]);
    const verifiedTotp =
      factorsResult.data?.totp?.find((f) => f.status === "verified") ?? null;

    setStatus({
      currentLevel: aalResult.data?.currentLevel ?? null,
      nextLevel: aalResult.data?.nextLevel ?? null,
      hasVerifiedTotp: Boolean(verifiedTotp),
      factorId: verifiedTotp?.id ?? null,
    });
    router.refresh();
  }

  async function handleStartEnroll() {
    setError(null);
    setFeedback(null);
    setIsBusy(true);

    try {
      const supabase = createBrowserSupabaseClient();
      const factorsResult = await supabase.auth.mfa.listFactors();
      const unverified =
        factorsResult.data?.totp?.filter((f) => f.status !== "verified") ?? [];
      for (const stale of unverified) {
        await supabase.auth.mfa.unenroll({ factorId: stale.id });
      }

      const { data, error: enrollError } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Admin Authenticator",
      });

      if (enrollError || !data) {
        setError(
          enrollError?.message ??
            "Failed to start 2FA setup. Make sure 2FA is enabled in your authentication settings."
        );
        setIsBusy(false);
        return;
      }

      setEnrollment({
        factorId: data.id,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
      });
      setOtpCode("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to enroll 2FA.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const targetFactorId = enrollment?.factorId ?? status.factorId;
    if (!targetFactorId) return;

    setError(null);
    setFeedback(null);
    setIsBusy(true);

    try {
      const supabase = createBrowserSupabaseClient();
      const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({
        factorId: targetFactorId,
        code: otpCode.trim(),
      });

      if (verifyError) {
        setError(verifyError.message);
        setIsBusy(false);
        return;
      }

      setEnrollment(null);
      setOtpCode("");
      await refreshStatus();
      setFeedback("2FA verified. You can now access your Password Vault.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to verify OTP code.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleUnenroll() {
    if (!status.factorId) return;
    setError(null);
    setFeedback(null);
    setIsBusy(true);

    try {
      const supabase = createBrowserSupabaseClient();
      const { error: unenrollError } = await supabase.auth.mfa.unenroll({
        factorId: status.factorId,
      });

      if (unenrollError) {
        setError(unenrollError.message);
        setIsBusy(false);
        return;
      }

      setConfirmUnenroll(false);
      await refreshStatus();
      setFeedback("2FA disabled. Vault access is locked until you enable 2FA again.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove 2FA factor.");
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-[#111110]">
      <AdminNav adminEmail={adminEmail} active="security" />

      <main className="mx-auto max-w-3xl px-6 py-10">
        <div className="rounded-2xl border border-stone-200 bg-white p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-700">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-stone-500">
                  Account Security
                </p>
                <h2 className="text-xl font-semibold tracking-tight">
                  Two-Factor Authentication (2FA)
                </h2>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-medium ${
                status.currentLevel === "aal2"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-amber-50 text-amber-800 border border-amber-200"
              }`}
            >
              {status.currentLevel === "aal2" ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>2FA Active</span>
                </>
              ) : (
                <>
                  <ShieldAlert className="h-3.5 w-3.5" />
                  <span>
                    {status.hasVerifiedTotp ? "Verification Required" : "2FA Not Enrolled"}
                  </span>
                </>
              )}
            </span>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-stone-600">
            Two-factor authentication is required before you can access your
            Password Vault.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
            >
              {error}
            </div>
          )}

          {feedback && (
            <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
              {feedback}
            </div>
          )}

          {!status.hasVerifiedTotp && !enrollment && (
            <div className="mt-6 rounded-xl border border-stone-200 bg-[#FAFAF9] p-5">
              <h3 className="text-sm font-semibold">Enable Authenticator App</h3>
              <p className="mt-1 text-xs text-stone-600">
                Scan a QR code with 1Password, Google Authenticator, Aegis, or Ente Auth.
              </p>
              <button
                type="button"
                disabled={isBusy}
                onClick={handleStartEnroll}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#111110] px-4 py-2.5 text-sm font-medium text-[#FAFAF9] transition-colors hover:bg-stone-800 disabled:opacity-60"
              >
                {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Set Up 2FA</span>
              </button>
            </div>
          )}

          {enrollment && (
            <div className="mt-6 space-y-5 rounded-xl border border-stone-200 bg-[#FAFAF9] p-6">
              <div>
                <h3 className="text-sm font-semibold">1. Scan QR Code</h3>
                <p className="mt-1 text-xs text-stone-600">
                  Scan with your authenticator app, or enter the manual secret key below.
                </p>
                <div className="mt-4 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={enrollment.qrCode}
                    alt="2FA QR Code"
                    className="h-44 w-44 rounded-xl border border-stone-200 bg-white p-2"
                  />
                  <div className="space-y-2">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-stone-500">
                      Manual Secret Key
                    </p>
                    <code className="block break-all rounded-lg border border-stone-200 bg-white px-3 py-2 font-mono text-xs text-[#111110]">
                      {enrollment.secret}
                    </code>
                  </div>
                </div>
              </div>

              <form onSubmit={handleVerify} className="space-y-3 border-t border-stone-200 pt-4">
                <label
                  htmlFor="enrollOtp"
                  className="block font-mono text-xs text-stone-700"
                >
                  2. Enter 6-Digit Verification Code
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    id="enrollOtp"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="000000"
                    className="w-40 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-center font-mono text-base tracking-[0.3em] outline-none focus:border-[#111110]"
                  />
                  <button
                    type="submit"
                    disabled={isBusy || otpCode.length !== 6}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#111110] px-4 py-2.5 text-sm font-medium text-[#FAFAF9] transition-colors hover:bg-stone-800 disabled:opacity-60"
                  >
                    {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>Verify & Activate</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEnrollment(null)}
                    className="rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm text-stone-700 hover:border-stone-500"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {status.hasVerifiedTotp && status.currentLevel !== "aal2" && !enrollment && (
            <form
              onSubmit={handleVerify}
              className="mt-6 space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-5"
            >
              <h3 className="text-sm font-semibold text-amber-950">
                Verify Your Session
              </h3>
              <p className="text-xs text-amber-900">
                Enter the 6-digit code from your authenticator app to access your vault.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  className="w-40 rounded-xl border border-amber-300 bg-white px-3.5 py-2.5 text-center font-mono text-base tracking-[0.3em] outline-none focus:border-[#111110]"
                />
                <button
                  type="submit"
                  disabled={isBusy || otpCode.length !== 6}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#111110] px-4 py-2.5 text-sm font-medium text-[#FAFAF9] hover:bg-stone-800 disabled:opacity-60"
                >
                  {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Verify Code</span>
                </button>
              </div>
            </form>
          )}

          {status.hasVerifiedTotp && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-stone-200 pt-6">
              <Link
                href="/admin/vault"
                className="inline-flex items-center gap-2 rounded-xl bg-[#111110] px-4 py-2.5 text-sm font-medium text-[#FAFAF9] transition-colors hover:bg-stone-800"
              >
                <KeyRound className="h-4 w-4" />
                <span>Open Password Vault</span>
              </Link>

              {!confirmUnenroll ? (
                <button
                  type="button"
                  onClick={() => setConfirmUnenroll(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3.5 py-2 font-mono text-xs text-stone-600 transition-colors hover:border-red-300 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Disable 2FA</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-red-700">
                    Disable 2FA & block vault?
                  </span>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleUnenroll}
                    className="rounded-lg bg-red-600 px-3 py-1.5 font-mono text-xs text-white hover:bg-red-700 disabled:opacity-60"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmUnenroll(false)}
                    className="rounded-lg border border-stone-300 px-3 py-1.5 font-mono text-xs text-stone-700"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
