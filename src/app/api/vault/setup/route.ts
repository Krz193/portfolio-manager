import { vaultSetupSchema } from "@/lib/validations/vault";
import { guardVaultRequest, parseJsonBody, vaultJson } from "@/lib/vault/server";

const CONFIG_SELECT =
  "id, kdf_salt, kdf_iterations, encrypted_vault_key, vault_key_iv, recovery_encrypted_vault_key, recovery_key_iv, updated_at";

export async function POST(request: Request) {
  const guard = await guardVaultRequest("vault_setup", 5, 900);
  if (!guard.ok) return guard.response;

  const rawBody = await parseJsonBody(request);
  const parsed = vaultSetupSchema.safeParse(rawBody);
  if (!parsed.success) {
    return vaultJson(
      { error: parsed.error.issues[0]?.message ?? "Invalid vault setup payload." },
      { status: 400 }
    );
  }

  const { data, error } = await guard.supabase
    .from("vault_configs")
    .insert({
      user_id: guard.user.id,
      ...parsed.data,
    })
    .select(CONFIG_SELECT)
    .single();

  if (error) {
    if (error.code === "23505") {
      return vaultJson(
        { error: "Vault is already configured for this account." },
        { status: 409 }
      );
    }
    return vaultJson(
      { error: "Failed to create vault configuration." },
      { status: 500 }
    );
  }

  return vaultJson({ config: data }, { status: 201 });
}
