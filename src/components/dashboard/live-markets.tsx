"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { Clock, TrendingUp } from "lucide-react";
import { Sparkline } from "@/components/market/sparkline";
import { AssetInvestDialog } from "@/components/dashboard/asset-invest-dialog";
import { Badge, StatusBadge } from "@/components/ui/badge";
import {
  MARKET_CATEGORY_LABELS,
  MARKET_CATEGORY_ORDER,
  SIM_INSTRUMENTS,
  formatPrice,
  useLivePosition,
  useMarketFeed,
  type SimCategory,
  type SimInstrument,
} from "@/lib/market/sim";
import type { Investment, MarketAsset } from "@/lib/types";
import {
  cn,
  daysBetween,
  formatCurrency,
  formatDate,
  formatDuration,
  formatPercent,
} from "@/lib/utils";

function toInstrument(asset: MarketAsset): SimInstrument {
  const known = SIM_INSTRUMENTS.find(
    (entry) => entry.id === asset.slug || entry.symbol === asset.symbol,
  );
  const volatility =
    asset.category === "crypto"
      ? 0.0085
      : asset.category === "stocks"
        ? 0.0045
        : asset.category === "forex" || asset.category === "bonds"
          ? 0.001
          : 0.0025;
  return {
    id: asset.id,
    symbol: asset.symbol,
    name: asset.name,
    category: asset.category as SimCategory,
    basePrice: Number(asset.base_price),
    decimals: Number(asset.price_decimals),
    logo: asset.logo_url,
    color: asset.accent_color,
    volatility: known?.volatility ?? volatility,
    drift: known?.drift ?? 0.0001,
  };
}

/* -------------------------------------------------------------------------- */
/* Live market board (dashboard home)                                          */
/* -------------------------------------------------------------------------- */

