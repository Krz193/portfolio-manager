import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminMfaStatus, requireAdmin } from "@/lib/auth";
import { VaultWorkspace } from "@/components/admin/vault/VaultWorkspace";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Password Vault",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminVaultPage() {
  let adminContext;
  try {
    adminContext = await requireAdmin();
  } catch {
    redirect("/login");
  }

  const mfaStatus = await getAdminMfaStatus(adminContext.supabase);

  return (
    <VaultWorkspace
      adminEmail={adminContext.user.email ?? ""}
      initialMfaStatus={mfaStatus}
    />
  );
}
