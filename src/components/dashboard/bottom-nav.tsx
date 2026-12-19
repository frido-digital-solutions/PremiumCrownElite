"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeftRight, Gift, LayoutDashboard, LifeBuoy, TrendingUp, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/deposit", label: "Deposit", icon: Wallet },
  { href: "/dashboard/gift-cards", label: "Gift cards", icon: Gift },
  { href: "/dashboard/investments", label: "Invest", icon: TrendingUp },
  { href: "/dashboard/withdraw", label: "Withdraw", icon: ArrowLeftRight },
  { href: "/dashboard/support", label: "Support", icon: LifeBuoy },
] as const;

/** App-style bottom navigation on phones and small tablets. */
export function DashboardBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Quick navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-12px_rgb(15_23_42/0.18)] backdrop-blur lg:hidden"
    >
      <ul className="mx-auto grid h-[62px] max-w-lg grid-cols-6 px-1">
        {TABS.map((tab) => {
          const active =
            tab.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          const Icon = tab.icon;
          return (
            <li key={tab.href} className="flex">
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                  active ? "text-brand-strong" : "text-muted hover:text-body",
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-11 items-center justify-center rounded-full transition-colors",
                    active ? "bg-brand-soft text-brand-strong" : "bg-transparent",
                  )}
                >
                  <Icon className="size-[18px]" strokeWidth={active ? 2.2 : 1.9} aria-hidden />
                </span>
                <span
                  className={cn(
                    "max-w-full truncate text-[10px] leading-none",
                    active ? "font-semibold" : "font-medium",
                  )}
                >
                  {tab.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
