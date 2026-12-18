import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { BrandMark } from "@/components/brand/brand-mark";
import { buttonStyles } from "@/components/ui/button-styles";

export function CtaBanner({
  title = "Ready to put your capital to work?",
  description = "Open an account to access investment plans, multi-rail deposits, gift card exchange and withdrawals — all in one place, with every movement recorded.",
  primaryLabel = "Create an account",
  primaryHref = "/register",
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
    <section className="relative overflow-hidden bg-[#f7f3ec] py-24 sm:py-28 lg:py-36">
      <div aria-hidden className="absolute inset-0">
        <div className="absolute left-1/2 top-1/2 h-[620px] w-[980px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(201,162,39,0.16),transparent_62%)] blur-[90px]" />
      </div>

      <div className="relative mx-auto grid max-w-[1200px] items-center gap-14 px-5 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20 lg:px-8">
        <div>
          <p className="inline-flex items-center gap-2.5 rounded-full border border-gold/35 bg-white/60 px-4 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-gold-deep">
            <span className="size-1.5 rotate-45 bg-gold" aria-hidden />
            Start today
          </p>

          <h2 className="mt-7 max-w-[18ch] font-display text-[36px] font-medium leading-[1.05] tracking-[-0.015em] text-ink text-balance sm:text-[48px] lg:text-[58px]">
            {title}
          </h2>

          <p className="mt-6 max-w-[52ch] text-[15.5px] leading-relaxed text-muted">
            {description}
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link
              href={primaryHref}
              className={buttonStyles({
                variant: "primary",
                size: "lg",
                className: "!h-[52px] !rounded-full !px-8 !text-[15px]",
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

        {/* The house mark, drawn large — no invented figures on this panel. */}
        <div className="relative mx-auto aspect-square w-full max-w-[420px]">
          <svg viewBox="0 0 400 400" className="size-full" aria-hidden>
            <defs>
              <radialGradient id="lp-cta-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#c9a227" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#c9a227" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="200" cy="200" r="185" fill="url(#lp-cta-glow)" />
            <g fill="none" stroke="#c9a227" strokeOpacity="0.35" strokeWidth="1.5">
              <circle cx="200" cy="200" r="168" />
              <circle cx="200" cy="200" r="140" strokeDasharray="2 9" />
            </g>
            <g
              fill="none"
              stroke="#c9a227"
              strokeWidth="3"
              strokeLinecap="butt"
              transform="translate(68 68) scale(4.12)"
            >
              <circle cx="32" cy="32" r="26" />
              <path d="M23 14V50" />
              <path d="M23 14H32A8.5 8.5 0 0 1 32 31.5" />
              <path d="M23 31.5H40.5" />
              <path d="M23 40.75H40.5" />
              <path d="M23 50H40.5" />
            </g>
          </svg>

          <div className="absolute inset-x-0 bottom-2 flex justify-center">
            <span className="rounded-full border border-gold/30 bg-white/80 px-5 py-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-gold-deep backdrop-blur">
              Premium Crown Elite
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
