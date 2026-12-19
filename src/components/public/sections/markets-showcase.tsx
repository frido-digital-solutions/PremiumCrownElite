import Link from "next/link";
import {
  ArrowRight,
  Bitcoin,
  Building2,
  LineChart,
  DollarSign,
  Globe,
  Landmark,
  Layers,
  Shield,
  type LucideIcon,
} from "lucide-react";
import { Reveal } from "@/components/public/landing/reveal";
import type { MarketAsset, MarketCategory } from "@/lib/types";

const CATEGORY_META: {
  key: MarketCategory;
  label: string;
  blurb: string;
  icon: LucideIcon;
}[] = [
  {
    key: "stocks",
    label: "Stocks",
    blurb: "Listed global companies, from Apple to NVIDIA.",
    icon: LineChart,
  },
  {
    key: "etfs",
    label: "ETFs",
    blurb: "Index and thematic funds in one position.",
    icon: Layers,
  },
  {
    key: "crypto",
    label: "Crypto",
    blurb: "Bitcoin, Ethereum, Solana and XRP.",
    icon: Bitcoin,
  },
  {
    key: "forex",
    label: "Forex",
    blurb: "Major currency pairs like EUR/USD and GBP/USD.",
    icon: DollarSign,
  },
  {
    key: "commodities",
    label: "Commodities",
    blurb: "Spot gold and crude oil.",
    icon: Globe,
  },
  {
    key: "indices",
    label: "Indices",
    blurb: "US 30, NASDAQ 100 and FTSE 100.",
    icon: Landmark,
  },
  {
    key: "bonds",
    label: "Bonds",
    blurb: "Government fixed-income exposure.",
    icon: Shield,
  },
  {
    key: "real_estate",
    label: "Real Estate",
    blurb: "Global REIT portfolios.",
    icon: Building2,
  },
];

export function MarketsShowcase({ assets }: { assets: MarketAsset[] }) {
  if (!assets.length) return null;

  const categories = CATEGORY_META.map((meta) => {
    const items = assets.filter((asset) => asset.category === meta.key);
    const minRate = items.length
      ? Math.min(...items.map((asset) => Number(asset.min_return_rate)))
      : 0;
    const maxRate = items.length
      ? Math.max(...items.map((asset) => Number(asset.max_return_rate)))
      : 0;
    return { ...meta, items, minRate, maxRate };
  }).filter((category) => category.items.length > 0);

  return (
    <section id="invest-markets" className="bg-[#f7f3ec] py-20 sm:py-24 lg:py-28">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-[760px] text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-black/10 px-4 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-gold-deep">
            <span className="size-1.5 rotate-45 bg-gold" aria-hidden />
            Investable markets
          </p>
          <h2 className="mt-6 font-display text-[34px] font-medium leading-[1.05] tracking-[-0.015em] text-ink text-balance sm:text-[46px] lg:text-[54px]">
            Eight markets.{" "}
            <span className="italic text-gold-deep">One account.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-[60ch] text-[15px] leading-relaxed text-muted">
            Beyond our fixed company plans, you can invest in stocks, ETFs,
            crypto, forex, commodities, indices, bonds and real estate. Each
            one publishes a return range — and the platform guarantees the
            minimum, even when the market does not.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category, index) => {
            const Icon = category.icon;
            return (
              <Reveal key={category.key} delay={index * 40}>
                <article className="flex h-full flex-col rounded-[26px] border border-black/[0.06] bg-white p-6 shadow-[0_24px_60px_-44px_rgba(11,18,32,0.45)]">
                  <div className="flex items-center justify-between">
                    <span className="flex size-11 items-center justify-center rounded-2xl bg-[#0b1220] text-gold-soft">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-deep tabular">
                      {Number(category.minRate).toFixed(1)}% –{" "}
                      {Number(category.maxRate).toFixed(1)}%
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-[24px] font-medium leading-tight text-ink">
                    {category.label}
                  </h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-muted">
                    {category.blurb}
                  </p>
                  <ul className="mt-4 space-y-1.5 border-t border-black/[0.06] pt-4 text-[12px]">
                    {category.items.slice(0, 3).map((asset) => (
                      <li
                        key={asset.id}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          {asset.logo_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={asset.logo_url}
                              alt=""
                              className="size-4 rounded-full"
                            />
                          ) : (
                            <span
                              className="size-2 shrink-0 rounded-full"
                              style={{ background: asset.accent_color }}
                              aria-hidden
                            />
                          )}
                          <span className="truncate font-medium text-body">
                            {asset.symbol}
                          </span>
                        </span>
                        <span className="shrink-0 text-muted tabular">
                          {Number(asset.min_return_rate).toFixed(0)}%–{Number(asset.max_return_rate).toFixed(0)}%
                        </span>
                      </li>
                    ))}
                    {category.items.length > 3 ? (
                      <li className="text-[11.5px] text-muted">
                        +{category.items.length - 3} more in {category.label}
                      </li>
                    ) : null}
                  </ul>
                </article>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={120}>
          <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-[26px] border border-black/[0.06] bg-[#0b1220] px-6 py-6 text-center sm:flex-row sm:text-left sm:px-8">
            <div>
              <p className="font-display text-[22px] font-medium text-white">
                Market-linked returns, with a guaranteed floor.
              </p>
              <p className="mt-1.5 max-w-[62ch] text-[13px] leading-relaxed text-slate-400">
                The quoted return of a market asset is set inside its published
                band. If the market underperforms, the platform covers the
                difference up to the guaranteed minimum rate.
              </p>
            </div>
            <Link
              href="/investment-plans#markets"
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-gold px-6 py-3 text-[13.5px] font-medium text-ink transition-colors hover:bg-gold-soft"
            >
              See every market asset
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
