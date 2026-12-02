"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { Download, KeyRound, Loader2, Upload, X } from "lucide-react";
import {
  reencryptBackupEntries,
  rewrapVaultKeyWithNewMaster,
} from "@/lib/vault/crypto";
import { vaultBackupFileSchema } from "@/lib/validations/vault";
import type { VaultBackupFile, VaultConfigDTO } from "@/lib/types";

interface VaultSettingsModalProps {
  config: VaultConfigDTO;
  vaultKey: CryptoKey;
  onClose: () => void;
  onConfigUpdated: (nextConfig: VaultConfigDTO) => void;
  onRestoreComplete: () => Promise<void>;
}

export function VaultSettingsModal({
  config,
  vaultKey,
  onClose,
  onConfigUpdated,
  onRestoreComplete,
}: VaultSettingsModalProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordFeedback, setPasswordFeedback] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const [backupFileData, setBackupFileData] = useState<VaultBackupFile | null>(
    null
  );
  const [restoreMode, setRestoreMode] = useState<"merge" | "replace">("merge");
  const [backupUnlockType, setBackupUnlockType] = useState<
    "current" | "master" | "recovery"
  >("current");
  const [backupSecret, setBackupSecret] = useState("");
  const [backupFeedback, setBackupFeedback] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [isBackupBusy, setIsBackupBusy] = useState(false);

  async function handleChangeMasterPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError(null);
    setPasswordFeedback(null);

    if (newPassword.length < 12) {
      setPasswordError("New Master Password must be at least 12 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New Master Password confirmation does not match.");
      return;
    }

    setIsChangingPassword(true);
    try {
      const wrapped = await rewrapVaultKeyWithNewMaster(
        currentPassword,
        newPassword,
        config
      );

      const res = await fetch("/api/vault/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(wrapped),
      });

      const json = (await res.json()) as {
        config?: VaultConfigDTO;
        error?: string;
      };

      if (!res.ok || !json.config) {
        setPasswordError(json.error ?? "Failed to update Master Password.");
        setIsChangingPassword(false);
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      onConfigUpdated(json.config);
      setPasswordFeedback("Master Password updated.");
    } catch {
      setPasswordError("Current Master Password is incorrect.");
    } finally {
      setIsChangingPassword(false);
    }
  }

  async function handleExportBackup() {
    setBackupError(null);
    setBackupFeedback(null);
    setIsBackupBusy(true);

    try {
      const res = await fetch("/api/vault/backup", { method: "GET" });
      const json = (await res.json()) as VaultBackupFile & { error?: string };

      if (!res.ok || json.version !== 1) {
        setBackupError(json.error ?? "Failed to export encrypted backup.");
        setIsBackupBusy(false);
        return;
      }

      const blob = new Blob([JSON.stringify(json, null, 2)], {
        type: "application/json;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `vault-encrypted-backup-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setBackupFeedback(
        `Exported encrypted backup (${json.entries.length} entries).`
      );
    } catch (err) {
      setBackupError(
        err instanceof Error ? err.message : "Failed to export encrypted backup."
      );
    } finally {
      setIsBackupBusy(false);
    }
  }

  async function handleFileSelected(event: ChangeEvent<HTMLInputElement>) {
    setBackupError(null);
    setBackupFeedback(null);
    const file = event.target.files?.[0];
    if (!file) {
      setBackupFileData(null);
      return;
    }

    try {
      const text = await file.text();
      const parsedJson = JSON.parse(text) as unknown;
      const validated = vaultBackupFileSchema.safeParse(parsedJson);
      if (!validated.success) {
        setBackupError(
          validated.error.issues[0]?.message ?? "Invalid encrypted backup JSON."
        );
        setBackupFileData(null);
        return;
      }
      setBackupFileData(validated.data);
    } catch {
      setBackupError("Unable to read backup file as valid JSON.");
      setBackupFileData(null);
    }
  }

  async function handleRestoreSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!backupFileData) return;

    setBackupError(null);
    setBackupFeedback(null);
    setIsBackupBusy(true);

    try {
      const credential =
        backupUnlockType === "current"
          ? undefined
          : backupUnlockType === "master"
            ? { type: "master" as const, password: backupSecret }
            : { type: "recovery" as const, recoveryKey: backupSecret };

      const reencryptedEntries = await reencryptBackupEntries(
        backupFileData,
        vaultKey,
        credential
      );

      const res = await fetch("/api/vault/backup/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: restoreMode,
          entries: reencryptedEntries,
        }),
      });

      const json = (await res.json()) as {
        restoredCount?: number;
        error?: string;
      };

      if (!res.ok) {
        setBackupError(json.error ?? "Failed to restore encrypted backup.");
        setIsBackupBusy(false);
        return;
      }

      setBackupSecret("");
      setBackupFileData(null);
      await onRestoreComplete();
      setBackupFeedback(
        `Restored ${json.restoredCount ?? 0} encrypted entries (${restoreMode}).`
      );
    } catch {
      setBackupError(
        "Could not unlock this backup. If it came from an older vault, select its original Master Password or Recovery Key."
      );
    } finally {
      setIsBackupBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vaultSettingsTitle"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-stone-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-stone-200 pb-4">
          <h2 id="vaultSettingsTitle" className="text-base font-semibold">
            Vault Security & Encrypted Backup
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-[#111110]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Change Master Password */}
        <section className="mt-5 rounded-xl border border-stone-200 bg-[#FAFAF9] p-5">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-stone-700" />
            <h3 className="text-sm font-semibold">Change Master Password</h3>
          </div>
          <p className="mt-1 text-xs text-stone-600">
            Updates your Master Password while keeping all your saved entries intact.
          </p>

          {passwordError && (
            <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {passwordError}
            </div>
          )}
          {passwordFeedback && (
            <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              {passwordFeedback}
            </div>
          )}

          <form onSubmit={handleChangeMasterPassword} className="mt-4 space-y-3">
            <input
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current Master Password"
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-[#111110]"
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New Master Password (min 12)"
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-[#111110]"
              />
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm New Password"
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-[#111110]"
              />
            </div>
            <button
              type="submit"
              disabled={isChangingPassword}
              className="inline-flex items-center gap-2 rounded-xl bg-[#111110] px-4 py-2 text-xs font-medium text-[#FAFAF9] hover:bg-stone-800 disabled:opacity-60"
            >
              {isChangingPassword && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Update Master Password</span>
            </button>
          </form>
        </section>

        {/* Export / Import Encrypted Backup */}
        <section className="mt-5 rounded-xl border border-stone-200 bg-[#FAFAF9] p-5">
          <h3 className="text-sm font-semibold">
            Encrypted Backup
          </h3>
          <p className="mt-1 text-xs text-stone-600">
            Exported files stay fully encrypted and never contain readable passwords.
          </p>

          {backupError && (
            <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {backupError}
            </div>
          )}
          {backupFeedback && (
            <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              {backupFeedback}
            </div>
          )}

          <div className="mt-4">
            <button
              type="button"
              disabled={isBackupBusy}
              onClick={handleExportBackup}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2 font-mono text-xs text-stone-800 hover:border-[#111110] disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Encrypted JSON</span>
            </button>
          </div>

          <form
            onSubmit={handleRestoreSubmit}
            className="mt-5 space-y-3 border-t border-stone-200 pt-4"
          >
            <label className="block font-mono text-xs text-stone-700">
              Restore from Encrypted JSON Backup
            </label>
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleFileSelected}
              className="block w-full text-xs text-stone-600 file:mr-3 file:rounded-lg file:border file:border-stone-300 file:bg-white file:px-3 file:py-1.5 file:font-mono file:text-xs file:text-stone-700"
            />

            {backupFileData && (
              <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-3.5 text-xs">
                <p className="font-mono text-stone-700">
                  Loaded backup: {backupFileData.entries.length} entries (exported{" "}
                  {backupFileData.exported_at})
                </p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block font-mono text-[11px] text-stone-500">
                      Restore Mode
                    </label>
                    <select
                      value={restoreMode}
                      onChange={(e) =>
                        setRestoreMode(e.target.value as "merge" | "replace")
                      }
                      className="mt-1 w-full rounded-lg border border-stone-300 bg-[#FAFAF9] px-2.5 py-1.5 text-xs"
                    >
                      <option value="merge">Merge (keep existing entries)</option>
                      <option value="replace">
                        Replace (delete existing entries first)
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-mono text-[11px] text-stone-500">
                      Encrypted With
                    </label>
                    <select
                      value={backupUnlockType}
                      onChange={(e) =>
                        setBackupUnlockType(
                          e.target.value as "current" | "master" | "recovery"
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-stone-300 bg-[#FAFAF9] px-2.5 py-1.5 text-xs"
                    >
                      <option value="current">Current Vault</option>
                      <option value="master">Backup Master Password</option>
                      <option value="recovery">Backup Recovery Key</option>
                    </select>
                  </div>
                </div>

                {backupUnlockType !== "current" && (
                  <input
                    type={backupUnlockType === "master" ? "password" : "text"}
                    required
                    value={backupSecret}
                    onChange={(e) => setBackupSecret(e.target.value)}
                    placeholder={
                      backupUnlockType === "master"
                        ? "Enter Master Password used for that backup"
                        : "Enter Recovery Key used for that backup"
                    }
                    className="w-full rounded-lg border border-stone-300 bg-[#FAFAF9] px-3 py-2 font-mono text-xs"
                  />
                )}

                <button
                  type="submit"
                  disabled={isBackupBusy}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#111110] px-4 py-2 text-xs font-medium text-[#FAFAF9] hover:bg-stone-800 disabled:opacity-60"
                >
                  {isBackupBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>Verify & Restore Backup</span>
                </button>
              </div>
            )}
          </form>
        </section>
      </div>
    </div>
  );
}
