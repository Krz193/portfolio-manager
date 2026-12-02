"use client";

import { useState, type FormEvent } from "react";
import { Eye, EyeOff, Loader2, RefreshCw, X } from "lucide-react";
import { encryptEntry, generateStrongPassword } from "@/lib/vault/crypto";
import { vaultEntryPayloadSchema } from "@/lib/validations/vault";
import type {
  VaultDecryptedEntry,
  VaultEntryDTO,
  VaultEntryPayload,
} from "@/lib/types";

interface VaultEntryModalProps {
  vaultKey: CryptoKey;
  editingEntry: VaultDecryptedEntry | null;
  existingCategories: string[];
  onClose: () => void;
  onSaved: (entry: VaultDecryptedEntry, mode: "create" | "edit") => void;
}

export function VaultEntryModal({
  vaultKey,
  editingEntry,
  existingCategories,
  onClose,
  onSaved,
}: VaultEntryModalProps) {
  const initial: VaultEntryPayload = editingEntry?.payload ?? {
    title: "",
    url: "",
    username: "",
    password: "",
    notes: "",
    category: "General",
  };

  const [title, setTitle] = useState(initial.title);
  const [url, setUrl] = useState(initial.url);
  const [username, setUsername] = useState(initial.username);
  const [password, setPassword] = useState(initial.password);
  const [notes, setNotes] = useState(initial.notes);
  const [category, setCategory] = useState(initial.category);
  const [showPassword, setShowPassword] = useState(false);

  const [genLength, setGenLength] = useState(20);
  const [genUpper, setGenUpper] = useState(true);
  const [genLower, setGenLower] = useState(true);
  const [genDigits, setGenDigits] = useState(true);
  const [genSymbols, setGenSymbols] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  function handleGeneratePassword() {
    const generated = generateStrongPassword({
      length: genLength,
      uppercase: genUpper,
      lowercase: genLower,
      digits: genDigits,
      symbols: genSymbols,
    });
    setPassword(generated);
    setShowPassword(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = vaultEntryPayloadSchema.safeParse({
      title,
      url,
      username,
      password,
      notes,
      category: category.trim() || "General",
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid entry fields.");
      return;
    }

    setIsBusy(true);
    try {
      const encrypted = await encryptEntry(vaultKey, parsed.data);
      const isEdit = Boolean(editingEntry);

      const res = await fetch(
        isEdit ? `/api/vault/entries/${editingEntry!.id}` : "/api/vault/entries",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(encrypted),
        }
      );

      const json = (await res.json()) as {
        entry?: VaultEntryDTO;
        error?: string;
      };

      if (!res.ok || !json.entry) {
        setError(json.error ?? "Failed to save encrypted entry.");
        setIsBusy(false);
        return;
      }

      onSaved(
        {
          id: json.entry.id,
          payload: parsed.data,
          created_at: json.entry.created_at,
          updated_at: json.entry.updated_at,
        },
        isEdit ? "edit" : "create"
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to encrypt and save entry."
      );
      setIsBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vaultEntryModalTitle"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-stone-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-stone-200 pb-4">
          <h2
            id="vaultEntryModalTitle"
            className="text-base font-semibold tracking-tight"
          >
            {editingEntry ? "Edit Vault Entry" : "New Vault Entry"}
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

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="entryTitle"
                className="block font-mono text-xs text-stone-600"
              >
                Title *
              </label>
              <input
                id="entryTitle"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Cloudflare Root"
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2 text-sm outline-none focus:border-[#111110] focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="entryCategory"
                className="block font-mono text-xs text-stone-600"
              >
                Category
              </label>
              <input
                id="entryCategory"
                type="text"
                list="vault-categories"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="General"
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2 text-sm outline-none focus:border-[#111110] focus:bg-white"
              />
              <datalist id="vault-categories">
                {Array.from(
                  new Set([
                    "General",
                    "Infrastructure",
                    "Finance",
                    "API Keys",
                    "Personal",
                    ...existingCategories,
                  ])
                ).map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="entryUsername"
                className="block font-mono text-xs text-stone-600"
              >
                Username / Email
              </label>
              <input
                id="entryUsername"
                type="text"
                autoComplete="off"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin@domain.com"
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2 text-sm outline-none focus:border-[#111110] focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="entryUrl"
                className="block font-mono text-xs text-stone-600"
              >
                URL
              </label>
              <input
                id="entryUrl"
                type="text"
                autoComplete="off"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://dash.cloudflare.com"
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2 text-sm outline-none focus:border-[#111110] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="entryPassword"
              className="block font-mono text-xs text-stone-600"
            >
              Password / Secret
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  id="entryPassword"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter or generate strong password"
                  className="w-full rounded-xl border border-stone-300 bg-[#FAFAF9] py-2 pr-10 pl-3.5 font-mono text-sm outline-none focus:border-[#111110] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-stone-500 hover:text-[#111110]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <button
                type="button"
                onClick={handleGeneratePassword}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-stone-700 hover:border-[#111110]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Generate</span>
              </button>
            </div>

            <div className="mt-2.5 rounded-xl border border-stone-200 bg-[#FAFAF9] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-stone-600">
                  Generator Length: {genLength}
                </span>
                <input
                  type="range"
                  min={12}
                  max={64}
                  value={genLength}
                  onChange={(e) => setGenLength(Number(e.target.value))}
                  aria-label="Generated password length"
                  className="w-36 accent-[#111110]"
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-3 font-mono text-[11px] text-stone-700">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={genUpper}
                    onChange={(e) => setGenUpper(e.target.checked)}
                    className="accent-[#111110]"
                  />
                  A-Z
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={genLower}
                    onChange={(e) => setGenLower(e.target.checked)}
                    className="accent-[#111110]"
                  />
                  a-z
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={genDigits}
                    onChange={(e) => setGenDigits(e.target.checked)}
                    className="accent-[#111110]"
                  />
                  0-9
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={genSymbols}
                    onChange={(e) => setGenSymbols(e.target.checked)}
                    className="accent-[#111110]"
                  />
                  !@#$
                </label>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="entryNotes"
              className="block font-mono text-xs text-stone-600"
            >
              Notes
            </label>
            <textarea
              id="entryNotes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Backup codes, security questions, SSH hints..."
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2 text-sm outline-none focus:border-[#111110] focus:bg-white"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-stone-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-300 px-4 py-2 text-sm text-stone-700 hover:border-stone-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex items-center gap-2 rounded-xl bg-[#111110] px-4 py-2 text-sm font-medium text-[#FAFAF9] hover:bg-stone-800 disabled:opacity-60"
            >
              {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{editingEntry ? "Save Changes" : "Save Entry"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
