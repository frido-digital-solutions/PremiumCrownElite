import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { buttonStyles } from "@/components/ui/button-styles";

export function CtaBanner({
  title = "Ready to put your capital to work?",
  description = "Premium Crown Elite is invitation only. Use the referral code and account ID from your invitation email to open your account, then access investment plans, multi-rail deposits, gift card exchange and withdrawals in one place.",
  primaryLabel = "Join with a referral code",
  primaryHref = "/join",
  secondaryLabel = "Talk to our team",
  secondaryHref = "/contact",
}: {
  title?: string;
  description?: string;
  primaryLabel?: string;
  primaryHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
}) {
  return (
    <section className="relative isolate overflow-hidden bg-[#f4ede4] pb-0 pt-24 sm:pt-28 lg:pt-32">
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-[-10%] h-[620px] w-[980px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(201,162,39,0.2),transparent_62%)] blur-[90px]" />
        <div className="surface-grid absolute inset-0 opacity-[0.35]" />
        <svg
          viewBox="0 0 1440 520"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-[420px] w-full text-gold/25"
          fill="none"
        >
          <path
            d="M-40 380C220 250 460 460 740 360C1010 264 1180 140 1500 220"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M-40 420C240 300 480 500 760 400C1030 304 1200 190 1500 270"
            stroke="currentColor"
            strokeWidth="1"
          />
        </svg>
      </div>

      <div className="relative mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[760px] text-center">
          <p className="inline-flex items-center gap-2.5 rounded-full border border-gold/35 bg-white/60 px-4 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-gold-deep backdrop-blur">
            <span className="size-1.5 rotate-45 bg-gold" aria-hidden />
            By invitation only
          </p>

          <h2 className="mt-6 font-display text-[38px] font-medium leading-[1.02] tracking-[-0.015em] text-ink text-balance sm:text-[54px] lg:text-[64px]">
            {title}
          </h2>

          <p className="mx-auto mt-5 max-w-[56ch] text-[15.5px] leading-relaxed text-muted">
            {description}
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href={primaryHref}
              className={buttonStyles({
                variant: "primary",
                size: "lg",
                className:
                  "!h-[52px] !rounded-full !bg-ink !px-8 !text-[15px] !text-white hover:!bg-[#16233a]",
              })}
            >
              {primaryLabel}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link
              href={secondaryHref}
              className={buttonStyles({
                variant: "secondary",
                size: "lg",
                className:
                  "!h-[52px] !rounded-full !border-black/10 !bg-white !px-8 !text-[15px]",
              })}
            >
              <MessageCircle className="size-4" aria-hidden />
              {secondaryLabel}
            </Link>
          </div>
        </div>

        {/* Tilted product frame rising from the bottom edge. */}
        <div className="relative mx-auto mt-16 max-w-[900px] [perspective:1500px]">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-16 top-10 h-64 rounded-full bg-[radial-gradient(closest-side,rgba(201,162,39,0.35),transparent)] blur-3xl"
          />
          <div className="lp-tilt relative overflow-hidden rounded-[28px] border border-white/10 bg-[#0b1220] shadow-[0_50px_100px_-40px_rgba(11,18,32,0.75)] sm:rounded-[36px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/services/account-management.jpg"
              alt="Account management dashboard preview"
              loading="lazy"
              className="aspect-[16/8] w-full object-cover"
            />
            <div
              aria-hidden
              className="absolute inset-0 bg-[linear-gradient(180deg,transparent_35%,rgba(244,237,228,0.15)_65%,#f4ede4_100%)]"
            />
            <div className="absolute left-5 top-5 hidden items-center gap-2.5 rounded-full border border-white/15 bg-[#0b1220]/70 px-4 py-2 text-[11px] font-medium text-white backdrop-blur sm:flex">
              <span className="size-1.5 rotate-45 bg-gold" aria-hidden />
              One balance. One ledger.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
