import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminMfaStatus, requireAdmin } from "@/lib/auth";
import { MfaSettingsPanel } from "@/components/admin/MfaSettingsPanel";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Security (2FA)",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminSecurityPage() {
  let adminContext;
  try {
    adminContext = await requireAdmin();
  } catch {
    redirect("/login");
  }

  const mfaStatus = await getAdminMfaStatus(adminContext.supabase);

  return (
    <MfaSettingsPanel
      adminEmail={adminContext.user.email ?? ""}
      initialStatus={mfaStatus}
    />
  );
}
