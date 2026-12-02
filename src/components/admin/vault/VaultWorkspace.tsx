"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import type { AdminMfaStatus } from "@/lib/auth";
import { decryptEntry } from "@/lib/vault/crypto";
import type {
  VaultConfigDTO,
  VaultDecryptedEntry,
  VaultEntryDTO,
} from "@/lib/types";
import { AdminNav } from "@/components/admin/AdminNav";
import { useVaultAutoLock } from "@/components/admin/vault/useVaultAutoLock";
import { VaultSetupForm } from "@/components/admin/vault/VaultSetupForm";
import { VaultUnlockForm } from "@/components/admin/vault/VaultUnlockForm";
import { VaultRecoveryForm } from "@/components/admin/vault/VaultRecoveryForm";
import { VaultEntryModal } from "@/components/admin/vault/VaultEntryModal";
import { VaultSettingsModal } from "@/components/admin/vault/VaultSettingsModal";

interface VaultWorkspaceProps {
  adminEmail: string;
  initialMfaStatus: AdminMfaStatus;
}

type VaultViewMode =
  | "mfa_enroll"
  | "mfa_verify"
  | "loading"
  | "setup"
  | "locked"
  | "recover"
  | "unlocked";

export function VaultWorkspace({
  adminEmail,
  initialMfaStatus,
}: VaultWorkspaceProps) {
  const vaultKeyRef = useRef<CryptoKey | null>(null);

  const [mfaStatus, setMfaStatus] = useState<AdminMfaStatus>(initialMfaStatus);
  const [otpCode, setOtpCode] = useState("");
  const [mfaError, setMfaError] = useState<string | null>(null);
  const [isMfaBusy, setIsMfaBusy] = useState(false);

  const [config, setConfig] = useState<VaultConfigDTO | null>(null);
  const [entries, setEntries] = useState<VaultDecryptedEntry[]>([]);
  const [viewMode, setViewMode] = useState<VaultViewMode>(() => {
    if (!initialMfaStatus.hasVerifiedTotp) return "mfa_enroll";
    if (initialMfaStatus.currentLevel !== "aal2") return "mfa_verify";
    return "loading";
  });

  const [lockNotice, setLockNotice] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [isEntryModalOpen, setIsEntryModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<VaultDecryptedEntry | null>(
    null
  );
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleLock = useCallback((reason: string) => {
    vaultKeyRef.current = null;
    setEntries([]);
    setRevealedIds({});
    setIsEntryModalOpen(false);
    setEditingEntry(null);
    setIsSettingsOpen(false);
    setSearchQuery("");
    setLockNotice(reason);
    setViewMode((prev) => (prev === "unlocked" || prev === "recover" ? "locked" : prev));
  }, []);

  const { clipboardRemainingSec, copyWithAutoClear, clearClipboardNow } =
    useVaultAutoLock({
      isUnlocked: viewMode === "unlocked",
      onLock: handleLock,
    });

  const loadConfig = useCallback(async () => {
    setViewMode("loading");
    setLoadError(null);
    try {
      const res = await fetch("/api/vault/config", { method: "GET" });
      const json = (await res.json()) as {
        configured?: boolean;
        config?: VaultConfigDTO | null;
        code?: string;
        error?: string;
      };

      if (res.status === 403 && json.code === "MFA_ENROLL_REQUIRED") {
        setViewMode("mfa_enroll");
        return;
      }
      if (res.status === 403 && json.code === "MFA_VERIFY_REQUIRED") {
        setViewMode("mfa_verify");
        return;
      }
      if (!res.ok) {
        setLoadError(json.error ?? "Failed to load vault status.");
        setViewMode("locked");
        return;
      }

      if (!json.configured || !json.config) {
        setConfig(null);
        setViewMode("setup");
        return;
      }

      setConfig(json.config);
      setViewMode("locked");
    } catch {
      setLoadError("Network error while loading vault status.");
    }
  }, []);

  useEffect(() => {
    if (mfaStatus.hasVerifiedTotp && mfaStatus.currentLevel === "aal2") {
      void loadConfig();
    }
  }, [mfaStatus.hasVerifiedTotp, mfaStatus.currentLevel, loadConfig]);

  const fetchAndDecryptEntries = useCallback(async (key: CryptoKey) => {
    const collected: VaultEntryDTO[] = [];
    let offset = 0;
    const limit = 200;

    while (true) {
      const res = await fetch(
        `/api/vault/entries?limit=${limit}&offset=${offset}`,
        { method: "GET" }
      );
      const json = (await res.json()) as {
        entries?: VaultEntryDTO[];
        total?: number;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(json.error ?? "Failed to fetch encrypted entries.");
      }

      const batch = json.entries ?? [];
      collected.push(...batch);
      if (batch.length < limit || collected.length >= (json.total ?? 0)) {
        break;
      }
      offset += limit;
    }

    const decrypted: VaultDecryptedEntry[] = [];
    for (const item of collected) {
      try {
        const payload = await decryptEntry(key, item.ciphertext, item.iv);
        decrypted.push({
          id: item.id,
          payload,
          created_at: item.created_at,
          updated_at: item.updated_at,
        });
      } catch {
        decrypted.push({
          id: item.id,
          payload: {
            title: "[Decryption Failed]",
            url: "",
            username: "",
            password: "",
            notes: "This entry could not be unlocked with your current vault key.",
            category: "Corrupted",
          },
          created_at: item.created_at,
          updated_at: item.updated_at,
        });
      }
    }
    setEntries(decrypted);
  }, []);

  async function handleMfaVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!mfaStatus.factorId) return;

    setMfaError(null);
    setIsMfaBusy(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId: mfaStatus.factorId,
        code: otpCode.trim(),
      });
      if (error) {
        setMfaError(error.message);
        setIsMfaBusy(false);
        return;
      }

      setOtpCode("");
      setMfaStatus((prev) => ({ ...prev, currentLevel: "aal2" }));
    } catch (err) {
      setMfaError(
        err instanceof Error ? err.message : "Failed to verify 2FA code."
      );
    } finally {
      setIsMfaBusy(false);
    }
  }

  async function handleVaultUnlocked(key: CryptoKey) {
    vaultKeyRef.current = key;
    setLockNotice(null);
    setLoadError(null);
    await fetchAndDecryptEntries(key);
    setViewMode("unlocked");
  }

  async function handleRecovered(updatedConfig: VaultConfigDTO, key: CryptoKey) {
    setConfig(updatedConfig);
    await handleVaultUnlocked(key);
    setFeedback("Vault recovered and Recovery Key rotated.");
  }

  function handleSetupComplete(newConfig: VaultConfigDTO, key: CryptoKey) {
    setConfig(newConfig);
    vaultKeyRef.current = key;
    setEntries([]);
    setLockNotice(null);
    setViewMode("unlocked");
    setFeedback("Password Vault is ready.");
  }

  function handleEntrySaved(entry: VaultDecryptedEntry, mode: "create" | "edit") {
    setEntries((prev) => {
      if (mode === "create") {
        return [entry, ...prev];
      }
      return prev.map((item) => (item.id === entry.id ? entry : item));
    });
    setIsEntryModalOpen(false);
    setEditingEntry(null);
    setFeedback(
      mode === "create"
        ? `Saved "${entry.payload.title}".`
        : `Updated "${entry.payload.title}".`
    );
  }

  async function handleDeleteEntry(entry: VaultDecryptedEntry) {
    setDeletingId(entry.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/vault/entries/${entry.id}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setLoadError(json.error ?? "Failed to delete entry.");
        return;
      }
      setEntries((prev) => prev.filter((item) => item.id !== entry.id));
      setFeedback(`Deleted "${entry.payload.title}".`);
    } finally {
      setDeletingId(null);
    }
  }

  async function handleCopyField(
    entryId: string,
    fieldKey: string,
    value: string,
    isSecret: boolean
  ) {
    if (!value) return;
    await copyWithAutoClear(value, isSecret);
    const marker = `${entryId}:${fieldKey}`;
    setCopiedId(marker);
    window.setTimeout(() => {
      setCopiedId((current) => (current === marker ? null : current));
    }, 1800);
  }

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const item of entries) {
      if (item.payload.category.trim()) {
        set.add(item.payload.category.trim());
      }
    }
    return ["All", ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((item) => {
      if (
        selectedCategory !== "All" &&
        item.payload.category !== selectedCategory
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        item.payload.title,
        item.payload.username,
        item.payload.url,
        item.payload.category,
        item.payload.notes,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [entries, searchQuery, selectedCategory]);

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-[#111110]">
      <AdminNav adminEmail={adminEmail} active="vault" />

      <main className="mx-auto max-w-6xl px-6 py-10">
        {loadError && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
          >
            {loadError}
          </div>
        )}

        {viewMode === "mfa_enroll" && (
          <div className="mx-auto max-w-lg rounded-2xl border border-stone-200 bg-white p-8">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-700">
                <ShieldAlert className="h-5 w-5" />
              </span>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-amber-700">
                  2FA Required
                </p>
                <h2 className="text-xl font-semibold tracking-tight">
                  Enable 2FA First
                </h2>
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-stone-600">
              Enable and verify two-factor authentication before accessing your
              Password Vault.
            </p>
            <Link
              href="/admin/security"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#111110] px-4 py-2.5 text-sm font-medium text-[#FAFAF9] hover:bg-stone-800"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Set Up 2FA in Security Settings</span>
            </Link>
          </div>
        )}

        {viewMode === "mfa_verify" && (
          <div className="mx-auto max-w-md rounded-2xl border border-stone-200 bg-white p-8">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-700">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-stone-500">
                  Two-Factor Verification
                </p>
                <h2 className="text-xl font-semibold tracking-tight">
                  Enter Verification Code
                </h2>
              </div>
            </div>

            {mfaError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
              >
                {mfaError}
              </div>
            )}

            <form onSubmit={handleMfaVerify} className="mt-6 space-y-4">
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                autoFocus
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                placeholder="000000"
                className="w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2.5 text-center font-mono text-lg tracking-[0.35em] outline-none focus:border-[#111110] focus:bg-white"
              />
              <button
                type="submit"
                disabled={isMfaBusy || otpCode.length !== 6}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#111110] px-4 py-2.5 text-sm font-medium text-[#FAFAF9] hover:bg-stone-800 disabled:opacity-60"
              >
                {isMfaBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Verify & Continue</span>
              </button>
            </form>
          </div>
        )}

        {viewMode === "loading" && (
          <div className="flex items-center justify-center py-24 text-stone-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            <span className="font-mono text-xs">Loading vault...</span>
          </div>
        )}

        {viewMode === "setup" && (
          <VaultSetupForm onSetupComplete={handleSetupComplete} />
        )}

        {viewMode === "locked" && config && (
          <VaultUnlockForm
            config={config}
            lockNotice={lockNotice}
            onUnlocked={handleVaultUnlocked}
            onSwitchToRecovery={() => {
              setLockNotice(null);
              setViewMode("recover");
            }}
          />
        )}

        {viewMode === "recover" && config && (
          <VaultRecoveryForm
            config={config}
            onRecovered={handleRecovered}
            onCancel={() => setViewMode("locked")}
          />
        )}

        {viewMode === "unlocked" && vaultKeyRef.current && config && (
          <div className="space-y-6">
            {/* Top Status & Actions */}
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-5">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700">
                  <KeyRound className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-semibold tracking-tight">
                    Password Vault ({entries.length} entries)
                  </h2>
                  <p className="font-mono text-[11px] text-stone-500">
                    Decrypted only while open · Auto-locks after 5m idle or tab switch
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {clipboardRemainingSec > 0 && (
                  <button
                    type="button"
                    onClick={() => void clearClipboardNow()}
                    className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 font-mono text-[11px] text-amber-800 hover:bg-amber-100"
                  >
                    Clipboard clears in {clipboardRemainingSec}s (Clear now)
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-[#FAFAF9] px-3.5 py-2 font-mono text-xs text-stone-700 hover:border-stone-400"
                >
                  <Settings className="h-3.5 w-3.5" />
                  <span>Security & Backup</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleLock("Vault locked manually.")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 font-mono text-xs text-stone-700 hover:border-red-300 hover:text-red-600"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Lock Now</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditingEntry(null);
                    setIsEntryModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#111110] px-4 py-2 text-xs font-medium text-[#FAFAF9] hover:bg-stone-800"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Entry</span>
                </button>
              </div>
            </section>

            {feedback && (
              <div className="rounded-xl border border-stone-200 bg-white px-4 py-3 font-mono text-xs text-stone-700">
                {feedback}
              </div>
            )}

            {/* Local RAM Search & Category Filter */}
            <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 sm:max-w-md">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search entries..."
                  aria-label="Search vault entries"
                  className="w-full rounded-xl border border-stone-200 bg-white py-2.5 pr-4 pl-10 text-sm outline-none focus:border-[#111110]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-full px-3 py-1 font-mono text-xs transition-colors ${
                      selectedCategory === cat
                        ? "bg-[#111110] text-[#FAFAF9]"
                        : "border border-stone-200 bg-white text-stone-600 hover:border-stone-400"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </section>

            {/* Entries List */}
            {filteredEntries.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center">
                <p className="font-mono text-xs text-stone-500">
                  {entries.length === 0
                    ? "No encrypted entries yet. Click 'Add Entry' to store your first credential."
                    : "No entries match your local search filter."}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {filteredEntries.map((entry) => {
                  const isRevealed = Boolean(revealedIds[entry.id]);
                  return (
                    <article
                      key={entry.id}
                      className="rounded-2xl border border-stone-200 bg-white p-5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="inline-block rounded-full border border-stone-200 bg-[#FAFAF9] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-stone-600">
                            {entry.payload.category}
                          </span>
                          <h3 className="mt-2 text-base font-semibold text-[#111110]">
                            {entry.payload.title}
                          </h3>
                          {entry.payload.url && (
                            <p className="mt-0.5 truncate font-mono text-xs text-stone-500">
                              {entry.payload.url}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEntry(entry);
                              setIsEntryModalOpen(true);
                            }}
                            aria-label={`Edit ${entry.payload.title}`}
                            className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-[#111110]"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === entry.id}
                            onClick={() => void handleDeleteEntry(entry)}
                            aria-label={`Delete ${entry.payload.title}`}
                            className="rounded-lg p-2 text-stone-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 space-y-2.5 border-t border-stone-100 pt-3.5">
                        {entry.payload.username && (
                          <div className="flex items-center justify-between gap-2 rounded-xl bg-[#FAFAF9] px-3 py-2">
                            <div className="min-w-0">
                              <p className="font-mono text-[10px] uppercase text-stone-400">
                                Username
                              </p>
                              <p className="truncate font-mono text-xs text-stone-800">
                                {entry.payload.username}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyField(
                                  entry.id,
                                  "username",
                                  entry.payload.username,
                                  false
                                )
                              }
                              aria-label="Copy username"
                              className="rounded-lg p-1.5 text-stone-500 hover:bg-white hover:text-[#111110]"
                            >
                              {copiedId === `${entry.id}:username` ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        )}

                        {entry.payload.password && (
                          <div className="flex items-center justify-between gap-2 rounded-xl bg-[#FAFAF9] px-3 py-2">
                            <div className="min-w-0 flex-1">
                              <p className="font-mono text-[10px] uppercase text-stone-400">
                                Password
                              </p>
                              <p className="truncate font-mono text-xs text-stone-900">
                                {isRevealed
                                  ? entry.payload.password
                                  : "••••••••••••••••"}
                              </p>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealedIds((prev) => ({
                                    ...prev,
                                    [entry.id]: !prev[entry.id],
                                  }))
                                }
                                aria-label={
                                  isRevealed ? "Mask password" : "Reveal password"
                                }
                                className="rounded-lg p-1.5 text-stone-500 hover:bg-white hover:text-[#111110]"
                              >
                                {isRevealed ? (
                                  <EyeOff className="h-3.5 w-3.5" />
                                ) : (
                                  <Eye className="h-3.5 w-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleCopyField(
                                    entry.id,
                                    "password",
                                    entry.payload.password,
                                    true
                                  )
                                }
                                aria-label="Copy password (clears clipboard in 60s)"
                                className="rounded-lg p-1.5 text-stone-500 hover:bg-white hover:text-[#111110]"
                              >
                                {copiedId === `${entry.id}:password` ? (
                                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                          </div>
                        )}

                        {entry.payload.notes && (
                          <div className="rounded-xl bg-[#FAFAF9] px-3 py-2">
                            <p className="font-mono text-[10px] uppercase text-stone-400">
                              Notes
                            </p>
                            <p className="mt-0.5 whitespace-pre-wrap text-xs text-stone-700">
                              {entry.payload.notes}
                            </p>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {isEntryModalOpen && vaultKeyRef.current && (
        <VaultEntryModal
          vaultKey={vaultKeyRef.current}
          editingEntry={editingEntry}
          existingCategories={categories.filter((c) => c !== "All")}
          onClose={() => {
            setIsEntryModalOpen(false);
            setEditingEntry(null);
          }}
          onSaved={handleEntrySaved}
        />
      )}

      {isSettingsOpen && vaultKeyRef.current && config && (
        <VaultSettingsModal
          config={config}
          vaultKey={vaultKeyRef.current}
          onClose={() => setIsSettingsOpen(false)}
          onConfigUpdated={(nextConfig) => setConfig(nextConfig)}
          onRestoreComplete={async () => {
            if (vaultKeyRef.current) {
              await fetchAndDecryptEntries(vaultKeyRef.current);
            }
          }}
        />
      )}
    </div>
  );
}
