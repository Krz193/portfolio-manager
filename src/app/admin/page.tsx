import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import type { Project } from "@/lib/types";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  let adminContext;
  try {
    adminContext = await requireAdmin();
  } catch {
    redirect("/login");
  }

  const { supabase, user } = adminContext;

  const { data } = await supabase
    .from("projects")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  const projects = (data ?? []) as Project[];

  return (
    <AdminDashboard
      initialProjects={projects}
      adminEmail={user.email ?? ""}
    />
  );
}
