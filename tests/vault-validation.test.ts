import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  vaultBackupRestoreSchema,
  vaultConfigUpdateSchema,
  vaultEntryPayloadSchema,
  vaultEntryWriteSchema,
  vaultSetupSchema,
} from "../src/lib/validations/vault.ts";

function b64(byteLength: number): string {
  return Buffer.alloc(byteLength, 0xab).toString("base64");
}

describe("Vault Zod Validation Schemas", () => {
  it("accepts valid vaultSetupSchema payload and rejects weak iterations or wrong byte sizes", () => {
    const valid = {
      kdf_salt: b64(16),
      kdf_iterations: 600_000,
      encrypted_vault_key: b64(48),
      vault_key_iv: b64(12),
      recovery_encrypted_vault_key: b64(48),
      recovery_key_iv: b64(12),
    };
    assert.equal(vaultSetupSchema.safeParse(valid).success, true);

    assert.equal(
      vaultSetupSchema.safeParse({ ...valid, kdf_iterations: 100_000 }).success,
      false
    );
    assert.equal(
      vaultSetupSchema.safeParse({ ...valid, kdf_salt: b64(8) }).success,
      false
    );
    assert.equal(
      vaultSetupSchema.safeParse({ ...valid, vault_key_iv: b64(16) }).success,
      false
    );
    assert.equal(
      vaultSetupSchema.safeParse({ ...valid, encrypted_vault_key: "not-base64!" })
        .success,
      false
    );
  });

  it("requires paired recovery fields on vaultConfigUpdateSchema", () => {
    const baseUpdate = {
      kdf_salt: b64(16),
      kdf_iterations: 600_000,
      encrypted_vault_key: b64(48),
      vault_key_iv: b64(12),
    };
    assert.equal(vaultConfigUpdateSchema.safeParse(baseUpdate).success, true);

    assert.equal(
      vaultConfigUpdateSchema.safeParse({
        ...baseUpdate,
        recovery_encrypted_vault_key: b64(48),
      }).success,
      false
    );

    assert.equal(
      vaultConfigUpdateSchema.safeParse({
        ...baseUpdate,
        recovery_encrypted_vault_key: b64(48),
        recovery_key_iv: b64(12),
      }).success,
      true
    );
  });

  it("validates vaultEntryWriteSchema and vaultEntryPayloadSchema", () => {
    assert.equal(
      vaultEntryWriteSchema.safeParse({
        ciphertext: b64(64),
        iv: b64(12),
      }).success,
      true
    );
    assert.equal(
      vaultEntryWriteSchema.safeParse({
        ciphertext: b64(8),
        iv: b64(12),
      }).success,
      false
    );

    assert.equal(
      vaultEntryPayloadSchema.safeParse({
        title: "GitHub",
        url: "https://github.com",
        username: "dev",
        password: "pw",
        notes: "",
        category: "Dev",
      }).success,
      true
    );
    assert.equal(
      vaultEntryPayloadSchema.safeParse({ title: "   " }).success,
      false
    );
  });

  it("validates vaultBackupRestoreSchema modes and entry limits", () => {
    assert.equal(
      vaultBackupRestoreSchema.safeParse({
        mode: "merge",
        entries: [{ ciphertext: b64(40), iv: b64(12) }],
      }).success,
      true
    );

    assert.equal(
      vaultBackupRestoreSchema.safeParse({
        mode: "overwrite",
        entries: [],
      }).success,
      false
    );
  });
});
