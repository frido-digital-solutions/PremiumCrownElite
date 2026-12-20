"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Activity,
  Bell,
  Building2,
  Coins,
  FileText,
  Gift,
  KeyRound,
  Landmark,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Mail,
  Menu,
  PieChart,
  Settings,
  TrendingUp,
  UserCog,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export const ADMIN_NAV: {
  group: string;
  items: { href: string; label: string; icon: typeof LayoutDashboard; exact?: boolean }[];
}[] = [
  {
    group: "Overview",
    items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true }],
  },
  {
    group: "Users",
    items: [
      { href: "/admin/users", label: "All users", icon: Users },
      { href: "/admin/referral-codes", label: "Referral codes", icon: KeyRound },
    ],
  },
  {
    group: "Financial operations",
    items: [
      { href: "/admin/deposits", label: "Deposits", icon: Landmark },
      { href: "/admin/gift-cards", label: "Gift card exchanges", icon: Gift },
      { href: "/admin/withdrawals", label: "Withdrawals", icon: Wallet },
      { href: "/admin/transactions", label: "Transactions", icon: Coins },
      { href: "/admin/adjustments", label: "Account adjustments", icon: FileText },
    ],
  },
  {
    group: "Investments",
    items: [
      { href: "/admin/plans", label: "Investment plans", icon: PieChart },
      { href: "/admin/markets", label: "Market assets", icon: Coins },
      { href: "/admin/investments", label: "Investments", icon: TrendingUp },
    ],
  },
  {
    group: "Customer support",
    items: [{ href: "/admin/support", label: "Support tickets", icon: LifeBuoy }],
  },
  {
    group: "Platform management",
    items: [
      { href: "/admin/content", label: "Website content", icon: Building2 },
    ],
  },
  {
    group: "Communication",
    items: [
      { href: "/admin/emails", label: "Email templates & logs", icon: Mail },
      { href: "/admin/announcements", label: "Announcements", icon: Bell },
    ],
  },
  {
    group: "System",
    items: [
      { href: "/admin/settings", label: "Platform settings", icon: Settings },
      { href: "/admin/admins", label: "Administrators & roles", icon: UserCog },
      { href: "/admin/reports", label: "Reports", icon: Activity },
      { href: "/admin/logs", label: "Activity logs", icon: FileText },
    ],
  },
];

export function AdminSidebar({
  admin,
  logoutAction,
  pendingCounts,
}: {
  admin: { name: string; email: string; role?: string | null };
  logoutAction: () => Promise<void>;
  pendingCounts?: Record<string, number>;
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
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Admin">
      {ADMIN_NAV.map((section) => (
        <div key={section.group}>
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-600">
            {section.group}
          </p>
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href, item.exact);
              const count = pendingCounts?.[item.href];

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-3 py-2 text-[12.5px] font-medium transition-colors",
                      active
                        ? "bg-white/10 text-white"
                        : "text-slate-400 hover:bg-white/5 hover:text-white",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-4 shrink-0",
                        active ? "text-brand" : "text-slate-500",
                      )}
                      aria-hidden
                    />
                    <span className="flex-1 truncate">{item.label}</span>
                    {count ? (
                      <span className="rounded-full bg-brand px-1.5 py-0.5 text-[10px] font-semibold text-ink tabular">
                        {count > 99 ? "99+" : count}
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const identity = (
    <div className="border-t border-white/10 p-3">
      <div className="flex items-center gap-3 rounded-lg px-2 py-2">
        <Avatar name={admin.name || admin.email} size="sm" className="ring-1 ring-white/10" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12.5px] font-medium text-white">
            {admin.name}
          </p>
          <p className="truncate text-[10.5px] text-slate-500">{admin.email}</p>
        </div>
      </div>
      <form action={logoutAction}>
        <button
          type="submit"
          className="mt-1 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[12.5px] font-medium text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
        >
          <LogOut className="size-4 text-slate-500" aria-hidden />
          Sign out
        </button>
      </form>
    </div>
  );

  return (
    <>
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface/95 px-4 backdrop-blur lg:hidden">
        <Link href="/admin" className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-lg bg-ink text-brand">
            <TrendingUp className="size-4" aria-hidden />
          </span>
          <span className="text-[14px] font-semibold tracking-tight text-body">
            Premium Crown Elite
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open navigation"
          className="flex size-9 items-center justify-center rounded-lg text-body transition-colors hover:bg-surface-2"
        >
          <Menu className="size-5" aria-hidden />
        </button>
      </div>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col bg-ink lg:flex">
        <Link
          href="/admin"
          className="flex h-14 shrink-0 items-center gap-2.5 border-b border-white/10 px-4"
        >
          <span className="flex size-7 items-center justify-center rounded-lg bg-brand text-ink">
            <TrendingUp className="size-4" aria-hidden />
          </span>
          <span className="text-[14px] font-semibold tracking-tight text-white">
            Premium Crown Elite
          </span>
        </Link>

        {nav}
        {identity}
      </aside>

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
            <span className="text-[14px] font-semibold tracking-tight text-white">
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

export { KeyRound };
