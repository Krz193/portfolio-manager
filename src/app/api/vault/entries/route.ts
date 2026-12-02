import { vaultEntryWriteSchema } from "@/lib/validations/vault";
import { guardVaultRequest, parseJsonBody, vaultJson } from "@/lib/vault/server";

const ENTRY_SELECT = "id, ciphertext, iv, created_at, updated_at";

export async function GET(request: Request) {
  const guard = await guardVaultRequest("vault_entries_read", 60, 60);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const rawLimit = Number.parseInt(searchParams.get("limit") ?? "200", 10);
  const rawOffset = Number.parseInt(searchParams.get("offset") ?? "0", 10);

  const limit = Number.isFinite(rawLimit)
    ? Math.max(1, Math.min(500, rawLimit))
    : 200;
  const offset = Number.isFinite(rawOffset) ? Math.max(0, rawOffset) : 0;

  const { data, error, count } = await guard.supabase
    .from("vault_entries")
    .select(ENTRY_SELECT, { count: "exact" })
    .eq("user_id", guard.user.id)
    .order("updated_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    return vaultJson(
      { error: "Failed to load vault entries." },
      { status: 500 }
    );
  }

  return vaultJson({
    entries: data ?? [],
    total: count ?? 0,
    limit,
    offset,
  });
}

export async function POST(request: Request) {
  const guard = await guardVaultRequest("vault_entries_write", 30, 60);
  if (!guard.ok) return guard.response;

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
    .insert({
      user_id: guard.user.id,
      ciphertext: parsed.data.ciphertext,
      iv: parsed.data.iv,
    })
    .select(ENTRY_SELECT)
    .single();

  if (error) {
    return vaultJson(
      { error: "Failed to create vault entry." },
      { status: 500 }
    );
  }

  return vaultJson({ entry: data }, { status: 201 });
}
