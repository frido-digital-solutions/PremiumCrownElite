import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonStyles } from "@/components/ui/button-styles";

const ASSURANCES = [
  "Verified before credited",
  "Every movement PIN-protected",
  "Full transaction ledger",
  "A named human on support",
];

/**
 * The opening statement.
 *
 * A single deep ground, one gold accent and one idea: capital that is put to
 * work with terms written down. Everything on this band is true of the
 * platform — the assurances are product behaviour, not slogans.
 */
export function Hero({
  eyebrow,
  title,
  subtitle,
  ctaPrimary,
  ctaSecondary,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaPrimary: string;
  ctaSecondary: string;
}) {
  const words = title.trim().split(/\s+/);
  const accentFrom = Math.max(words.length - 3, 0);

  return (
    <section className="relative isolate overflow-hidden bg-[#0b1220]">
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_-10%,#17243d_0%,#0b1220_55%,#070c17_100%)]" />
        <div className="absolute left-1/2 top-[-28%] h-[560px] w-[920px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(201,162,39,0.22),transparent_62%)] blur-[90px] animate-[lp-drift_18s_ease-in-out_infinite]" />
        <div className="absolute bottom-[-24%] right-[-8%] h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(58,108,190,0.22),transparent_65%)] blur-[110px] animate-[lp-drift_24s_ease-in-out_infinite_reverse]" />
        <div className="surface-grid absolute inset-0 opacity-[0.05]" />
        <div className="lp-grain absolute inset-0 opacity-[0.045] mix-blend-overlay" />
      </div>

      <div className="relative mx-auto flex min-h-[600px] max-w-[1200px] flex-col items-center justify-center px-5 py-24 text-center sm:px-6 lg:min-h-[740px] lg:px-8 lg:py-28">
        <p className="inline-flex items-center gap-2.5 rounded-full border border-gold/30 bg-white/[0.03] px-4 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.26em] text-gold-soft backdrop-blur">
          <span className="size-1.5 rotate-45 bg-gold" aria-hidden />
          {eyebrow}
        </p>

        <h1 className="mt-8 max-w-[16ch] font-display text-[42px] font-medium leading-[1.02] tracking-[-0.02em] text-white text-balance sm:text-[60px] lg:text-[74px]">
          {words.map((word, index) => (
            <span
              key={index}
              className={index >= accentFrom ? "italic text-gold-soft" : undefined}
            >
              {word}
              {index < words.length - 1 ? " " : ""}
            </span>
          ))}
        </h1>

        <p className="mt-7 max-w-[62ch] text-[16px] leading-relaxed text-slate-300 text-pretty sm:text-[17px]">
          {subtitle}
        </p>

        <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row">
          <Link
            href="/register"
            className={buttonStyles({
              variant: "primary",
              size: "lg",
              className: "!h-[52px] !rounded-full !px-8 !text-[15px]",
            })}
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
                "!h-[52px] !rounded-full !border-white/25 !bg-white/[0.04] !px-8 !text-[15px] !text-white backdrop-blur hover:!bg-white/10",
            })}
          >
            {ctaSecondary}
          </Link>
        </div>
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
