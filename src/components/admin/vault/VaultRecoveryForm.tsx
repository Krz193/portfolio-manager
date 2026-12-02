"use client";

import { useState, type FormEvent } from "react";
import { AlertTriangle, ArrowLeft, Check, Copy, Download, Loader2, ShieldAlert } from "lucide-react";
import { recoverVaultWithRecoveryKey } from "@/lib/vault/crypto";
import type { VaultConfigDTO } from "@/lib/types";

interface VaultRecoveryFormProps {
  config: VaultConfigDTO;
  onRecovered: (updatedConfig: VaultConfigDTO, vaultKey: CryptoKey) => Promise<void>;
  onCancel: () => void;
}

export function VaultRecoveryForm({
  config,
  onRecovered,
  onCancel,
}: VaultRecoveryFormProps) {
  const [recoveryKeyInput, setRecoveryKeyInput] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rotatedResult, setRotatedResult] = useState<{
    config: VaultConfigDTO;
    newRecoveryKey: string;
    vaultKey: CryptoKey;
  } | null>(null);
  const [savedConfirmed, setSavedConfirmed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  async function handleRecoverSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (newPassword.length < 12) {
      setError("New Master Password must be at least 12 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New Master Password confirmation does not match.");
      return;
    }

    setIsBusy(true);
    try {
      const recovered = await recoverVaultWithRecoveryKey(
        recoveryKeyInput,
        newPassword,
        config
      );

      const res = await fetch("/api/vault/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(recovered.configUpdate),
      });

      const json = (await res.json()) as {
        config?: VaultConfigDTO;
        error?: string;
      };

      if (!res.ok || !json.config) {
        setError(json.error ?? "Failed to update recovered vault keys.");
        setIsBusy(false);
        return;
      }

      setRecoveryKeyInput("");
      setNewPassword("");
      setConfirmPassword("");
      setRotatedResult({
        config: json.config,
        newRecoveryKey: recovered.newRecoveryKeyFormatted,
        vaultKey: recovered.vaultKey,
      });
    } catch {
      setError("Invalid Recovery Key. Please check and try again.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleCopy() {
    if (!rotatedResult) return;
    await navigator.clipboard.writeText(rotatedResult.newRecoveryKey);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  function handleDownload() {
    if (!rotatedResult) return;
    const content = [
      "PORTFOLIO MANAGER — ROTATED VAULT RECOVERY KEY",
      "Your previous recovery key is now invalidated.",
      "This new key is shown ONLY ONCE.",
      "",
      rotatedResult.newRecoveryKey,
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

  if (rotatedResult) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-stone-200 bg-white p-8">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-700">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-amber-700">
              Recovery Key Rotated
            </p>
            <h2 className="text-xl font-semibold tracking-tight">
              Save Your New Recovery Key
            </h2>
          </div>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-stone-600">
          Your Master Password has been reset and your previous Recovery Key has been
          invalidated. Store this new Recovery Key offline before continuing.
        </p>

        <div className="mt-5 rounded-xl border border-stone-300 bg-[#FAFAF9] p-4">
          <code className="block break-all text-center font-mono text-sm font-semibold tracking-wider text-[#111110]">
            {rotatedResult.newRecoveryKey}
          </code>
        </div>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 font-mono text-xs text-stone-700 hover:border-[#111110]"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copied ? "Copied" : "Copy Key"}</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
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
            I have saved the new Recovery Key offline and understand the old key no
            longer works.
          </span>
        </label>

        <button
          type="button"
          disabled={!savedConfirmed}
          onClick={() =>
            void onRecovered(rotatedResult.config, rotatedResult.vaultKey)
          }
          className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-[#111110] px-4 py-2.5 text-sm font-medium text-[#FAFAF9] hover:bg-stone-800 disabled:opacity-50"
        >
          Open Unlocked Vault
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-stone-200 bg-white p-8">
      <button
        type="button"
        onClick={onCancel}
        className="mb-4 inline-flex items-center gap-1.5 font-mono text-xs text-stone-500 hover:text-[#111110]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Unlock</span>
      </button>

      <div className="flex items-center gap-3">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-700">
          <ShieldAlert className="h-5 w-5" />
        </span>
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-stone-500">
            Vault Recovery
          </p>
          <h2 className="text-xl font-semibold tracking-tight">
            Reset Master Password
          </h2>
        </div>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-stone-600">
        Enter your Recovery Key to set a new Master Password and generate a new
        Recovery Key.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleRecoverSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="recoveryKey"
            className="block font-mono text-xs text-stone-700"
          >
            Recovery Key
          </label>
          <textarea
            id="recoveryKey"
            rows={2}
            required
            value={recoveryKeyInput}
            onChange={(e) => setRecoveryKeyInput(e.target.value)}
            placeholder="XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX"
            className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#111110] focus:bg-white"
          />
        </div>

        <div>
          <label
            htmlFor="recoverNewPassword"
            className="block font-mono text-xs text-stone-700"
          >
            New Master Password
          </label>
          <input
            id="recoverNewPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Minimum 12 characters"
            className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2.5 text-sm outline-none focus:border-[#111110] focus:bg-white"
          />
        </div>

        <div>
          <label
            htmlFor="recoverConfirmPassword"
            className="block font-mono text-xs text-stone-700"
          >
            Confirm New Master Password
          </label>
          <input
            id="recoverConfirmPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repeat new Master Password"
            className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2.5 text-sm outline-none focus:border-[#111110] focus:bg-white"
          />
        </div>

        <button
          type="submit"
          disabled={isBusy}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#111110] px-4 py-2.5 text-sm font-medium text-[#FAFAF9] hover:bg-stone-800 disabled:opacity-60"
        >
          {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{isBusy ? "Recovering Vault..." : "Recover Vault"}</span>
        </button>
      </form>
    </div>
  );
}
