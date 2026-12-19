"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, TrendingUp } from "lucide-react";
import { Reveal } from "@/components/public/landing/reveal";
import { Sparkline } from "@/components/market/sparkline";
import {
  MARKET_CATEGORY_LABELS,
  MARKET_CATEGORY_ORDER,
  SIM_INSTRUMENTS,
  formatPrice,
  useMarketFeed,
  type SimCategory,
} from "@/lib/market/sim";
import { cn } from "@/lib/utils";

type Filter = "all" | SimCategory;

const TABS: { key: Filter; label: string }[] = [
  { key: "all", label: "All markets" },
  ...MARKET_CATEGORY_ORDER.map((key) => ({
    key: key as Filter,
    label: MARKET_CATEGORY_LABELS[key],
  })),
];

export function MarketPulse() {
  const [filter, setFilter] = useState<Filter>("all");
  const { quotes } = useMarketFeed(SIM_INSTRUMENTS, 1800);

  const visible = useMemo(
    () =>
      filter === "all"
        ? SIM_INSTRUMENTS.slice(0, 12)
        : SIM_INSTRUMENTS.filter((instrument) => instrument.category === filter),
    [filter],
  );

  const gainers = SIM_INSTRUMENTS.filter(
    (instrument) => (quotes[instrument.id]?.changePct ?? 0) >= 0,
  ).length;

  return (
    <section
      id="markets"
      className="relative isolate overflow-hidden bg-[#070c17] py-20 text-white sm:py-24 lg:py-28"
    >
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-[-30%] h-[520px] w-[880px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(201,162,39,0.16),transparent_65%)] blur-[90px]" />
        <div className="surface-grid absolute inset-0 opacity-[0.05]" />
      </div>

      <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-[760px] text-center">
          <p className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-gold-soft">
            <span className="size-1.5 rotate-45 bg-gold" aria-hidden />
            Live market quotes
          </p>
          <h2 className="mt-6 font-display text-[34px] font-medium leading-[1.05] tracking-[-0.015em] text-white text-balance sm:text-[46px] lg:text-[54px]">
            Stream real-time quotes with{" "}
            <span className="italic text-gold-soft">zero hidden markups.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-[58ch] text-[15px] leading-relaxed text-slate-300">
            Follow live prices across stocks, ETFs, crypto, forex, commodities
            and indices in one view. Every market moves in front of you before
            you put capital to work.
          </p>
        </Reveal>

        <Reveal delay={80}>
          <div className="mx-auto mt-10 flex max-w-[1120px] flex-wrap items-center justify-center gap-2">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={cn(
                  "rounded-full border px-4 py-1.5 text-[12px] font-medium transition-colors",
                  filter === tab.key
                    ? "border-gold bg-gold text-ink"
                    : "border-white/15 bg-white/[0.04] text-slate-300 hover:border-gold/40 hover:text-white",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </Reveal>

        <Reveal delay={120}>
          <div className="mt-8 overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.035] backdrop-blur-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-6">
              <div className="flex items-center gap-2 text-[12px] text-slate-300">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                  <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
                </span>
                Live market board
                <span className="text-slate-500">·</span>
                <span className="text-slate-400">{gainers} of {SIM_INSTRUMENTS.length} up</span>
              </div>
            </div>

            <div className="grid gap-px bg-white/[0.06] sm:grid-cols-2 lg:grid-cols-4">
              {visible.map((instrument) => {
                const quote = quotes[instrument.id];
                if (!quote) return null;
                const up = quote.changePct >= 0;
                return (
                  <div
                    key={instrument.id}
                    className="flex flex-col gap-3 bg-[#0a1120] px-5 py-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        {instrument.logo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={instrument.logo}
                            alt=""
                            className="size-7 rounded-full bg-white/10 p-1"
                          />
                        ) : (
                          <span
                            className="flex size-7 items-center justify-center rounded-full text-[10px] font-bold text-white"
                            style={{ backgroundColor: instrument.color }}
                            aria-hidden
                          >
                            {instrument.symbol.slice(0, 2)}
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-white">
                            {instrument.symbol}
                          </p>
                          <p className="truncate text-[11px] text-slate-400">
                            {instrument.name}
                          </p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold tabular",
                          up
                            ? "bg-emerald-400/10 text-emerald-300"
                            : "bg-rose-400/10 text-rose-300",
                        )}
                      >
                        {up ? "+" : ""}
                        {quote.changePct.toFixed(2)}%
                      </span>
                    </div>

                    <div className="flex items-end justify-between gap-3">
                      <p className="text-[17px] font-semibold leading-none text-white tabular">
                        {formatPrice(quote.price, instrument.decimals)}
                      </p>
                      <span className="w-[108px] shrink-0">
                        <Sparkline data={quote.series} positive={up} className="h-9 w-full" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </Reveal>

        <Reveal delay={160}>
          <div className="mt-6 flex flex-col items-center justify-between gap-4 sm:flex-row">
            <p className="max-w-[68ch] text-[11.5px] leading-relaxed text-slate-500">
              Prices on this board are a simulated market feed for illustration
              and are not an execution or trading feed. Investment returns are
              set from the published band of each asset, with the minimum
              guaranteed by the platform.
            </p>
            <Link
              href="/investment-plans#markets"
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-gold/40 bg-gold/[0.08] px-5 py-2.5 text-[13px] font-medium text-gold-soft transition-colors hover:bg-gold hover:text-ink"
            >
              <TrendingUp className="size-3.5" aria-hidden />
              Explore all markets
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