export function LiveMarketBoard({ limit = 8 }: { limit?: number }) {
  const instruments = useMemo(() => SIM_INSTRUMENTS.slice(0, limit), [limit]);
  const { quotes } = useMarketFeed(instruments, 1800);

  return (
    <div className="rounded-panel border border-line bg-surface p-5 shadow-card sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            Live markets
          </p>
          <p className="mt-1 text-[12.5px] text-muted">
            Simulated prices across stocks, ETFs, crypto, forex and more.
          </p>
        </div>
        <Link
          href="/dashboard/investments#markets"
          className="text-[12.5px] font-medium text-brand hover:text-brand-strong"
        >
          Explore markets →
        </Link>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {instruments.map((instrument) => {
          const quote = quotes[instrument.id];
          if (!quote) return null;
          const up = quote.changePct >= 0;
          return (
            <div
              key={instrument.id}
              className="rounded-xl border border-line bg-surface-2 px-3.5 py-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-[12.5px] font-semibold text-body">
                  {instrument.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={instrument.logo} alt="" className="size-4 rounded-full" />
                  ) : null}
                  {instrument.symbol}
                </span>
                <span
                  className={cn(
                    "text-[11.5px] font-semibold tabular",
                    up ? "text-accent-strong" : "text-danger",
                  )}
                >
                  {up ? "+" : ""}
                  {quote.changePct.toFixed(2)}%
                </span>
              </div>
              <p className="mt-1.5 text-[15px] font-semibold text-body tabular">
                {formatPrice(quote.price, instrument.decimals)}
              </p>
              <Sparkline data={quote.series} positive={up} className="mt-1.5 h-8 w-full" />
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Market asset catalogue with live prices + invest dialog                     */
/* -------------------------------------------------------------------------- */

type Filter = "all" | SimCategory;

export function MarketAssetGrid({
  assets,
  availableBalance,
  hasPin,
}: {
  assets: MarketAsset[];
  availableBalance: number;
  hasPin: boolean;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const instruments = useMemo(() => assets.map(toInstrument), [assets]);
  const { quotes } = useMarketFeed(instruments, 2000);

  const categories = MARKET_CATEGORY_ORDER.filter((category) =>
    assets.some((asset) => asset.category === category),
  );
  const visible = assets.filter(
    (asset) => filter === "all" || asset.category === filter,
  );

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={cn(
            "rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition-colors",
            filter === "all"
              ? "border-brand bg-brand text-ink"
              : "border-line bg-surface text-muted hover:text-body",
          )}
        >
          All markets
        </button>
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => setFilter(category)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition-colors",
              filter === category
                ? "border-brand bg-brand text-ink"
                : "border-line bg-surface text-muted hover:text-body",
            )}
          >
            {MARKET_CATEGORY_LABELS[category]}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((asset) => {
          const quote = quotes[asset.id];
          const up = (quote?.changePct ?? 0) >= 0;
          const minRate = Number(asset.min_return_rate);
          const maxRate = Number(asset.max_return_rate);
          return (
            <div
              key={asset.id}
              className="flex flex-col rounded-card border border-line bg-surface p-4 transition-[transform,box-shadow,border-color] hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-panel"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  {asset.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={asset.logo_url}
                      alt=""
                      className="size-9 rounded-full border border-line bg-surface-2 p-1.5"
                    />
                  ) : (
                    <span
                      className="flex size-9 items-center justify-center rounded-full text-[10.5px] font-bold text-white"
                      style={{ background: asset.accent_color }}
                      aria-hidden
                    >
                      {asset.symbol.slice(0, 2)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <h3 className="truncate text-[13.5px] font-semibold text-body">
                      {asset.symbol}
                    </h3>
                    <p className="truncate text-[11.5px] text-muted">{asset.name}</p>
                  </div>
                </div>
                <Badge
                  tone={
                    asset.risk_level === "low"
                      ? "positive"
                      : asset.risk_level === "high" || asset.risk_level === "speculative"
                        ? "negative"
                        : "brand"
                  }
                >
                  {asset.risk_level}
                </Badge>
              </div>

              <div className="mt-3 flex items-end justify-between gap-3">
                <div>
                  <p className="text-[17px] font-semibold text-body tabular">
                    {quote ? formatPrice(quote.price, Number(asset.price_decimals)) : "—"}
                  </p>
                  <p
                    className={cn(
                      "text-[11.5px] font-semibold tabular",
                      up ? "text-accent-strong" : "text-danger",
                    )}
                  >
                    {quote ? `${up ? "+" : ""}${quote.changePct.toFixed(2)}%` : ""}
                    <span className="font-normal text-muted"> · {MARKET_CATEGORY_LABELS[asset.category]}</span>
                  </p>
                </div>
                {quote ? (
                  <span className="w-[110px] shrink-0">
                    <Sparkline data={quote.series} positive={up} className="h-10 w-full" />
                  </span>
                ) : null}
              </div>

              <dl className="mt-3 space-y-1.5 border-t border-line pt-3 text-[12px]">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Return band</dt>
                  <dd className="font-semibold text-brand-strong tabular">
                    {minRate.toFixed(1)}% – {maxRate.toFixed(1)}%
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Guaranteed min</dt>
                  <dd className="font-medium text-body tabular">{minRate.toFixed(1)}%</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Amount</dt>
                  <dd className="font-medium text-body tabular">
                    {formatCurrency(asset.min_amount)}
                    {asset.max_amount ? ` – ${formatCurrency(asset.max_amount)}` : "+"}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Duration</dt>
                  <dd className="font-medium text-body">{formatDuration(asset.duration_days)}</dd>
                </div>
              </dl>

              <div className="mt-4">
                <AssetInvestDialog
                  asset={asset}
                  availableBalance={availableBalance}
                  hasPin={hasPin}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Live position card with simulated price chart                               */
/* -------------------------------------------------------------------------- */

export function PositionLiveCard({
  investment,
}: {
  investment: Investment & { asset?: MarketAsset | null };
}) {
  const asset = investment.asset ?? null;
  const entryPrice = Number(
    asset?.base_price ?? (investment.meta as Record<string, unknown>)?.entry_price ?? 100,
  );
  const amount = Number(investment.amount);
  const units = entryPrice > 0 ? amount / entryPrice : 0;
  const decimals = Number(asset?.price_decimals ?? 2);

  const { series, price } = useLivePosition({
    seedKey: `${investment.id}-${asset?.symbol ?? ""}`,
    entryPrice,
    units,
  });

  const liveValue = price * units;
  const pnl = liveValue - amount;
  const pnlPct = amount > 0 ? (pnl / amount) * 100 : 0;
  const up = pnl >= 0;

  const totalDays = daysBetween(
    investment.start_date,
    investment.expected_maturity_date,
  );
  const passed = Math.max(0, daysBetween(investment.start_date, new Date()));
  const progress = totalDays > 0 ? Math.min(100, (passed / totalDays) * 100) : 0;

  // Chart geometry
  const width = 320;
  const height = 96;
  const min = Math.min(...series, entryPrice);
  const max = Math.max(...series, entryPrice);
  const range = max - min || 1;
  const step = width / Math.max(series.length - 1, 1);
  const points = series
    .map((value, index) => {
      const x = index * step;
      const y = height - 8 - ((value - min) / range) * (height - 16);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const entryY = height - 8 - ((entryPrice - min) / range) * (height - 16);
  const color = up ? "#10b981" : "#f43f5e";
  const gradientId = `pos-${investment.id.slice(0, 8)}`;

  return (
    <div className="rounded-card border border-line bg-surface p-4 shadow-card sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {asset?.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={asset.logo_url}
              alt=""
              className="size-9 rounded-full border border-line bg-surface-2 p-1.5"
            />
          ) : (
            <span
              className="flex size-9 items-center justify-center rounded-full text-[10.5px] font-bold text-white"
              style={{ background: asset?.accent_color ?? "#0b1220" }}
              aria-hidden
            >
              {(asset?.symbol ?? "MK").slice(0, 2)}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold text-body">
              {asset?.name ?? "Market investment"}
            </p>
            <p className="mt-0.5 text-[11.5px] text-muted tabular">
              {asset?.symbol} · {investment.reference}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={investment.status} />
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_180px]">
        <div>
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
                Live value
              </p>
              <p className="text-[20px] font-semibold text-body tabular">
                {formatCurrency(liveValue)}
              </p>
            </div>
            <p
              className={cn(
                "text-[12px] font-semibold tabular",
                up ? "text-accent-strong" : "text-danger",
              )}
            >
              {up ? "+" : "−"}
              {formatCurrency(Math.abs(pnl))} ({up ? "+" : ""}
              {pnlPct.toFixed(2)}%) vs entry
            </p>
          </div>

          <div className="mt-3 overflow-hidden rounded-lg border border-line bg-surface-2 p-1">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              preserveAspectRatio="none"
              className="h-24 w-full"
              aria-hidden
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity="0.25" />
                  <stop offset="100%" stopColor={color} stopOpacity="0" />
                </linearGradient>
              </defs>
              <polygon
                points={`0,${height} ${points} ${width},${height}`}
                fill={`url(#${gradientId})`}
              />
              <line
                x1="0"
                x2={width}
                y1={entryY}
                y2={entryY}
                stroke="#94a3b8"
                strokeWidth="1"
                strokeDasharray="4 4"
                vectorEffect="non-scaling-stroke"
              />
              <polyline
                points={points}
                fill="none"
                stroke={color}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>
          <p className="mt-1.5 text-[11px] text-muted">
            Simulated market chart · entry {formatPrice(entryPrice, decimals)} · now{" "}
            {formatPrice(price, decimals)}
          </p>
        </div>

        <dl className="space-y-2 text-[12px]">
          <Row label="Invested" value={formatCurrency(amount)} />
          <Row label="Quoted return" value={formatPercent(Number(investment.return_rate_applied))} strong />
          <Row
            label="Return band"
            value={`${Number(investment.min_return_rate ?? asset?.min_return_rate ?? 0).toFixed(1)}% – ${Number(investment.max_return_rate ?? asset?.max_return_rate ?? 0).toFixed(1)}%`}
          />
          <Row
            label="Guaranteed min"
            value={`${Number(investment.min_return_rate ?? asset?.min_return_rate ?? 0).toFixed(1)}%`}
          />
          <Row label="Expected return" value={formatCurrency(Number(investment.expected_return_amount))} strong />
          <div className="pt-1">
            <div className="flex items-center justify-between text-[11px] text-muted">
              <span className="flex items-center gap-1">
                <Clock className="size-3" aria-hidden />
                {formatDate(investment.expected_maturity_date)}
              </span>
              <span className="tabular">{progress.toFixed(0)}%</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-brand"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </dl>
      </div>

      <Link
        href={`/dashboard/investments/${investment.id}`}
        className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-brand hover:text-brand-strong"
      >
        <TrendingUp className="size-3.5" aria-hidden />
        View investment details
      </Link>
    </div>
  );
}

function Row({
  label,
  value,
  strong,
  children,
}: {
  label: string;
  value?: string;
  strong?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className={cn("text-body tabular", strong ? "font-semibold text-brand-strong" : "font-medium")}>
        {value ?? children}
      </dd>
    </div>
  );
}
