"use client";

import Link from "next/link";
import { ExternalLink, KeyRound, LayoutGrid, LogOut, ShieldCheck } from "lucide-react";
import { signOutAction } from "@/app/admin/actions";

interface AdminNavProps {
  adminEmail: string;
  active: "projects" | "vault" | "security";
}

export function AdminNav({ adminEmail, active }: AdminNavProps) {
  const navItems = [
    {
      key: "projects" as const,
      href: "/admin",
      label: "Projects",
      icon: LayoutGrid,
    },
    {
      key: "vault" as const,
      href: "/admin/vault",
      label: "Vault",
      icon: KeyRound,
    },
    {
      key: "security" as const,
      href: "/admin/security",
      label: "Security (2FA)",
      icon: ShieldCheck,
    },
  ];

  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#111110] font-mono text-xs font-medium text-[#FAFAF9]">
              PM
            </span>
            <div>
              <h1 className="text-sm font-semibold tracking-tight">
                Portfolio Manager
              </h1>
              <p className="font-mono text-[11px] text-stone-500">
                {adminEmail}
              </p>
            </div>
          </div>

          <nav aria-label="Admin navigation" className="flex items-center gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = active === item.key;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-xs transition-colors ${
                    isActive
                      ? "bg-[#111110] text-[#FAFAF9]"
                      : "border border-stone-200 bg-[#FAFAF9] text-stone-700 hover:border-stone-400"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-[#FAFAF9] px-3.5 py-1.5 font-mono text-xs text-stone-700 transition-colors hover:border-stone-400"
          >
            <span>Public Site</span>
            <ExternalLink className="h-3 w-3" />
          </Link>

          <form action={signOutAction}>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 font-mono text-xs text-stone-700 transition-colors hover:border-red-300 hover:text-red-600"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
