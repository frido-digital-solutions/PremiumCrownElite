"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, X } from "lucide-react";
import { buttonStyles } from "@/components/ui/button-styles";
import { BrandLockup } from "@/components/brand/brand-lockup";
import { cn } from "@/lib/utils";

export interface NavPlan {
  slug: string;
  name: string;
  rate: string;
  duration: string;
}

const NAV_LINKS = [
  { href: "/services", label: "Services" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/faq", label: "Learn" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({
  transparent = false,
  plans = [],
}: {
  transparent?: boolean;
  plans?: NavPlan[];
}) {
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

  const overlay = (transparent || pathname === "/") && !scrolled && !menuOpen;

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 w-full transition-[background-color,box-shadow,border-color] duration-300",
          overlay
            ? "border-b border-white/10 bg-[#0b1220]/92 backdrop-blur-xl"
            : "border-b border-black/[0.07] bg-white/92 backdrop-blur-xl",
        )}
      >
        <div className="mx-auto flex h-[74px] max-w-[1200px] items-center justify-between gap-4 px-5 sm:px-6 lg:px-8">
          <BrandLockup tone={overlay ? "light" : "dark"} size={32} href="/" />

          <nav
            className={cn(
              "hidden items-center gap-0.5 rounded-full border p-1.5 lg:flex",
              overlay ? "border-white/12 bg-white/[0.04]" : "border-black/[0.08] bg-[#faf8f4]",
            )}
            aria-label="Primary"
          >
            <div className="group relative">
              <Link
                href="/investment-plans"
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-medium transition-colors",
                  overlay
                    ? "text-slate-200 hover:bg-white/10 hover:text-white"
                    : "text-body hover:bg-white hover:text-ink",
                )}
              >
                Investments
                <ChevronDown
                  className="size-3.5 transition-transform duration-200 group-hover:rotate-180"
                  aria-hidden
                />
              </Link>

              {plans.length ? (
                <div
                  className={cn(
                    "invisible absolute left-1/2 top-full z-50 mt-3 w-[300px] -translate-x-1/2 translate-y-1 opacity-0 transition-all duration-200",
                    "group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100",
                    overlay
                      ? "rounded-2xl border border-white/12 bg-[#111c31] p-2 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)]"
                      : "rounded-2xl border border-black/[0.08] bg-white p-2 shadow-[0_24px_60px_-24px_rgba(11,18,32,0.45)]",
                  )}
                >
                  <p
                    className={cn(
                      "px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[0.2em]",
                      overlay ? "text-slate-400" : "text-muted",
                    )}
                  >
                    Published plans
                  </p>
                  {plans.map((plan) => (
                    <Link
                      key={plan.slug}
                      href={`/investment-plans/${plan.slug}`}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors",
                        overlay
                          ? "text-slate-200 hover:bg-white/10"
                          : "text-body hover:bg-[#f7f3ec]",
                      )}
                    >
                      <span className="text-[13px] font-medium">{plan.name}</span>
                      <span
                        className={cn(
                          "text-[12px] tabular",
                          overlay ? "text-gold-soft" : "text-gold-deep",
                        )}
                      >
                        {plan.rate} · {plan.duration}
                      </span>
                    </Link>
                  ))}
                  <Link
                    href="/investment-plans"
                    className={cn(
                      "mt-1 block rounded-xl px-3 py-2.5 text-[12.5px] font-medium transition-colors",
                      overlay
                        ? "text-gold-soft hover:bg-white/10"
                        : "text-gold-deep hover:bg-[#f7f3ec]",
                    )}
                  >
                    See every plan and its terms
                  </Link>
                </div>
              ) : null}
            </div>

            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-full px-4 py-2 text-[13px] font-medium transition-colors",
                  overlay
                    ? "text-slate-200 hover:bg-white/10 hover:text-white"
                    : "text-body hover:bg-white hover:text-ink",
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
            <Link
              href="/login"
              className={cn(
                "rounded-full px-4 py-2 text-[13px] font-medium transition-colors",
                overlay
                  ? "text-slate-300 hover:text-white"
                  : "text-muted hover:text-body",
              )}
            >
              Log in
            </Link>
            <Link
              href="/join"
              className={buttonStyles({
                variant: "primary",
                size: "md",
                className: "!h-10 !rounded-full !px-5",
              })}
            >
              Join by invitation
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            className={cn(
              "flex size-9 items-center justify-center rounded-full transition-colors lg:hidden",
              overlay ? "text-white hover:bg-white/10" : "text-body hover:bg-[#f7f3ec]",
            )}
          >
            <Menu className="size-5" aria-hidden />
          </button>
        </div>
      </header>

      {/* Mobile menu */}
      <div
        className={cn(
          "fixed inset-0 z-50 lg:hidden",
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
            "absolute right-0 top-0 flex h-full w-[300px] max-w-[86vw] flex-col bg-white shadow-panel transition-transform duration-300",
            menuOpen ? "translate-x-0" : "translate-x-full",
          )}
        >
          <div className="flex h-[74px] items-center justify-between border-b border-black/[0.07] px-5">
            <BrandLockup tone="dark" size={28} href={null} />
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
              className="flex size-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-[#f7f3ec] hover:text-body"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto p-4" aria-label="Mobile">
            <Link
              href="/investment-plans"
              onClick={() => setMenuOpen(false)}
              className="block rounded-xl px-3.5 py-3 text-[14px] font-medium text-body transition-colors hover:bg-[#f7f3ec]"
            >
              Investments
            </Link>
            {plans.map((plan) => (
              <Link
                key={plan.slug}
                href={`/investment-plans/${plan.slug}`}
                onClick={() => setMenuOpen(false)}
                className="ml-3.5 block rounded-xl px-3.5 py-2 text-[13px] text-muted transition-colors hover:bg-[#f7f3ec]"
              >
                {plan.name} · {plan.rate}
              </Link>
            ))}
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="block rounded-xl px-3.5 py-3 text-[14px] font-medium text-body transition-colors hover:bg-[#f7f3ec]"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="space-y-2 border-t border-black/[0.07] p-4">
            <Link
              href="/login"
              onClick={() => setMenuOpen(false)}
              className={buttonStyles({
                variant: "secondary",
                size: "md",
                className: "w-full !rounded-full",
              })}
            >
              Sign in
            </Link>
            <Link
              href="/join"
              onClick={() => setMenuOpen(false)}
              className={buttonStyles({
                variant: "primary",
                size: "md",
                className: "w-full !rounded-full",
              })}
            >
              Join by invitation
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
