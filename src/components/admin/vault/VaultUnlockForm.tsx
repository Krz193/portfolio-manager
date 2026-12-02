"use client";

import { useState, type FormEvent } from "react";
import { Loader2, Lock } from "lucide-react";
import { unlockVaultKey } from "@/lib/vault/crypto";
import type { VaultConfigDTO } from "@/lib/types";

interface VaultUnlockFormProps {
  config: VaultConfigDTO;
  lockNotice?: string | null;
  onUnlocked: (vaultKey: CryptoKey) => Promise<void>;
  onSwitchToRecovery: () => void;
}

export function VaultUnlockForm({
  config,
  lockNotice,
  onUnlocked,
  onSwitchToRecovery,
}: VaultUnlockFormProps) {
  const [masterPassword, setMasterPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsBusy(true);

    try {
      const vaultKey = await unlockVaultKey(masterPassword, config);
      setMasterPassword("");
      await onUnlocked(vaultKey);
    } catch {
      setError("Incorrect Master Password.");
      setIsBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-stone-200 bg-white p-8">
      <div className="flex items-center gap-3">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-700">
          <Lock className="h-5 w-5" />
        </span>
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-stone-500">
            Vault Locked
          </p>
          <h2 className="text-xl font-semibold tracking-tight">
            Unlock Password Vault
          </h2>
        </div>
      </div>

      {lockNotice && (
        <div className="mt-5 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-xs text-stone-700">
          {lockNotice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="unlockMasterPassword"
            className="block font-mono text-xs text-stone-700"
          >
            Master Password
          </label>
          <input
            id="unlockMasterPassword"
            type="password"
            autoComplete="off"
            required
            autoFocus
            value={masterPassword}
            onChange={(e) => setMasterPassword(e.target.value)}
            placeholder="Enter vault Master Password"
            className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2.5 text-sm outline-none focus:border-[#111110] focus:bg-white"
          />
        </div>

        <button
          type="submit"
          disabled={isBusy || !masterPassword}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#111110] px-4 py-2.5 text-sm font-medium text-[#FAFAF9] transition-colors hover:bg-stone-800 disabled:opacity-60"
        >
          {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{isBusy ? "Unlocking..." : "Unlock Vault"}</span>
        </button>
      </form>

      <div className="mt-5 border-t border-stone-200 pt-4 text-center">
        <button
          type="button"
          onClick={onSwitchToRecovery}
          className="font-mono text-xs text-stone-500 underline-offset-4 hover:text-[#111110] hover:underline"
        >
          Forgot Master Password? Use Recovery Key
        </button>
      </div>
    </div>
  );
}
