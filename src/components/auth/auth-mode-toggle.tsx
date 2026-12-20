"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { KeyRound, LogIn } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Switches between the sign-in page and the invitation-only join page.
 * Both pages sit inside the same auth layout, so the control stays put.
 */
export function AuthModeToggle() {
  const pathname = usePathname();
  const isJoin = pathname.startsWith("/join");

  const options = [
    {
      href: "/login",
      label: "Sign in",
      icon: LogIn,
      active: !isJoin,
    },
    {
      href: "/join",
      label: "Join with a referral code",
      icon: KeyRound,
      active: isJoin,
    },
  ];

  return (
    <nav
      aria-label="Account access"
      className="mb-8 flex rounded-full border border-line bg-surface-2 p-1 shadow-[inset_0_1px_2px_rgba(11,18,32,0.04)]"
    >
      {options.map((option) => {
        const Icon = option.icon;
        return (
          <Link
            key={option.href}
            href={option.href}
            aria-current={option.active ? "page" : undefined}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-center text-[12px] font-semibold transition-all duration-200 sm:text-[12.5px]",
              option.active
                ? "bg-ink text-white shadow-[0_6px_16px_-8px_rgba(11,18,32,0.7)]"
                : "text-muted hover:text-body",
            )}
          >
            <Icon
              className={cn(
                "size-3.5 shrink-0",
                option.active ? "text-gold-soft" : "text-muted",
              )}
              aria-hidden
            />
            {option.label}
          </Link>
        );
      })}
    </nav>
  );
}
