import Link from "next/link";
import { KeyRound, ShieldCheck, TrendingUp, Wallet } from "lucide-react";
import { APP_NAME } from "@/lib/env";
import { BrandLockup } from "@/components/brand/brand-lockup";
import {
  DEFAULT_ESTABLISHED_YEAR,
  formatYearRange,
  normaliseYear,
} from "@/lib/brand";
import { getPublicSetting } from "@/lib/services/settings";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const establishedRaw = await getPublicSetting<number>(
    "company_established_year",
    DEFAULT_ESTABLISHED_YEAR,
  );
  const yearRange = formatYearRange(normaliseYear(establishedRaw));

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-ink lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="surface-grid absolute inset-0 opacity-[0.18]" aria-hidden />
        <div
          className="absolute -right-24 top-1/4 size-[420px] rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--vc-gold), transparent 65%)" }}
          aria-hidden
        />

        <div className="relative z-10">
          <BrandLockup tone="light" showTagline />
        </div>

        <div className="relative z-10 max-w-md">
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-4 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-gold-soft">
            <KeyRound className="size-3.5" aria-hidden />
            Invitation only
          </p>
          <h2 className="font-display text-[34px] leading-[1.18] font-light tracking-tight text-white">
            One account for every part of your financial life.
          </h2>
          <p className="mt-4 text-[14px] leading-relaxed text-slate-400">
            Membership is by referral invitation. Once invited, you get
            investment products with published terms, multi-rail deposits, and a
            ledger that shows exactly where your money sits.
          </p>

          <ul className="mt-9 space-y-4">
            {[
              {
                icon: <TrendingUp className="size-4" aria-hidden />,
                title: "Documented investment terms",
                body: "Duration and applicable return published before you commit.",
              },
              {
                icon: <Wallet className="size-4" aria-hidden />,
                title: "Multi-rail funding",
                body: "Bank transfer, cryptocurrency and gift card exchange in one account.",
              },
              {
                icon: <ShieldCheck className="size-4" aria-hidden />,
                title: "Verified before credited",
                body: "Every credit follows a verification step and creates a transaction record.",
              },
            ].map((item) => (
              <li key={item.title} className="flex gap-3.5">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/8 text-gold-soft">
                  {item.icon}
                </span>
                <div>
                  <p className="text-[13.5px] font-medium text-white">{item.title}</p>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-slate-400">
                    {item.body}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-[12px] text-slate-500">
          © {yearRange} {APP_NAME}. All rights reserved.
        </p>
      </aside>

      {/* Form panel */}
      <div className="flex flex-col bg-surface">
        <header className="flex items-center justify-between px-5 py-5 lg:hidden">
          <BrandLockup tone="dark" size={30} />
          <Link
            href="/"
            className="text-[13px] font-medium text-muted transition-colors hover:text-body"
          >
            Back to site
          </Link>
        </header>

        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-[420px] animate-fade-up">{children}</div>
        </div>

        <footer className="px-5 py-6 text-center text-[12px] text-muted lg:hidden">
          © {yearRange} {APP_NAME}
        </footer>
      </div>
    </div>
  );
}
