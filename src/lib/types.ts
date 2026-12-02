export type ProjectCategory = string;

export type ProjectStatus = "draft" | "published";

export interface Project {
  id: string;
  title: string;
  slug: string;
  category: ProjectCategory;
  year: number;
  summary: string;
  case_study: string;
  thumbnail_url: string | null;
  images: string[];
  tech_tags: string[];
  live_url: string | null;
  repo_url: string | null;
  status: ProjectStatus;
  sort_order: number;
  featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface ActionResult<T = void> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface VaultConfigDTO {
  id: string;
  kdf_salt: string;
  kdf_iterations: number;
  encrypted_vault_key: string;
  vault_key_iv: string;
  recovery_encrypted_vault_key: string;
  recovery_key_iv: string;
  updated_at: string;
}

export interface VaultEntryDTO {
  id: string;
  ciphertext: string;
  iv: string;
  created_at: string;
  updated_at: string;
}

export interface VaultEntryPayload {
  title: string;
  url: string;
  username: string;
  password: string;
  notes: string;
  category: string;
}

export interface VaultDecryptedEntry {
  id: string;
  payload: VaultEntryPayload;
  created_at: string;
  updated_at: string;
}

export interface VaultBackupFile {
  version: 1;
  exported_at: string;
  config: Omit<VaultConfigDTO, "id" | "updated_at">;
  entries: Array<{
    ciphertext: string;
    iv: string;
  }>;
}
