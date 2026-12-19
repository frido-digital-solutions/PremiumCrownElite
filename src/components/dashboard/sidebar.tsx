"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeftRight,
  Bell,
  Gift,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Settings,
  TrendingUp,
  User,
  Wallet,
  X,
} from "lucide-react";
import { buttonStyles } from "@/components/ui/button-styles";
import { Avatar } from "@/components/ui/avatar";
import { BrandMark } from "@/components/brand/brand-mark";
import { NotificationBell } from "@/components/dashboard/notification-bell";
import { cn } from "@/lib/utils";
import type { Notification } from "@/lib/types";

export const DASHBOARD_NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/deposit", label: "Deposit", icon: Wallet },
  { href: "/dashboard/gift-cards", label: "Gift Cards", icon: Gift },
  { href: "/dashboard/investments", label: "Investments", icon: TrendingUp },
  { href: "/dashboard/withdraw", label: "Withdraw", icon: ArrowLeftRight },
  { href: "/dashboard/transactions", label: "Transactions", icon: LifeBuoy },
  { href: "/dashboard/support", label: "Support", icon: LifeBuoy },
  { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
  { href: "/dashboard/profile", label: "Profile", icon: User },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function DashboardSidebar({
  user,
  unreadNotifications = 0,
  notifications = [],
  logoutAction,
}: {
  user: { firstName: string; lastName: string; email: string; avatarUrl?: string | null };
  unreadNotifications?: number;
  notifications?: Notification[];
  logoutAction: () => Promise<void>;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close the drawer when the route changes. Adjusting the state during
  // render keeps the menu in step with the navigation without an extra pass.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  const nav = (
    <nav className="flex-1 space-y-1 px-3" aria-label="Dashboard">
      {DASHBOARD_NAV.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.href, item.exact);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors",
              active
                ? "bg-white/10 text-white"
                : "text-slate-400 hover:bg-white/5 hover:text-white",
            )}
          >
            <Icon
              className={cn("size-[17px]", active ? "text-brand" : "text-slate-500")}
              aria-hidden
            />
            <span className="flex-1">{item.label}</span>
            {item.label === "Notifications" && unreadNotifications > 0 ? (
              <span className="rounded-full bg-brand px-1.5 py-0.5 text-[10.5px] font-semibold text-ink tabular">
                {unreadNotifications > 99 ? "99+" : unreadNotifications}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  const identity = (
    <div className="border-t border-white/10 p-3">
      <div className="flex items-center gap-3 rounded-lg px-2 py-2">
        <Avatar
          name={`${user.firstName} ${user.lastName}`.trim() || user.email}
          src={user.avatarUrl}
          size="sm"
          className="ring-1 ring-white/10"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12.5px] font-medium text-white">
            {user.firstName || user.email.split("@")[0]}
          </p>
          <p className="truncate text-[11px] text-slate-500">{user.email}</p>
        </div>
      </div>
      <form action={logoutAction}>
        <button
          type="submit"
          className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
        >
          <LogOut className="size-[17px] text-slate-500" aria-hidden />
          Sign out
        </button>
      </form>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface/95 px-4 backdrop-blur lg:hidden">
        <Link href="/dashboard" className="flex items-center gap-2">
          <BrandMark size={26} />
          <span className="text-[14px] font-semibold tracking-tight text-body">
            Premium Crown Elite
          </span>
        </Link>
        <div className="flex items-center gap-1">
          <NotificationBell notifications={notifications} unread={unreadNotifications} />
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open navigation"
            className="flex size-9 items-center justify-center rounded-lg text-body transition-colors hover:bg-surface-2"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col bg-ink lg:flex">
        <Link
          href="/dashboard"
          className="flex h-16 shrink-0 items-center gap-2.5 border-b border-white/10 px-5"
        >
          <BrandMark size={30} />
          <span className="text-[15px] font-semibold tracking-tight text-white">
            Premium Crown Elite
          </span>
        </Link>

        {nav}
        {identity}
      </aside>

      {/* Mobile drawer */}
      <div
        className={cn("fixed inset-0 z-50 lg:hidden", open ? "" : "pointer-events-none")}
        aria-hidden={!open}
      >
        <div
          className={cn(
            "absolute inset-0 bg-ink/60 backdrop-blur-sm transition-opacity duration-300",
            open ? "opacity-100" : "opacity-0",
          )}
          onClick={() => setOpen(false)}
        />
        <div
          className={cn(
            "absolute inset-y-0 left-0 flex w-[270px] max-w-[85vw] flex-col bg-ink transition-transform duration-300",
            open ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 px-4">
            <span className="flex items-center gap-2 text-[14px] font-semibold tracking-tight text-white">
              <BrandMark size={24} />
              Premium Crown Elite
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close navigation"
              className="flex size-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
          {nav}
          {identity}
        </div>
      </div>
    </>
  );
}
