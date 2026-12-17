import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandMark } from "@/components/brand/brand-mark";
import { buttonStyles } from "@/components/ui/button-styles";

const ASSURANCES = [
  "Verified before credited",
  "Encrypted card details",
  "Full transaction ledger",
  "A named human on support",
];

export function Hero({
  eyebrow,
  title,
  subtitle,
  ctaPrimary,
  ctaSecondary,
  establishedYear,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaPrimary: string;
  ctaSecondary: string;
  establishedYear: number;
}) {
  const words = title.trim().split(/\s+/);
  const accentFrom = Math.max(words.length - 3, 0);

  return (
    <section className="relative overflow-hidden bg-ink">
      <div className="surface-grid absolute inset-0 opacity-[0.07]" aria-hidden />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 70% at 78% 45%, rgb(201 162 39 / 0.16), transparent 70%)",
        }}
        aria-hidden
      />

      <div className="relative mx-auto grid max-w-[1200px] items-center gap-16 px-5 pb-20 pt-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-8 lg:px-8 lg:pb-28 lg:pt-24">
        <div className="animate-fade-up">
          <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-soft">
            <span className="h-px w-10 bg-gold" aria-hidden />
            {eyebrow}
          </p>

          <h1 className="mt-7 max-w-[14ch] font-display text-[48px] font-medium leading-[0.98] tracking-[-0.01em] text-white text-balance sm:text-[64px] lg:text-[76px]">
            {words.map((word, index) => (
              <span
                key={index}
                className={
                  index >= accentFrom ? "italic text-gold-soft" : undefined
                }
              >
                {word}
                {index < words.length - 1 ? " " : ""}
              </span>
            ))}
          </h1>

          <p className="mt-7 max-w-[48ch] text-[16px] leading-relaxed text-slate-400 text-pretty">
            {subtitle}
          </p>

          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/register"
              className={buttonStyles({ variant: "primary", size: "lg" })}
            >
              {ctaPrimary}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link
              href="/investment-plans"
              className={buttonStyles({
                variant: "secondary",
                size: "lg",
                className:
                  "!border-white/20 !bg-transparent !text-white hover:!bg-white/10",
              })}
            >
              {ctaSecondary}
            </Link>
          </div>
        </div>

        <Seal establishedYear={establishedYear} />
      </div>

      <div className="relative border-t border-white/10">
        <ul className="mx-auto grid max-w-[1200px] grid-cols-2 px-5 sm:px-6 lg:grid-cols-4 lg:px-8">
          {ASSURANCES.map((label) => (
            <li
              key={label}
              className="flex items-center gap-3 border-white/10 py-5 text-[12.5px] text-slate-400 lg:border-l lg:px-6 lg:first:border-l-0 lg:first:pl-0"
            >
              <span className="size-1.5 rotate-45 bg-gold" aria-hidden />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Seal({ establishedYear }: { establishedYear: number }) {
  const ring = "PREMIUM CROWN ELITE \u2022 PRIVATE WEALTH HOUSE \u2022 ";
  return (
    <div
      className="relative mx-auto aspect-square w-full max-w-[420px] animate-fade-up [animation-delay:120ms]"
      role="img"
      aria-label={`Premium Crown Elite seal, established ${establishedYear}`}
    >
      <svg
        viewBox="0 0 400 400"
        className="absolute inset-0 size-full animate-[spin_90s_linear_infinite] motion-reduce:animate-none"
        aria-hidden
      >
        <defs>
          <path id="seal-ring" d="M200 200 m-168 0 a168 168 0 1 1 336 0 a168 168 0 1 1 -336 0" />
        </defs>
        <text
          fill="#E9CD8A"
          fontSize="15"
          fontWeight="600"
          letterSpacing="7.2"
          fontFamily="var(--font-geist-sans), sans-serif"
        >
          <textPath href="#seal-ring">{ring.repeat(1)}</textPath>
        </text>
      </svg>

      <div className="absolute inset-[11%] rounded-full border border-gold/50" aria-hidden />
      <div className="absolute inset-[14%] rounded-full border border-gold/20" aria-hidden />

      <div className="absolute inset-[18%] flex flex-col items-center justify-center rounded-full bg-gradient-to-b from-ink-soft to-ink shadow-[0_0_80px_-10px_rgb(201_162_39/0.35)]">
        <BrandMark size={96} animated />
        <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.4em] text-gold-soft">
          Established
        </p>
        <p className="font-display text-[44px] font-medium leading-none text-white tabular">
          {establishedYear}
        </p>
      </div>
    </div>
  );
}
