import { z } from "zod";

const BASE64_PATTERN =
  /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

function decodeBase64Length(value: string): number | null {
  if (!value || value.length % 4 !== 0 || !BASE64_PATTERN.test(value)) {
    return null;
  }

  try {
    if (typeof Buffer !== "undefined") {
      return Buffer.from(value, "base64").byteLength;
    }
    if (typeof atob === "function") {
      return atob(value).length;
    }
    return null;
  } catch {
    return null;
  }
}

function base64ExactBytes(exactBytes: number, label: string) {
  return z
    .string()
    .trim()
    .refine(
      (val) => decodeBase64Length(val) === exactBytes,
      `${label} must be valid base64 encoding ${exactBytes} bytes`
    );
}

function base64ByteRange(minBytes: number, maxBytes: number, label: string) {
  return z
    .string()
    .trim()
    .refine((val) => {
      const len = decodeBase64Length(val);
      return len !== null && len >= minBytes && len <= maxBytes;
    }, `${label} must be valid base64 encoding between ${minBytes} and ${maxBytes} bytes`);
}

export const vaultSetupSchema = z.object({
  kdf_salt: base64ExactBytes(16, "kdf_salt"),
  kdf_iterations: z.number().int().min(600_000).max(2_000_000),
  encrypted_vault_key: base64ByteRange(48, 256, "encrypted_vault_key"),
  vault_key_iv: base64ExactBytes(12, "vault_key_iv"),
  recovery_encrypted_vault_key: base64ByteRange(
    48,
    256,
    "recovery_encrypted_vault_key"
  ),
  recovery_key_iv: base64ExactBytes(12, "recovery_key_iv"),
});

export const vaultConfigUpdateSchema = z
  .object({
    kdf_salt: base64ExactBytes(16, "kdf_salt"),
    kdf_iterations: z.number().int().min(600_000).max(2_000_000),
    encrypted_vault_key: base64ByteRange(48, 256, "encrypted_vault_key"),
    vault_key_iv: base64ExactBytes(12, "vault_key_iv"),
    recovery_encrypted_vault_key: base64ByteRange(
      48,
      256,
      "recovery_encrypted_vault_key"
    ).optional(),
    recovery_key_iv: base64ExactBytes(12, "recovery_key_iv").optional(),
  })
  .refine(
    (data) =>
      (data.recovery_encrypted_vault_key === undefined &&
        data.recovery_key_iv === undefined) ||
      (data.recovery_encrypted_vault_key !== undefined &&
        data.recovery_key_iv !== undefined),
    {
      message:
        "recovery_encrypted_vault_key and recovery_key_iv must both be provided together",
    }
  );

export const vaultEntryWriteSchema = z.object({
  ciphertext: base64ByteRange(16, 65_536, "ciphertext"),
  iv: base64ExactBytes(12, "iv"),
});

export const vaultEntryPayloadSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  url: z.string().trim().max(1000).default(""),
  username: z.string().trim().max(300).default(""),
  password: z.string().max(1000).default(""),
  notes: z.string().max(10_000).default(""),
  category: z.string().trim().min(1).max(100).default("General"),
});

export const vaultBackupFileSchema = z.object({
  version: z.literal(1),
  exported_at: z.string().min(1),
  config: vaultSetupSchema,
  entries: z.array(vaultEntryWriteSchema).max(2000),
});

export const vaultBackupRestoreSchema = z.object({
  mode: z.enum(["merge", "replace"]),
  entries: z.array(vaultEntryWriteSchema).max(2000),
});

export type VaultSetupInput = z.infer<typeof vaultSetupSchema>;
export type VaultConfigUpdateInput = z.infer<typeof vaultConfigUpdateSchema>;
export type VaultEntryWriteInput = z.infer<typeof vaultEntryWriteSchema>;
export type VaultBackupRestoreInput = z.infer<typeof vaultBackupRestoreSchema>;
