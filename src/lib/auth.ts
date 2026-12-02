import { createServerSupabaseClient } from "@/lib/supabase/server";

export class UnauthorizedError extends Error {
  constructor(message = "Unauthorized admin access") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export type MfaRequiredCode = "MFA_ENROLL_REQUIRED" | "MFA_VERIFY_REQUIRED";

export class MfaRequiredError extends Error {
  readonly code: MfaRequiredCode;

  constructor(code: MfaRequiredCode, message?: string) {
    super(
      message ??
        (code === "MFA_ENROLL_REQUIRED"
          ? "Admin 2FA enrollment is required before accessing the vault."
          : "TOTP 2FA verification is required for vault access.")
    );
    this.name = "MfaRequiredError";
    this.code = code;
  }
}

export interface AdminMfaStatus {
  currentLevel: string | null;
  nextLevel: string | null;
  hasVerifiedTotp: boolean;
  factorId: string | null;
}

export function isAdminEmail(email?: string | null): boolean {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!adminEmail || !email) {
    return false;
  }
  return email.trim().toLowerCase() === adminEmail;
}

export async function requireAdmin() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user || !isAdminEmail(user.email)) {
    throw new UnauthorizedError();
  }

  return { supabase, user };
}

export async function getAdminMfaStatus(
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>
): Promise<AdminMfaStatus> {
  const [aalResult, factorsResult] = await Promise.all([
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    supabase.auth.mfa.listFactors(),
  ]);

  const verifiedTotp =
    factorsResult.data?.totp?.find((f) => f.status === "verified") ?? null;

  return {
    currentLevel: aalResult.data?.currentLevel ?? null,
    nextLevel: aalResult.data?.nextLevel ?? null,
    hasVerifiedTotp: Boolean(verifiedTotp),
    factorId: verifiedTotp?.id ?? null,
  };
}

export async function requireAdminWithMfa() {
  const { supabase, user } = await requireAdmin();
  const mfa = await getAdminMfaStatus(supabase);

  if (!mfa.hasVerifiedTotp) {
    throw new MfaRequiredError("MFA_ENROLL_REQUIRED");
  }
  if (mfa.currentLevel !== "aal2") {
    throw new MfaRequiredError("MFA_VERIFY_REQUIRED");
  }

  return { supabase, user, mfa };
}
