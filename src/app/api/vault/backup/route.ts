import { guardVaultRequest, vaultJson } from "@/lib/vault/server";

export async function GET() {
  const guard = await guardVaultRequest("vault_backup_export", 10, 900);
  if (!guard.ok) return guard.response;

  const [configRes, entriesRes] = await Promise.all([
    guard.supabase
      .from("vault_configs")
      .select(
        "kdf_salt, kdf_iterations, encrypted_vault_key, vault_key_iv, recovery_encrypted_vault_key, recovery_key_iv"
      )
      .eq("user_id", guard.user.id)
      .maybeSingle(),
    guard.supabase
      .from("vault_entries")
      .select("ciphertext, iv")
      .eq("user_id", guard.user.id)
      .order("created_at", { ascending: true }),
  ]);

  if (configRes.error || entriesRes.error) {
    return vaultJson(
      { error: "Failed to export encrypted vault backup." },
      { status: 500 }
    );
  }

  if (!configRes.data) {
    return vaultJson(
      { error: "Vault is not configured yet." },
      { status: 404 }
    );
  }

  return vaultJson({
    version: 1,
    exported_at: new Date().toISOString(),
    config: configRes.data,
    entries: entriesRes.data ?? [],
  });
}
