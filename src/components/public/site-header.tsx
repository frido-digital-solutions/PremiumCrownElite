"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { buttonStyles } from "@/components/ui/button-styles";
import { BrandLockup } from "@/components/brand/brand-lockup";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/services", label: "Services" },
  { href: "/investment-plans", label: "Investment Plans" },
  { href: "/gift-card-exchange", label: "Gift Card Exchange" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({ transparent = false }: { transparent?: boolean }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const overlay =
    (transparent || pathname === "/") && !scrolled && !menuOpen;

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 w-full transition-[background-color,box-shadow,border-color] duration-300",
          // On the home page the bar sits above the hero rather than over it,
          // so it carries its own dark ground. Without it the light wordmark
          // and the menu button disappear against the page background.
          overlay
            ? "border-b border-white/10 bg-ink/85 backdrop-blur-xl"
            : "border-b border-line bg-surface/88 backdrop-blur-xl",
        )}
      >
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-5 sm:px-6 lg:px-8">
          <BrandLockup
            tone={overlay ? "light" : "dark"}
            size={32}
            href="/"
          />

          <nav className="hidden items-center gap-5 xl:flex" aria-label="Primary">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "text-[13px] font-medium transition-colors",
                  overlay
                    ? "text-slate-300 hover:text-white"
                    : "text-muted hover:text-body",
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden shrink-0 items-center gap-2.5 xl:flex">
            <Link
              href="/login"
              className={cn(
                "text-[13px] font-medium transition-colors",
                overlay
                  ? "text-slate-300 hover:text-white"
                  : "text-muted hover:text-body",
              )}
            >
              Login
            </Link>
            <Link
              href="/register"
              className={buttonStyles({
                variant: overlay ? "secondary" : "primary",
                size: "sm",
                className: overlay
                  ? "!border-white/25 !bg-white/10 !text-white backdrop-blur hover:!bg-white/15"
                  : undefined,
              })}
            >
              Create account
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            className={cn(
              "flex size-9 items-center justify-center rounded-lg transition-colors xl:hidden",
              overlay ? "text-white hover:bg-white/10" : "text-body hover:bg-surface-2",
            )}
          >
            <Menu className="size-5" aria-hidden />
          </button>
        </div>
      </header>

      {/* Mobile menu */}
      <div
        className={cn(
          "fixed inset-0 z-50 xl:hidden",
          menuOpen ? "pointer-events-auto" : "pointer-events-none",
        )}
        aria-hidden={!menuOpen}
      >
        <div
          className={cn(
            "absolute inset-0 bg-ink/50 backdrop-blur-sm transition-opacity duration-300",
            menuOpen ? "opacity-100" : "opacity-0",
          )}
          onClick={() => setMenuOpen(false)}
        />
        <div
          className={cn(
            "absolute right-0 top-0 flex h-full w-[300px] max-w-[86vw] flex-col bg-surface shadow-panel transition-transform duration-300",
            menuOpen ? "translate-x-0" : "translate-x-full",
          )}
        >
          <div className="flex h-16 items-center justify-between border-b border-line px-5">
            <BrandLockup tone="dark" size={28} href={null} />
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
              className="flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-body"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto p-3" aria-label="Mobile">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="block rounded-lg px-3.5 py-3 text-[14px] font-medium text-body transition-colors hover:bg-surface-2"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/faq"
              onClick={() => setMenuOpen(false)}
              className="block rounded-lg px-3.5 py-3 text-[14px] font-medium text-body transition-colors hover:bg-surface-2"
            >
              FAQ
            </Link>
          </nav>

          <div className="space-y-2 border-t border-line p-4">
            <Link
              href="/login"
              onClick={() => setMenuOpen(false)}
              className={buttonStyles({ variant: "secondary", size: "md", className: "w-full" })}
            >
              Sign in
            </Link>
            <Link
              href="/register"
              onClick={() => setMenuOpen(false)}
              className={buttonStyles({ variant: "primary", size: "md", className: "w-full" })}
            >
              Create account
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
