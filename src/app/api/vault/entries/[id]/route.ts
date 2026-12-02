import { z } from "zod";
import { vaultEntryWriteSchema } from "@/lib/validations/vault";
import { guardVaultRequest, parseJsonBody, vaultJson } from "@/lib/vault/server";

const uuidSchema = z.string().uuid("Invalid entry ID.");
const ENTRY_SELECT = "id, ciphertext, iv, created_at, updated_at";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await guardVaultRequest("vault_entries_update", 60, 60);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const idCheck = uuidSchema.safeParse(id);
  if (!idCheck.success) {
    return vaultJson({ error: "Invalid entry ID." }, { status: 400 });
  }

  const rawBody = await parseJsonBody(request);
  const parsed = vaultEntryWriteSchema.safeParse(rawBody);
  if (!parsed.success) {
    return vaultJson(
      { error: parsed.error.issues[0]?.message ?? "Invalid encrypted entry payload." },
      { status: 400 }
    );
  }

  const { data, error } = await guard.supabase
    .from("vault_entries")
    .update({
      ciphertext: parsed.data.ciphertext,
      iv: parsed.data.iv,
    })
    .eq("id", idCheck.data)
    .eq("user_id", guard.user.id)
    .select(ENTRY_SELECT)
    .maybeSingle();

  if (error) {
    return vaultJson(
      { error: "Failed to update vault entry." },
      { status: 500 }
    );
  }

  if (!data) {
    return vaultJson({ error: "Vault entry not found." }, { status: 404 });
  }

  return vaultJson({ entry: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await guardVaultRequest("vault_entries_delete", 30, 60);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const idCheck = uuidSchema.safeParse(id);
  if (!idCheck.success) {
    return vaultJson({ error: "Invalid entry ID." }, { status: 400 });
  }

  const { data, error } = await guard.supabase
    .from("vault_entries")
    .delete()
    .eq("id", idCheck.data)
    .eq("user_id", guard.user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return vaultJson(
      { error: "Failed to delete vault entry." },
      { status: 500 }
    );
  }

  if (!data) {
    return vaultJson({ error: "Vault entry not found." }, { status: 404 });
  }

  return vaultJson({ deleted: true, id: data.id });
}
