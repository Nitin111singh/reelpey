"use client";

import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  ClipboardList,
  Film,
  Instagram,
  LogOut,
  Megaphone,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import SidebarBtn from "@/components/admin/SidebarBtn";
import Modal from "@/components/admin/Modal";

/**
 * Shared admin dashboard layout.
 *
 * Desktop gets a fixed icon rail; phones get a bottom bar instead, because a
 * permanent 72px left rail leaves too little room on a 360px screen.
 *
 * Routes:
 *  /admin/dashboard                            → Campaigns
 *  /admin/dashboard/users                      → Users
 *  /admin/dashboard/campaign-requests          → Requests
 *  /admin/dashboard/instagram-verifications    → Account verifications
 *  /admin/dashboard/settings                   → Settings (view-fetch credentials)
 */
export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { logout } = useAuth();
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);

  const isUsersActive = pathname.startsWith("/admin/dashboard/users");
  const isRequestsActive = pathname.startsWith(
    "/admin/dashboard/campaign-requests"
  );
  const isIgVerificationsActive = pathname.startsWith(
    "/admin/dashboard/instagram-verifications"
  );
  const isSettingsActive = pathname.startsWith("/admin/dashboard/settings");
  const isCampaignsActive =
    !isUsersActive && !isRequestsActive && !isIgVerificationsActive && !isSettingsActive;

  const navItems = [
    {
      icon: Megaphone,
      label: "Campaigns",
      active: isCampaignsActive,
      href: "/admin/dashboard",
    },
    {
      icon: Users,
      label: "Users",
      active: isUsersActive,
      href: "/admin/dashboard/users",
    },
    {
      icon: ClipboardList,
      label: "Requests",
      active: isRequestsActive,
      href: "/admin/dashboard/campaign-requests",
    },
    {
      icon: Instagram,
      label: "Account Verifications",
      active: isIgVerificationsActive,
      href: "/admin/dashboard/instagram-verifications",
    },
    {
      icon: Settings,
      label: "Settings",
      active: isSettingsActive,
      href: "/admin/dashboard/settings",
    },
  ];

  return (
    <div className="flex h-dvh overflow-hidden bg-surface-0 text-white">
      {/* ── Sidebar rail (md and up) ── */}
      <aside className="z-20 hidden w-[72px] shrink-0 flex-col items-center overflow-y-auto border-r border-line bg-surface-1 py-6 md:flex">
        <Link href="/" className="mb-8" aria-label="Reelpey home">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-accent">
            <Film className="h-5 w-5 text-white" aria-hidden="true" />
          </span>
        </Link>

        <nav aria-label="Admin" className="flex w-full flex-1 flex-col items-center gap-3">
          {navItems.map(({ icon, label, active, href }) => (
            <SidebarBtn
              key={label}
              icon={icon}
              label={label}
              active={active}
              onClick={() => router.push(href)}
            />
          ))}
        </nav>

        <div className="flex flex-col items-center gap-3 pt-4">
          <span
            title="Signed in as admin"
            className="rounded-md border border-brand/20 bg-brand/10 px-2 py-1"
          >
            <ShieldCheck className="h-4 w-4 text-brand-soft" aria-hidden="true" />
          </span>
          <button
            type="button"
            onClick={() => setIsLogoutOpen(true)}
            aria-label="Log out"
            title="Log out"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-line-strong text-text-secondary transition-all hover:border-danger/40 hover:bg-danger/10 hover:text-danger"
          >
            <LogOut className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </aside>

      {/* ── Main content (child routes) ── */}
      <main className="flex-1 overflow-y-auto pb-16 md:pb-0">{children}</main>

      {/* ── Bottom bar (below md) ── */}
      <nav
        aria-label="Admin"
        className="safe-area-bottom fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-surface-1/95 backdrop-blur-xl md:hidden"
      >
        {navItems.map(({ icon: Icon, label, active, href }) => (
          <button
            key={label}
            type="button"
            onClick={() => router.push(href)}
            aria-current={active ? "page" : undefined}
            className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-2 transition-colors ${
              active ? "text-brand-soft" : "text-text-tertiary"
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            {/* Truncated so the labels always fit a 320px screen. */}
            <span className="max-w-full truncate px-1 text-[10px] font-medium">
              {label === "Account Verifications" ? "Verify" : label}
            </span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => setIsLogoutOpen(true)}
          className="flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-text-tertiary transition-colors hover:text-danger"
        >
          <LogOut className="h-5 w-5" aria-hidden="true" />
          <span className="text-[10px] font-medium">Log out</span>
        </button>
      </nav>

      {/* ── Logout confirm modal ── */}
      {isLogoutOpen && (
        <Modal onClose={() => setIsLogoutOpen(false)} title="Confirm logout">
          <p className="mb-6 text-sm text-text-secondary">
            Are you sure you want to log out of the admin panel?
          </p>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsLogoutOpen(false)}
              className="h-10 rounded-lg bg-white/5 px-4 text-sm font-medium text-text-secondary transition-colors hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => logout()}
              className="h-10 rounded-lg bg-danger px-4 text-sm font-semibold text-white shadow-lg shadow-danger/25 transition-all hover:brightness-110"
            >
              Log out
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
