import { vaultBackupRestoreSchema } from "@/lib/validations/vault";
import { guardVaultRequest, parseJsonBody, vaultJson } from "@/lib/vault/server";

export async function POST(request: Request) {
  const guard = await guardVaultRequest("vault_backup_restore", 5, 900);
  if (!guard.ok) return guard.response;

  const rawBody = await parseJsonBody(request);
  const parsed = vaultBackupRestoreSchema.safeParse(rawBody);
  if (!parsed.success) {
    return vaultJson(
      { error: parsed.error.issues[0]?.message ?? "Invalid backup restore payload." },
      { status: 400 }
    );
  }

  const { data: configRow, error: configError } = await guard.supabase
    .from("vault_configs")
    .select("id")
    .eq("user_id", guard.user.id)
    .maybeSingle();

  if (configError || !configRow) {
    return vaultJson(
      { error: "Vault must be configured before restoring a backup." },
      { status: 404 }
    );
  }

  if (parsed.data.mode === "replace") {
    const { error: deleteError } = await guard.supabase
      .from("vault_entries")
      .delete()
      .eq("user_id", guard.user.id);

    if (deleteError) {
      return vaultJson(
        { error: "Failed to clear existing entries for replace restore." },
        { status: 500 }
      );
    }
  }

  if (parsed.data.entries.length === 0) {
    return vaultJson({ restoredCount: 0, entries: [] });
  }

  const rows = parsed.data.entries.map((entry) => ({
    user_id: guard.user.id,
    ciphertext: entry.ciphertext,
    iv: entry.iv,
  }));

  const { data: inserted, error: insertError } = await guard.supabase
    .from("vault_entries")
    .insert(rows)
    .select("id, ciphertext, iv, created_at, updated_at");

  if (insertError) {
    return vaultJson(
      { error: "Failed to restore encrypted entries." },
      { status: 500 }
    );
  }

  return vaultJson({
    restoredCount: inserted?.length ?? 0,
    entries: inserted ?? [],
  });
}
