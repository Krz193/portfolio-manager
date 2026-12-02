import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  base64ToBytes,
  createVaultSetupBundle,
  decryptEntry,
  deriveMasterKey,
  encryptEntry,
  generateStrongPassword,
  recoverVaultWithRecoveryKey,
  reencryptBackupEntries,
  rewrapVaultKeyWithNewMaster,
  unlockVaultKey,
  VAULT_KDF_ITERATIONS,
} from "../src/lib/vault/crypto.ts";

describe("Vault Web Crypto E2EE", () => {
  it("uses 600,000 PBKDF2-SHA256 iterations and binds to salt", async () => {
    assert.equal(VAULT_KDF_ITERATIONS, 600_000);
    const saltA = new Uint8Array(16).fill(1);
    const saltB = new Uint8Array(16).fill(2);

    const keyA = await deriveMasterKey("correct-horse-battery", saltA);
    const keyB = await deriveMasterKey("correct-horse-battery", saltB);

    assert.equal(keyA.extractable, false);
    assert.equal(keyA.algorithm.name, "AES-GCM");

    const encrypted = await encryptEntry(keyA, {
      title: "Salt Test",
      url: "",
      username: "admin",
      password: "secret",
      notes: "",
      category: "General",
    });

    await assert.rejects(() =>
      decryptEntry(keyB, encrypted.ciphertext, encrypted.iv)
    );
  });

  it("creates non-extractable Vault Key and unlocks with Master Password", async () => {
    const masterPassword = "super-strong-master-passphrase";
    const bundle = await createVaultSetupBundle(masterPassword);

    assert.equal(bundle.vaultKey.extractable, false);
    assert.equal(bundle.config.kdf_iterations, 600_000);
    assert.equal(base64ToBytes(bundle.config.kdf_salt).byteLength, 16);
    assert.equal(base64ToBytes(bundle.config.vault_key_iv).byteLength, 12);
    assert.equal(base64ToBytes(bundle.config.recovery_key_iv).byteLength, 12);

    const unlockedKey = await unlockVaultKey(masterPassword, bundle.config);
    assert.equal(unlockedKey.extractable, false);

    await assert.rejects(() =>
      unlockVaultKey("wrong-master-password", bundle.config)
    );
  });

  it("encrypts entries with unique 12-byte IVs and rejects tampered ciphertext", async () => {
    const bundle = await createVaultSetupBundle("vault-entry-passphrase");
    const payload = {
      title: "Production DB",
      url: "https://supabase.com",
      username: "root",
      password: "s3cr3t-value",
      notes: "Read-only replica",
      category: "Infrastructure",
    };

    const enc1 = await encryptEntry(bundle.vaultKey, payload);
    const enc2 = await encryptEntry(bundle.vaultKey, payload);

    assert.notEqual(enc1.iv, enc2.iv);
    assert.notEqual(enc1.ciphertext, enc2.ciphertext);
    assert.equal(base64ToBytes(enc1.iv).byteLength, 12);

    const decrypted = await decryptEntry(
      bundle.vaultKey,
      enc1.ciphertext,
      enc1.iv
    );
    assert.deepEqual(decrypted, payload);

    const tamperedBytes = base64ToBytes(enc1.ciphertext);
    tamperedBytes[0] ^= 0xff;
    const tamperedB64 = Buffer.from(tamperedBytes).toString("base64");
    await assert.rejects(() =>
      decryptEntry(bundle.vaultKey, tamperedB64, enc1.iv)
    );
  });

  it("rewraps Vault Key on Master Password change without re-encrypting entries", async () => {
    const oldPass = "old-master-passphrase-123";
    const newPass = "new-master-passphrase-456";
    const bundle = await createVaultSetupBundle(oldPass);

    const entryCipher = await encryptEntry(bundle.vaultKey, {
      title: "Cloudflare",
      url: "https://dash.cloudflare.com",
      username: "ops@example.com",
      password: "cf-password",
      notes: "",
      category: "Infrastructure",
    });

    const rewrapped = await rewrapVaultKeyWithNewMaster(
      oldPass,
      newPass,
      bundle.config
    );

    await assert.rejects(() => unlockVaultKey(oldPass, rewrapped));
    const unlockedNew = await unlockVaultKey(newPass, rewrapped);
    const decrypted = await decryptEntry(
      unlockedNew,
      entryCipher.ciphertext,
      entryCipher.iv
    );
    assert.equal(decrypted.password, "cf-password");
  });

  it("recovers Vault Key with Recovery Key and rotates Recovery Key", async () => {
    const initialPass = "initial-master-pass-111";
    const resetPass = "reset-master-pass-222";
    const bundle = await createVaultSetupBundle(initialPass);

    const entryCipher = await encryptEntry(bundle.vaultKey, {
      title: "Bank Account",
      url: "",
      username: "me",
      password: "pin-9999",
      notes: "",
      category: "Finance",
    });

    const recovered = await recoverVaultWithRecoveryKey(
      bundle.recoveryKeyFormatted,
      resetPass,
      bundle.config
    );

    assert.notEqual(
      recovered.newRecoveryKeyFormatted,
      bundle.recoveryKeyFormatted
    );

    await assert.rejects(() =>
      recoverVaultWithRecoveryKey(
        bundle.recoveryKeyFormatted,
        "another-pass-333",
        recovered.configUpdate
      )
    );

    const unlocked = await unlockVaultKey(resetPass, recovered.configUpdate);
    const decrypted = await decryptEntry(
      unlocked,
      entryCipher.ciphertext,
      entryCipher.iv
    );
    assert.equal(decrypted.password, "pin-9999");
  });

  it("re-encrypts backup entries from a different vault when backup password is given", async () => {
    const oldBackupPass = "old-backup-passphrase";
    const oldBundle = await createVaultSetupBundle(oldBackupPass);
    const newBundle = await createVaultSetupBundle("new-target-passphrase");

    const oldEntry = await encryptEntry(oldBundle.vaultKey, {
      title: "Legacy Secret",
      url: "",
      username: "legacy",
      password: "legacy-password",
      notes: "",
      category: "General",
    });

    const backupFile = {
      version: 1 as const,
      exported_at: new Date().toISOString(),
      config: oldBundle.config,
      entries: [oldEntry],
    };

    const reencrypted = await reencryptBackupEntries(
      backupFile,
      newBundle.vaultKey,
      { type: "master", password: oldBackupPass }
    );

    assert.equal(reencrypted.length, 1);
    const restored = await decryptEntry(
      newBundle.vaultKey,
      reencrypted[0].ciphertext,
      reencrypted[0].iv
    );
    assert.equal(restored.password, "legacy-password");
  });

  it("generates strong passwords matching requested length and charsets", () => {
    const pwd = generateStrongPassword({
      length: 24,
      uppercase: true,
      lowercase: true,
      digits: true,
      symbols: true,
    });
    assert.equal(pwd.length, 24);
    assert.match(pwd, /[A-Z]/);
    assert.match(pwd, /[a-z]/);
    assert.match(pwd, /[0-9]/);
    assert.match(pwd, /[!@#$%^&*()\-_=+\[\]{}]/);
  });
});
