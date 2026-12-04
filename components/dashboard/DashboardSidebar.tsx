"use client";

import Link from "next/link";
import {
  Film,
  Compass,
  FileVideo,
  Wallet,
  User,
  LogOut,
  Settings,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import type { Tab } from "@/components/dashboard/types";

interface DashboardSidebarProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
  onLogout: () => void;
}

/* ── Desktop sidebar icon ── */
function SidebarIcon({
  icon: Icon,
  isActive,
  onClick,
}: {
  icon: LucideIcon;
  isActive: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative w-10 h-10 flex items-center justify-center rounded-xl transition-all ${
        isActive
          ? "bg-brand text-white"
          : "text-text-tertiary hover:text-white hover:bg-white/5"
      }`}
    >
      <Icon className="w-5 h-5" />
      {isActive && (
        <div className="absolute -right-5 top-1/2 -translate-y-1/2 w-1 h-6 bg-brand rounded-l-full" />
      )}
    </button>
  );
}

/* ── Mobile bottom nav item ── */
function BottomNavItem({
  icon: Icon,
  label,
  isActive,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  isActive: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-2 transition-colors ${
        isActive ? "text-brand-soft" : "text-text-tertiary"
      }`}
    >
      <Icon className="w-5 h-5" />
      <span className="text-[10px] font-medium">{label}</span>
    </button>
  );
}

export default function DashboardSidebar({
  activeTab,
  onTabChange,
  onLogout,
}: DashboardSidebarProps) {
  return (
    <>
      {/* ── Desktop Sidebar (hidden on mobile) ── */}
      <aside className="hidden md:flex w-[72px] bg-surface-1 border-r border-line flex-col items-center py-6 shrink-0 relative z-20">
        <div className="mb-8">
          <Link href="/">
            <div className="w-10 h-10 bg-brand rounded-xl flex items-center justify-center cursor-pointer">
              <Film className="w-5 h-5 text-white" />
            </div>
          </Link>
        </div>

        <nav className="flex-1 flex flex-col gap-4 w-full items-center">
          <SidebarIcon
            icon={Compass}
            isActive={activeTab === "campaigns"}
            onClick={() => onTabChange("campaigns")}
          />
          <SidebarIcon
            icon={FileVideo}
            isActive={activeTab === "submissions"}
            onClick={() => onTabChange("submissions")}
          />
          <SidebarIcon
            icon={Trophy}
            isActive={activeTab === "leaderboard"}
            onClick={() => onTabChange("leaderboard")}
          />
          <SidebarIcon icon={Wallet} isActive={false} />
          <SidebarIcon
            icon={User}
            isActive={activeTab === "profile"}
            onClick={() => onTabChange("profile")}
          />
        </nav>

        <div className="flex flex-col gap-4 items-center">
          <button
            onClick={onLogout}
            className="w-10 h-10 flex items-center justify-center text-text-tertiary hover:text-red-400 hover:bg-white/5 rounded-xl transition-all"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
          <button
            className="w-10 h-10 flex items-center justify-center text-text-tertiary hover:text-white hover:bg-white/5 rounded-xl transition-all"
            title="Settings"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </aside>

      {/* ── Mobile Bottom Navigation (hidden on desktop) ── */}
      {/* z-40, not z-50: modals own z-50 and must never sit under this bar. */}
      <nav
        aria-label="Dashboard"
        className="safe-area-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface-1/95 backdrop-blur-xl md:hidden"
      >
        <div className="flex items-center">
          <BottomNavItem
            icon={Compass}
            label="Campaigns"
            isActive={activeTab === "campaigns"}
            onClick={() => onTabChange("campaigns")}
          />
          <BottomNavItem
            icon={FileVideo}
            label="Submissions"
            isActive={activeTab === "submissions"}
            onClick={() => onTabChange("submissions")}
          />
          <BottomNavItem
            icon={Trophy}
            label="Leaderboard"
            isActive={activeTab === "leaderboard"}
            onClick={() => onTabChange("leaderboard")}
          />
          <BottomNavItem
            icon={User}
            label="Profile"
            isActive={activeTab === "profile"}
            onClick={() => onTabChange("profile")}
          />
          <BottomNavItem
            icon={LogOut}
            label="Logout"
            isActive={false}
            onClick={onLogout}
          />
        </div>
      </nav>
    </>
  );
}
