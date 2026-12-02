"use client";

import { useState, type FormEvent } from "react";
import { AlertTriangle, Check, Copy, Download, KeyRound, Loader2 } from "lucide-react";
import { createVaultSetupBundle } from "@/lib/vault/crypto";
import type { VaultConfigDTO } from "@/lib/types";

interface VaultSetupFormProps {
  onSetupComplete: (config: VaultConfigDTO, vaultKey: CryptoKey) => void;
}

export function VaultSetupForm({ onSetupComplete }: VaultSetupFormProps) {
  const [masterPassword, setMasterPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pendingBundle, setPendingBundle] = useState<{
    config: VaultConfigDTO;
    recoveryKey: string;
    vaultKey: CryptoKey;
  } | null>(null);
  const [savedConfirmed, setSavedConfirmed] = useState(false);
  const [copiedRecovery, setCopiedRecovery] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const strengthLabel =
    masterPassword.length >= 16
      ? "Strong"
      : masterPassword.length >= 12
        ? "Good"
        : "Too short (min 12 chars)";

  async function handleSetupSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (masterPassword.length < 12) {
      setError("Master Password must be at least 12 characters.");
      return;
    }
    if (masterPassword !== confirmPassword) {
      setError("Master Password confirmation does not match.");
      return;
    }

    setIsBusy(true);
    try {
      const bundle = await createVaultSetupBundle(masterPassword);

      const res = await fetch("/api/vault/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bundle.config),
      });

      const json = (await res.json()) as {
        config?: VaultConfigDTO;
        error?: string;
      };

      if (!res.ok || !json.config) {
        setError(json.error ?? "Failed to initialize vault.");
        setIsBusy(false);
        return;
      }

      setMasterPassword("");
      setConfirmPassword("");
      setPendingBundle({
        config: json.config,
        recoveryKey: bundle.recoveryKeyFormatted,
        vaultKey: bundle.vaultKey,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to generate vault keys."
      );
    } finally {
      setIsBusy(false);
    }
  }

  async function handleCopyRecovery() {
    if (!pendingBundle) return;
    await navigator.clipboard.writeText(pendingBundle.recoveryKey);
    setCopiedRecovery(true);
    window.setTimeout(() => setCopiedRecovery(false), 2000);
  }

  function handleDownloadRecovery() {
    if (!pendingBundle) return;
    const content = [
      "PORTFOLIO MANAGER — VAULT RECOVERY KEY",
      "Store this key offline in a safe place (e.g., printed or encrypted offline drive).",
      "This key is shown ONLY ONCE.",
      "",
      pendingBundle.recoveryKey,
      "",
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `vault-recovery-key-${new Date().toISOString().slice(0, 10)}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  if (pendingBundle) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-stone-200 bg-white p-8">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-700">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-amber-700">
              One-Time Recovery Key
            </p>
            <h2 className="text-xl font-semibold tracking-tight">
              Save Your Recovery Key Offline
            </h2>
          </div>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-stone-600">
          Save this Recovery Key somewhere safe offline. It is shown only once. If
          you lose both your Master Password and Recovery Key, your vault cannot be
          recovered.
        </p>

        <div className="mt-5 rounded-xl border border-stone-300 bg-[#FAFAF9] p-4">
          <code className="block break-all text-center font-mono text-sm font-semibold tracking-wider text-[#111110]">
            {pendingBundle.recoveryKey}
          </code>
        </div>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleCopyRecovery}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 font-mono text-xs text-stone-700 hover:border-[#111110]"
          >
            {copiedRecovery ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copiedRecovery ? "Copied" : "Copy Key"}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadRecovery}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 font-mono text-xs text-stone-700 hover:border-[#111110]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download .txt</span>
          </button>
        </div>

        <label className="mt-6 flex cursor-pointer items-start gap-2.5 rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-xs text-stone-700">
          <input
            type="checkbox"
            checked={savedConfirmed}
            onChange={(e) => setSavedConfirmed(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#111110]"
          />
          <span>
            I have stored this Recovery Key safely offline and understand it will not
            be shown again.
          </span>
        </label>

        <button
          type="button"
          disabled={!savedConfirmed}
          onClick={() =>
            onSetupComplete(pendingBundle.config, pendingBundle.vaultKey)
          }
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#111110] px-4 py-2.5 text-sm font-medium text-[#FAFAF9] transition-colors hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span>Continue to Unlocked Vault</span>
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-stone-200 bg-white p-8">
      <div className="flex items-center gap-3">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-700">
          <KeyRound className="h-5 w-5" />
        </span>
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-stone-500">
            Vault Setup
          </p>
          <h2 className="text-xl font-semibold tracking-tight">
            Initialize Personal Vault
          </h2>
        </div>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-stone-600">
        Choose a Master Password separate from your admin login. Everything is
        encrypted on your device before it is saved.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSetupSubmit} className="mt-6 space-y-4">
        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="setupMasterPassword"
              className="block font-mono text-xs text-stone-700"
            >
              Master Password
            </label>
            <span className="font-mono text-[11px] text-stone-500">
              {strengthLabel}
            </span>
          </div>
          <input
            id="setupMasterPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            value={masterPassword}
            onChange={(e) => setMasterPassword(e.target.value)}
            placeholder="Minimum 12 characters"
            className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2.5 text-sm outline-none focus:border-[#111110] focus:bg-white"
          />
        </div>

        <div>
          <label
            htmlFor="setupConfirmPassword"
            className="block font-mono text-xs text-stone-700"
          >
            Confirm Master Password
          </label>
          <input
            id="setupConfirmPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repeat Master Password"
            className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2.5 text-sm outline-none focus:border-[#111110] focus:bg-white"
          />
        </div>

        <button
          type="submit"
          disabled={isBusy}
          className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#111110] px-4 py-2.5 text-sm font-medium text-[#FAFAF9] transition-colors hover:bg-stone-800 disabled:opacity-60"
        >
          {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{isBusy ? "Setting Up Vault..." : "Create Encrypted Vault"}</span>
        </button>
      </form>
    </div>
  );
}
