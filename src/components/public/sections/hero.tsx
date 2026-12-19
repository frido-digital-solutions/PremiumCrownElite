"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Pause, Play } from "lucide-react";
import { buttonStyles } from "@/components/ui/button-styles";
import { cn } from "@/lib/utils";

export interface HeroSlide {
  name: string;
  description: string;
  image: string;
  href: string;
}

const ASSURANCES = [
  "Encrypted transactions",
  "PIN-protected withdrawals",
  "Verified deposit processing",
  "Dedicated client support",
];

const HEADLINES = [
  {
    title: "Put your capital to work, with clarity.",
    subtitle:
      "Investment products with published terms, deposits you can track end to end, and a support desk that answers.",
  },
  {
    title: "Invest with terms you can read first.",
    subtitle:
      "Each plan states its minimum, maximum, duration and return before you subscribe, so you know what to expect.",
  },
  {
    title: "Move money across the rails you already use.",
    subtitle:
      "Bank transfer, card and crypto deposits, each verified and recorded on your account before it is credited.",
  },
  {
    title: "Exchange gift cards at rates shown upfront.",
    subtitle:
      "Choose the card, see the rate before you confirm, and follow the balance as it reaches your account.",
  },
  {
    title: "Manage every account from one dashboard.",
    subtitle:
      "Balances, investments, deposits and withdrawals in one place, protected by your password and PIN.",
  },
  {
    title: "Withdraw to your bank when you choose.",
    subtitle:
      "Submit a request, confirm it with your PIN, and follow each step until the funds reach you.",
  },
];

const SLIDE_MS = 6500;

/**
 * The opening statement.
 *
 * A full-bleed slideshow of our own product renders. Each slide is one of our
 * services, and the headline and subtitle change with it. The slideshow can be
 * paused or stepped.
 */
export function Hero({
  ctaPrimary,
  ctaSecondary,
  slides,
}: {
  ctaPrimary: string;
  ctaSecondary: string;
  slides: HeroSlide[];
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;
  const active = slides[index] ?? slides[0];
  const copy = HEADLINES[index % HEADLINES.length];

  useEffect(() => {
    if (paused || count < 2) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % count);
    }, SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [paused, count]);

  const words = copy.title.trim().split(/\s+/);
  const accentFrom = Math.max(words.length - 3, 0);

  return (
    <section className="relative isolate flex min-h-[calc(100svh-106px)] flex-col overflow-hidden bg-[#070c17] lg:min-h-[760px]">
      {/* Slideshow */}
      <div aria-hidden className="absolute inset-0 -z-10">
        {slides.map((slide, i) => (
          <div
            key={slide.name + i}
            className={cn(
              "absolute inset-0 transition-opacity duration-[1400ms] ease-out",
              i === index ? "opacity-100" : "opacity-0",
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={slide.image}
              alt=""
              className={cn(
                "h-full w-full object-cover",
                i === index && !paused ? "lp-kenburns" : "scale-[1.02]",
              )}
            />
          </div>
        ))}

        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,12,23,0.82)_0%,rgba(7,12,23,0.58)_42%,rgba(7,12,23,0.9)_100%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_0%,rgba(201,162,39,0.14),transparent_58%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(90%_80%_at_50%_50%,transparent_35%,rgba(7,12,23,0.55)_100%)]" />
        <div className="surface-grid absolute inset-0 opacity-[0.04]" />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-[1120px] flex-1 flex-col items-center justify-center px-5 pb-10 pt-20 text-center sm:px-6 lg:px-8 lg:pb-14 lg:pt-24">
        <h1
          key={`title-${index}`}
          className="lp-copy-in max-w-[15ch] font-display text-[46px] font-medium leading-[0.98] tracking-[-0.02em] text-white text-balance sm:text-[66px] lg:text-[84px]"
        >
          {words.map((word, i) => (
            <span
              key={i}
              className={i >= accentFrom ? "italic text-gold-soft" : undefined}
            >
              {word}
              {i < words.length - 1 ? " " : ""}
            </span>
          ))}
        </h1>

        <p
          key={`sub-${index}`}
          className="lp-copy-in mt-6 max-w-[60ch] text-[15.5px] leading-relaxed text-slate-200/90 text-pretty sm:text-[17px]"
        >
          {copy.subtitle}
        </p>

        <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row">
          <Link
            href="/register"
            className={buttonStyles({
              variant: "primary",
              size: "lg",
              className:
                "!h-[54px] !rounded-full !bg-gold !px-8 !text-[15px] !text-ink hover:!bg-gold-soft",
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
                "!h-[54px] !rounded-full !border-white/25 !bg-white/[0.06] !px-8 !text-[15px] !text-white backdrop-blur hover:!bg-white/10",
            })}
          >
            {ctaSecondary}
          </Link>
        </div>

        <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          {ASSURANCES.map((label) => (
            <li
              key={label}
              className="flex items-center gap-2 text-[12px] text-slate-300/85"
            >
              <span className="size-1.5 rotate-45 bg-gold" aria-hidden />
              {label}
            </li>
          ))}
        </ul>
      </div>

      {/* Slideshow controls */}
      {count > 1 && active ? (
        <div className="relative z-10 mx-auto w-full max-w-[1200px] px-5 pb-7 sm:px-6 lg:px-8 lg:pb-9">
          <div className="flex items-center gap-4 rounded-[24px] border border-white/10 bg-white/[0.06] p-4 backdrop-blur-md sm:gap-6 sm:p-5">
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <span className="hidden font-display text-[30px] font-medium leading-none text-gold-soft tabular sm:block">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold tracking-tight text-white sm:text-[14px]">
                  {active.name}
                </p>
                <p className="mt-0.5 hidden truncate text-[12px] text-slate-400 sm:block">
                  {active.description}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {slides.map((slide, i) => (
                <button
                  key={slide.name + i}
                  type="button"
                  aria-label={`Show ${slide.name}`}
                  aria-current={i === index}
                  onClick={() => setIndex(i)}
                  className="group relative h-6 w-6 sm:w-9"
                >
                  <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-white/20 transition-colors group-hover:bg-white/30">
                    {i === index ? (
                      <span
                        key={index}
                        style={{
                          animationPlayState: paused ? "paused" : "running",
                        }}
                        className="lp-progress block h-full bg-gold"
                      />
                    ) : i < index ? (
                      <span className="block h-full bg-gold/50" />
                    ) : null}
                  </span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setPaused((value) => !value)}
              aria-label={paused ? "Play slideshow" : "Pause slideshow"}
              className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-white transition-colors hover:border-gold/50 hover:bg-white/10"
            >
              {paused ? (
                <Play className="size-3.5" aria-hidden />
              ) : (
                <Pause className="size-3.5" aria-hidden />
              )}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
