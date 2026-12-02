import { vaultConfigUpdateSchema } from "@/lib/validations/vault";
import { guardVaultRequest, parseJsonBody, vaultJson } from "@/lib/vault/server";

const CONFIG_SELECT =
  "id, kdf_salt, kdf_iterations, encrypted_vault_key, vault_key_iv, recovery_encrypted_vault_key, recovery_key_iv, updated_at";

export async function GET() {
  const guard = await guardVaultRequest("vault_config_read", 30, 60);
  if (!guard.ok) return guard.response;

  const { data, error } = await guard.supabase
    .from("vault_configs")
    .select(CONFIG_SELECT)
    .eq("user_id", guard.user.id)
    .maybeSingle();

  if (error) {
    return vaultJson(
      { error: "Failed to load vault configuration." },
      { status: 500 }
    );
  }

  return vaultJson({
    configured: Boolean(data),
    config: data ?? null,
  });
}

export async function PATCH(request: Request) {
  const guard = await guardVaultRequest("vault_config_update", 5, 900);
  if (!guard.ok) return guard.response;

  const rawBody = await parseJsonBody(request);
  const parsed = vaultConfigUpdateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return vaultJson(
      { error: parsed.error.issues[0]?.message ?? "Invalid vault config payload." },
      { status: 400 }
    );
  }

  const { data, error } = await guard.supabase
    .from("vault_configs")
    .update(parsed.data)
    .eq("user_id", guard.user.id)
    .select(CONFIG_SELECT)
    .maybeSingle();

  if (error) {
    return vaultJson(
      { error: "Failed to update vault configuration." },
      { status: 500 }
    );
  }

  if (!data) {
    return vaultJson(
      { error: "Vault is not set up yet." },
      { status: 404 }
    );
  }

  return vaultJson({ config: data });
}
