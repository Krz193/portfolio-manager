import type {
  VaultBackupFile,
  VaultConfigDTO,
  VaultEntryPayload,
} from "../types";

export const VAULT_KDF_ITERATIONS = 600_000;
export const VAULT_SALT_BYTES = 16;
export const VAULT_IV_BYTES = 12;
export const VAULT_KEY_BYTES = 32;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function getCrypto(): Crypto {
  if (!globalThis.crypto || !globalThis.crypto.subtle) {
    throw new Error("Web Crypto API is unavailable in this environment.");
  }
  return globalThis.crypto;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

export function randomBytes(length: number): Uint8Array {
  const out = new Uint8Array(length);
  getCrypto().getRandomValues(out);
  return out;
}

export function wipeBytes(bytes: Uint8Array): void {
  bytes.fill(0);
}

export function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export function base64ToBytes(base64: string): Uint8Array {
  if (typeof Buffer !== "undefined") {
    return new Uint8Array(Buffer.from(base64, "base64"));
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function deriveMasterKey(
  password: string,
  salt: Uint8Array,
  iterations = VAULT_KDF_ITERATIONS
): Promise<CryptoKey> {
  if (!password) {
    throw new Error("Master password is required.");
  }
  const subtle = getCrypto().subtle;
  const passwordBytes = textEncoder.encode(password);
  try {
    const baseKey = await subtle.importKey(
      "raw",
      toArrayBuffer(passwordBytes),
      "PBKDF2",
      false,
      ["deriveKey"]
    );
    return await subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: toArrayBuffer(salt),
        iterations,
        hash: "SHA-256",
      },
      baseKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  } finally {
    wipeBytes(passwordBytes);
  }
}

export function generateRecoveryKey(): { bytes: Uint8Array; formatted: string } {
  const bytes = randomBytes(VAULT_KEY_BYTES);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
  const groups = hex.match(/.{1,8}/g) ?? [];
  return { bytes, formatted: groups.join("-") };
}

export function parseRecoveryKey(input: string): Uint8Array {
  const cleaned = input.replace(/[\s-]+/g, "").toUpperCase();
  if (!/^[0-9A-F]{64}$/.test(cleaned)) {
    throw new Error("Invalid recovery key format.");
  }
  const bytes = new Uint8Array(VAULT_KEY_BYTES);
  for (let i = 0; i < VAULT_KEY_BYTES; i++) {
    bytes[i] = Number.parseInt(cleaned.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

async function importAesGcmKey(rawKeyBytes: Uint8Array): Promise<CryptoKey> {
  return getCrypto().subtle.importKey(
    "raw",
    toArrayBuffer(rawKeyBytes),
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function importVaultKeyNonExtractable(
  rawKeyBytes: Uint8Array
): Promise<CryptoKey> {
  if (rawKeyBytes.byteLength !== VAULT_KEY_BYTES) {
    throw new Error("Invalid vault key length.");
  }
  return importAesGcmKey(rawKeyBytes);
}

async function encryptRawWithKey(
  wrappingKey: CryptoKey,
  plaintextBytes: Uint8Array
): Promise<{ ciphertext: string; iv: string }> {
  const iv = randomBytes(VAULT_IV_BYTES);
  const encryptedBuffer = await getCrypto().subtle.encrypt(
    { name: "AES-GCM", iv: toArrayBuffer(iv) },
    wrappingKey,
    toArrayBuffer(plaintextBytes)
  );
  return {
    ciphertext: bytesToBase64(new Uint8Array(encryptedBuffer)),
    iv: bytesToBase64(iv),
  };
}

async function decryptRawWithKey(
  wrappingKey: CryptoKey,
  ciphertextBase64: string,
  ivBase64: string
): Promise<Uint8Array> {
  const ciphertext = base64ToBytes(ciphertextBase64);
  const iv = base64ToBytes(ivBase64);
  if (iv.byteLength !== VAULT_IV_BYTES) {
    throw new Error("Invalid IV length.");
  }
  const plainBuffer = await getCrypto().subtle.decrypt(
    { name: "AES-GCM", iv: toArrayBuffer(iv) },
    wrappingKey,
    toArrayBuffer(ciphertext)
  );
  return new Uint8Array(plainBuffer);
}

export interface VaultSetupBundle {
  config: {
    kdf_salt: string;
    kdf_iterations: number;
    encrypted_vault_key: string;
    vault_key_iv: string;
    recovery_encrypted_vault_key: string;
    recovery_key_iv: string;
  };
  recoveryKeyFormatted: string;
  vaultKey: CryptoKey;
}

export async function createVaultSetupBundle(
  masterPassword: string,
  iterations = VAULT_KDF_ITERATIONS
): Promise<VaultSetupBundle> {
  const rawVaultKey = randomBytes(VAULT_KEY_BYTES);
  const salt = randomBytes(VAULT_SALT_BYTES);
  const { bytes: recoveryBytes, formatted: recoveryKeyFormatted } =
    generateRecoveryKey();

  try {
    const masterKey = await deriveMasterKey(masterPassword, salt, iterations);
    const recoveryKey = await importAesGcmKey(recoveryBytes);

    const wrappedByMaster = await encryptRawWithKey(masterKey, rawVaultKey);
    const wrappedByRecovery = await encryptRawWithKey(recoveryKey, rawVaultKey);
    const vaultKey = await importVaultKeyNonExtractable(rawVaultKey);

    return {
      config: {
        kdf_salt: bytesToBase64(salt),
        kdf_iterations: iterations,
        encrypted_vault_key: wrappedByMaster.ciphertext,
        vault_key_iv: wrappedByMaster.iv,
        recovery_encrypted_vault_key: wrappedByRecovery.ciphertext,
        recovery_key_iv: wrappedByRecovery.iv,
      },
      recoveryKeyFormatted,
      vaultKey,
    };
  } finally {
    wipeBytes(rawVaultKey);
    wipeBytes(recoveryBytes);
  }
}

export type VaultConfigKeys = Pick<
  VaultConfigDTO,
  | "kdf_salt"
  | "kdf_iterations"
  | "encrypted_vault_key"
  | "vault_key_iv"
  | "recovery_encrypted_vault_key"
  | "recovery_key_iv"
>;

export async function unlockVaultKey(
  masterPassword: string,
  config: Pick<
    VaultConfigKeys,
    "kdf_salt" | "kdf_iterations" | "encrypted_vault_key" | "vault_key_iv"
  >
): Promise<CryptoKey> {
  const salt = base64ToBytes(config.kdf_salt);
  const masterKey = await deriveMasterKey(
    masterPassword,
    salt,
    config.kdf_iterations
  );
  const rawVaultKey = await decryptRawWithKey(
    masterKey,
    config.encrypted_vault_key,
    config.vault_key_iv
  );
  try {
    return await importVaultKeyNonExtractable(rawVaultKey);
  } finally {
    wipeBytes(rawVaultKey);
  }
}

export async function rewrapVaultKeyWithNewMaster(
  currentPassword: string,
  newPassword: string,
  config: Pick<
    VaultConfigKeys,
    "kdf_salt" | "kdf_iterations" | "encrypted_vault_key" | "vault_key_iv"
  >,
  iterations = VAULT_KDF_ITERATIONS
): Promise<{
  kdf_salt: string;
  kdf_iterations: number;
  encrypted_vault_key: string;
  vault_key_iv: string;
}> {
  const currentSalt = base64ToBytes(config.kdf_salt);
  const currentMasterKey = await deriveMasterKey(
    currentPassword,
    currentSalt,
    config.kdf_iterations
  );
  const rawVaultKey = await decryptRawWithKey(
    currentMasterKey,
    config.encrypted_vault_key,
    config.vault_key_iv
  );

  try {
    const newSalt = randomBytes(VAULT_SALT_BYTES);
    const newMasterKey = await deriveMasterKey(newPassword, newSalt, iterations);
    const wrapped = await encryptRawWithKey(newMasterKey, rawVaultKey);

    return {
      kdf_salt: bytesToBase64(newSalt),
      kdf_iterations: iterations,
      encrypted_vault_key: wrapped.ciphertext,
      vault_key_iv: wrapped.iv,
    };
  } finally {
    wipeBytes(rawVaultKey);
  }
}

export async function recoverVaultWithRecoveryKey(
  recoveryKeyInput: string,
  newPassword: string,
  config: Pick<
    VaultConfigKeys,
    "recovery_encrypted_vault_key" | "recovery_key_iv"
  >,
  iterations = VAULT_KDF_ITERATIONS
): Promise<{
  configUpdate: VaultSetupBundle["config"];
  newRecoveryKeyFormatted: string;
  vaultKey: CryptoKey;
}> {
  const oldRecoveryBytes = parseRecoveryKey(recoveryKeyInput);
  let rawVaultKey: Uint8Array | null = null;
  const { bytes: newRecoveryBytes, formatted: newRecoveryKeyFormatted } =
    generateRecoveryKey();

  try {
    const oldRecoveryKey = await importAesGcmKey(oldRecoveryBytes);
    rawVaultKey = await decryptRawWithKey(
      oldRecoveryKey,
      config.recovery_encrypted_vault_key,
      config.recovery_key_iv
    );

    const newSalt = randomBytes(VAULT_SALT_BYTES);
    const newMasterKey = await deriveMasterKey(newPassword, newSalt, iterations);
    const newRecoveryKey = await importAesGcmKey(newRecoveryBytes);

    const wrappedByMaster = await encryptRawWithKey(newMasterKey, rawVaultKey);
    const wrappedByRecovery = await encryptRawWithKey(
      newRecoveryKey,
      rawVaultKey
    );
    const vaultKey = await importVaultKeyNonExtractable(rawVaultKey);

    return {
      configUpdate: {
        kdf_salt: bytesToBase64(newSalt),
        kdf_iterations: iterations,
        encrypted_vault_key: wrappedByMaster.ciphertext,
        vault_key_iv: wrappedByMaster.iv,
        recovery_encrypted_vault_key: wrappedByRecovery.ciphertext,
        recovery_key_iv: wrappedByRecovery.iv,
      },
      newRecoveryKeyFormatted,
      vaultKey,
    };
  } finally {
    wipeBytes(oldRecoveryBytes);
    wipeBytes(newRecoveryBytes);
    if (rawVaultKey) {
      wipeBytes(rawVaultKey);
    }
  }
}

export async function encryptEntry(
  vaultKey: CryptoKey,
  payload: VaultEntryPayload
): Promise<{ ciphertext: string; iv: string }> {
  const encoded = textEncoder.encode(JSON.stringify(payload));
  try {
    return await encryptRawWithKey(vaultKey, encoded);
  } finally {
    wipeBytes(encoded);
  }
}

export async function decryptEntry(
  vaultKey: CryptoKey,
  ciphertext: string,
  iv: string
): Promise<VaultEntryPayload> {
  const plainBytes = await decryptRawWithKey(vaultKey, ciphertext, iv);
  try {
    const parsed = JSON.parse(textDecoder.decode(plainBytes)) as Partial<VaultEntryPayload>;
    return {
      title: typeof parsed.title === "string" ? parsed.title : "Untitled",
      url: typeof parsed.url === "string" ? parsed.url : "",
      username: typeof parsed.username === "string" ? parsed.username : "",
      password: typeof parsed.password === "string" ? parsed.password : "",
      notes: typeof parsed.notes === "string" ? parsed.notes : "",
      category:
        typeof parsed.category === "string" && parsed.category.trim()
          ? parsed.category
          : "General",
    };
  } finally {
    wipeBytes(plainBytes);
  }
}

export async function reencryptBackupEntries(
  backup: VaultBackupFile,
  targetVaultKey: CryptoKey,
  unlockCredential?:
    | { type: "master"; password: string }
    | { type: "recovery"; recoveryKey: string }
): Promise<Array<{ ciphertext: string; iv: string }>> {
  let sourceKey: CryptoKey = targetVaultKey;

  if (unlockCredential) {
    if (unlockCredential.type === "master") {
      sourceKey = await unlockVaultKey(unlockCredential.password, backup.config);
    } else {
      const recoveryBytes = parseRecoveryKey(unlockCredential.recoveryKey);
      try {
        const recoveryKey = await importAesGcmKey(recoveryBytes);
        const rawVaultKey = await decryptRawWithKey(
          recoveryKey,
          backup.config.recovery_encrypted_vault_key,
          backup.config.recovery_key_iv
        );
        try {
          sourceKey = await importVaultKeyNonExtractable(rawVaultKey);
        } finally {
          wipeBytes(rawVaultKey);
        }
      } finally {
        wipeBytes(recoveryBytes);
      }
    }
  }

  const output: Array<{ ciphertext: string; iv: string }> = [];
  for (const item of backup.entries) {
    const payload = await decryptEntry(sourceKey, item.ciphertext, item.iv);
    const reencrypted = await encryptEntry(targetVaultKey, payload);
    output.push(reencrypted);
  }
  return output;
}

export interface PasswordGeneratorOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  digits: boolean;
  symbols: boolean;
}

const UPPERCASE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const LOWERCASE_CHARS = "abcdefghijkmnopqrstuvwxyz";
const DIGIT_CHARS = "23456789";
const SYMBOL_CHARS = "!@#$%^&*()-_=+[]{}";

function randomIntUnbiased(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  const cryptoApi = getCrypto();
  const maxValid = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
  const buf = new Uint32Array(1);
  while (true) {
    cryptoApi.getRandomValues(buf);
    if (buf[0] < maxValid) {
      return buf[0] % maxExclusive;
    }
  }
}

export function generateStrongPassword(
  options: PasswordGeneratorOptions
): string {
  const sets: string[] = [];
  if (options.uppercase) sets.push(UPPERCASE_CHARS);
  if (options.lowercase) sets.push(LOWERCASE_CHARS);
  if (options.digits) sets.push(DIGIT_CHARS);
  if (options.symbols) sets.push(SYMBOL_CHARS);

  if (sets.length === 0) {
    sets.push(LOWERCASE_CHARS, DIGIT_CHARS);
  }

  const targetLength = Math.max(sets.length, Math.min(128, Math.floor(options.length)));
  const combined = sets.join("");
  const chars: string[] = [];

  for (const set of sets) {
    chars.push(set[randomIntUnbiased(set.length)]);
  }
  while (chars.length < targetLength) {
    chars.push(combined[randomIntUnbiased(combined.length)]);
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomIntUnbiased(i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join("");
}
