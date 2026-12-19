"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, ArrowDownRight, ArrowUpRight, Scale, SlidersHorizontal, Timer } from "lucide-react";
import { Reveal } from "@/components/public/landing/reveal";
import { Sparkline } from "@/components/market/sparkline";
import {
  SIM_INSTRUMENTS,
  formatPrice,
  useMarketFeed,
} from "@/lib/market/sim";
import { cn } from "@/lib/utils";

const HIGHLIGHTS = [
  {
    icon: SlidersHorizontal,
    title: "Flexible position sizes",
    text: "Start from the minimum on each market asset and scale up to the published maximum. You choose the size and the holding period.",
  },
  {
    icon: Scale,
    title: "Clear market access",
    text: "No hidden markups are added on top of the return band you see. The band and the guaranteed minimum stay the same from quote to settlement.",
  },
  {
    icon: Timer,
    title: "Automatic settlement",
    text: "Live charts track each open position. At maturity the position closes and the settled amount is credited to your balance.",
  },
];

const BOARD = SIM_INSTRUMENTS.slice(0, 8);

/**
 * Pricing clarity band with an animated market board: some assets rise while
 * others fall, so visitors see market movement in real time.
 */
export function SpreadsBand() {
  const { quotes } = useMarketFeed(BOARD, 1500);
  const tape = useMemo(() => SIM_INSTRUMENTS.slice(0, 12), []);
  const tapeQuotes = useMarketFeed(tape, 1800).quotes;

  return (
    <section className="relative isolate overflow-hidden bg-[#0b1220] py-20 text-white sm:py-24 lg:py-28">
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="absolute right-[-10%] top-[-20%] h-[460px] w-[720px] rounded-full bg-[radial-gradient(circle,rgba(201,162,39,0.14),transparent_65%)] blur-[80px]" />
        <div className="surface-grid absolute inset-0 opacity-[0.04]" />
      </div>

      <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
          <Reveal>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-gold-soft">
              <span className="size-1.5 rotate-45 bg-gold" aria-hidden />
              Pricing
            </p>
            <h2 className="mt-6 font-display text-[34px] font-medium leading-[1.05] tracking-[-0.015em] text-balance sm:text-[46px] lg:text-[54px]">
              Competitive spreads.{" "}
              <span className="italic text-gold-soft">Clearer trading.</span>
            </h2>
            <p className="mt-5 max-w-[52ch] text-[15px] leading-relaxed text-slate-300">
              Lower-cost market access and flexible terms, built for every
              opportunity you want to take. You see the cost, the return band
              and the guaranteed minimum before you commit.
            </p>
            <p className="mt-4 max-w-[52ch] text-[13.5px] leading-relaxed text-slate-400">
              All eight markets — stocks, ETFs, crypto, forex, commodities,
              indices, bonds and real estate — use the same simple pricing
              rules. Nothing changes between the chart you watch and the
              position you open.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 text-[13.5px] font-medium text-ink transition-colors hover:bg-gold-soft"
              >
                Open an account
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link
                href="/investment-plans#markets"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 px-6 py-3 text-[13.5px] font-medium text-white transition-colors hover:border-gold/60 hover:text-gold-soft"
              >
                Compare market assets
              </Link>
            </div>
          </Reveal>

          <Reveal delay={80}>
            <div className="overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.04] p-5 backdrop-blur-sm sm:p-6">
              <div className="flex items-center justify-between gap-3 px-1">
                <div className="flex items-center gap-2 text-[12.5px] text-slate-200">
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                    <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
                  </span>
                  Markets moving now
                </div>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  {BOARD.length} assets
                </span>
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {BOARD.map((instrument) => {
                  const quote = quotes[instrument.id];
                  if (!quote) return null;
                  const up = quote.changePct >= 0;
                  const Icon = up ? ArrowUpRight : ArrowDownRight;
                  return (
                    <div
                      key={instrument.id}
                      className={cn(
                        "group rounded-2xl border px-3.5 py-3 transition-colors duration-500",
                        up
                          ? "border-emerald-400/15 bg-emerald-400/[0.05]"
                          : "border-rose-400/15 bg-rose-400/[0.05]",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-2">
                          {instrument.logo ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={instrument.logo}
                              alt=""
                              className="size-5 rounded-full bg-white/10 p-0.5"
                            />
                          ) : (
                            <span
                              className="flex size-5 shrink-0 items-center justify-center rounded-full text-[8px] font-bold text-white"
                              style={{ backgroundColor: instrument.color }}
                              aria-hidden
                            >
                              {instrument.symbol.slice(0, 2)}
                            </span>
                          )}
                          <span className="truncate text-[12.5px] font-semibold text-white">
                            {instrument.symbol}
                          </span>
                        </span>
                        <span
                          className={cn(
                            "flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold tabular transition-colors duration-500",
                            up
                              ? "bg-emerald-400/10 text-emerald-300"
                              : "bg-rose-400/10 text-rose-300",
                          )}
                        >
                          <Icon className="size-3" aria-hidden />
                          {up ? "+" : ""}
                          {quote.changePct.toFixed(2)}%
                        </span>
                      </div>
                      <div className="mt-2 flex items-end justify-between gap-2">
                        <p className="text-[15px] font-semibold leading-none text-white tabular">
                          {formatPrice(quote.price, instrument.decimals)}
                        </p>
                        <span className="w-[72px] shrink-0">
                          <Sparkline
                            data={quote.series}
                            positive={up}
                            className="h-7 w-full"
                            strokeWidth={1.5}
                          />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="mt-4 px-1 text-[11px] leading-relaxed text-slate-500">
                Chart prices are simulated to show how the market moves. Returns
                are quoted at purchase inside the published band, with the
                minimum guaranteed by the platform.
              </p>
            </div>
          </Reveal>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {HIGHLIGHTS.map((item, index) => {
            const Icon = item.icon;
            return (
              <Reveal key={item.title} delay={index * 60}>
                <article className="flex h-full flex-col rounded-[24px] border border-white/10 bg-white/[0.03] p-6">
                  <span className="flex size-11 items-center justify-center rounded-2xl bg-gold/15 text-gold-soft">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="mt-5 font-display text-[22px] font-medium leading-tight text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-slate-400">
                    {item.text}
                  </p>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>

      {/* Moving ticker tape: assets rise and fall across the band */}
      <div className="lp-marquee-mask relative mt-14 overflow-hidden border-y border-white/10 bg-[#070c17] py-3.5">
        <div className="lp-marquee-track flex w-max items-center gap-8 pr-8">
          {[0, 1].map((copy) => (
            <div
              key={copy}
              className="flex shrink-0 items-center gap-8"
              aria-hidden={copy === 1}
            >
              {tape.map((instrument) => {
                const quote = tapeQuotes[instrument.id];
                if (!quote) return null;
                const up = quote.changePct >= 0;
                return (
                  <span
                    key={instrument.id}
                    className="flex shrink-0 items-center gap-2 text-[12px]"
                  >
                    <span className="font-semibold text-white">
                      {instrument.symbol}
                    </span>
                    <span className="text-slate-400 tabular">
                      {formatPrice(quote.price, instrument.decimals)}
                    </span>
                    <span
                      className={cn(
                        "font-semibold tabular transition-colors duration-500",
                        up ? "text-emerald-300" : "text-rose-300",
                      )}
                    >
                      {up ? "▲" : "▼"} {up ? "+" : ""}
                      {quote.changePct.toFixed(2)}%
                    </span>
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
