"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Clock, TrendingUp } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { formatPrice, useLivePosition } from "@/lib/market/sim";
import {
  cn,
  daysBetween,
  formatCurrency,
  formatDate,
  formatPercent,
} from "@/lib/utils";

export interface ShowcaseInvestment {
  id: string;
  reference: string;
  amount: number;
  currency: string;
  start_date: string;
  expected_maturity_date: string;
  status: string;
  return_rate_applied: number;
  expected_return_amount: number;
  asset: {
    name: string;
    symbol: string;
    base_price: number;
    price_decimals: number;
    logo_url?: string | null;
    accent_color?: string | null;
  } | null;
  plan: { name: string } | null;
}

/**
 * Rich live card for the customer's active investments. Market positions move
 * with the live price feed; company plans accrue interest smoothly over the
 * term. The term progress bar carries a moving pulse so it always reads as
 * "running".
 */
export function ActiveInvestmentShowcase({
  investments,
}: {
  investments: ShowcaseInvestment[];
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (!investments.length) return null;

  const selected =
    investments.find((item) => item.id === selectedId) ?? investments[0]!;

  return (
    <ActiveInvestmentCard
      key={selected.id}
      investment={selected}
      all={investments}
      onSelect={setSelectedId}
    />
  );
}

function ActiveInvestmentCard({
  investment,
  all,
  onSelect,
}: {
  investment: ShowcaseInvestment;
  all: ShowcaseInvestment[];
  onSelect: (id: string) => void;
}) {
  const asset = investment.asset;
  const amount = Number(investment.amount) || 0;
  const entryPrice =
    asset && Number(asset.base_price) > 0 ? Number(asset.base_price) : 100;
  const units = entryPrice > 0 ? amount / entryPrice : 0;
  const decimals = Number(asset?.price_decimals ?? 2);

  const { series, price } = useLivePosition({
    seedKey: `${investment.id}-${asset?.symbol ?? "plan"}`,
    entryPrice,
    units,
    intervalMs: 1500,
  });
  const positionValue = price * units;
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setTick((value) => value + 1), 1500);
    return () => window.clearInterval(timer);
  }, []);

  // Progress through the term, to the minute.
  const startMs = new Date(investment.start_date).getTime();
  const endMs = new Date(investment.expected_maturity_date).getTime();
  const nowMs = Date.now() + tick * 1500;
  const totalMs = Math.max(1, endMs - startMs);
  const progress = Math.min(100, Math.max(0, ((nowMs - startMs) / totalMs) * 100));
  const daysLeft = Math.max(0, daysBetween(new Date(nowMs), investment.expected_maturity_date));
  const totalDays = daysBetween(investment.start_date, investment.expected_maturity_date);

  const ratio = price / entryPrice;
  // Market positions follow the live price; plans accrue interest over the term.
  const liveValue = asset
    ? positionValue
    : amount + (amount * (investment.return_rate_applied / 100) * (progress / 100)) * ratio;
  const gain = liveValue - amount;
  const gainPct = amount > 0 ? (gain / amount) * 100 : 0;
  const up = gain >= 0;

  const title = asset?.name ?? investment.plan?.name ?? "Investment";
  const subtitle = asset
    ? `${asset.symbol} · ${investment.reference}`
    : investment.reference;

  // Chart geometry
  const width = 560;
  const height = 132;
  const chartValues = series.map((value, index) => {
    if (asset) return value * units;
    const pointProgress = (index / (series.length - 1)) * progress;
    return amount + amount * (investment.return_rate_applied / 100) * (pointProgress / 100) * (value / entryPrice);
  });
  const baseline = amount;
  const min = Math.min(...chartValues, baseline);
  const max = Math.max(...chartValues, baseline);
  const range = max - min || 1;
  const pad = 10;
  const step = width / Math.max(chartValues.length - 1, 1);
  const points = chartValues
    .map((value, index) => {
      const x = index * step;
      const y = height - pad - ((value - min) / range) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const lastX = width;
  const lastY =
    height - pad - ((chartValues[chartValues.length - 1]! - min) / range) * (height - pad * 2);
  const baselineY = height - pad - ((baseline - min) / range) * (height - pad * 2);
  const lineColor = up ? "#34d399" : "#fb7185";
  const gradientId = `showcase-${investment.id.slice(0, 8)}`;

  return (
    <div className="relative overflow-hidden rounded-panel bg-ink p-5 shadow-panel sm:p-6">
      <div className="surface-grid absolute inset-0 opacity-[0.12]" aria-hidden />
      <div
        className="pointer-events-none absolute -right-24 -top-24 size-[260px] rounded-full opacity-30 blur-[80px]"
        style={{
          background: `radial-gradient(circle, ${asset?.accent_color ?? "var(--vc-brand)"}, transparent 65%)`,
        }}
        aria-hidden
      />

      <div className="relative">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-70" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
            </span>
            Active investment
          </p>
          <Link
            href="/dashboard/investments"
            className="text-[12px] font-medium text-brand transition-colors hover:text-amber-300"
          >
            View all →
          </Link>
        </div>

        {all.length > 1 ? (
          <div className="mt-3 flex gap-1.5 overflow-x-auto pb-0.5">
            {all.map((item) => {
              const active = item.id === investment.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelect(item.id)}
                  className={cn(
                    "shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors",
                    active
                      ? "border-brand bg-brand text-ink"
                      : "border-white/15 bg-white/5 text-slate-300 hover:text-white",
                  )}
                >
                  {item.asset?.symbol ?? item.plan?.name ?? "Investment"}
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="mt-4 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            {asset?.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={asset.logo_url}
                alt=""
                className="size-9 rounded-full border border-white/15 bg-white/10 p-1.5"
              />
            ) : (
              <span
                className="flex size-9 items-center justify-center rounded-full text-[10.5px] font-bold text-white"
                style={{ background: asset?.accent_color ?? "#1e293b" }}
                aria-hidden
              >
                {(asset?.symbol ?? title).slice(0, 2)}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-[14px] font-semibold text-white">{title}</p>
              <p className="mt-0.5 truncate text-[11.5px] text-slate-400 tabular">{subtitle}</p>
            </div>
          </div>
          <StatusBadge status={investment.status} />
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              {asset ? "Live value" : "Current value"}
            </p>
            <p className="mt-1 text-[28px] font-semibold leading-none tracking-tight text-white tabular sm:text-[32px]">
              {formatCurrency(liveValue, investment.currency)}
            </p>
          </div>
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-semibold tabular",
              up ? "bg-emerald-400/15 text-emerald-300" : "bg-rose-400/15 text-rose-300",
            )}
          >
            <ArrowUpRight className={cn("size-3.5", !up && "rotate-90")} aria-hidden />
            {up ? "+" : "−"}
            {formatCurrency(Math.abs(gain), investment.currency)} ({up ? "+" : "−"}
            {Math.abs(gainPct).toFixed(2)}%)
            <span className="font-normal text-slate-400">
              {asset ? " vs entry" : " accrued"}
            </span>
          </span>
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] p-1.5">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="none"
            className="h-24 w-full sm:h-28"
            aria-hidden
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={lineColor} stopOpacity="0.3" />
                <stop offset="100%" stopColor={lineColor} stopOpacity="0" />
              </linearGradient>
            </defs>
            <polygon
              points={`0,${height} ${points} ${width},${height}`}
              fill={`url(#${gradientId})`}
            />
            <line
              x1="0"
              x2={width}
              y1={baselineY}
              y2={baselineY}
              stroke="#64748b"
              strokeWidth="1"
              strokeDasharray="4 4"
              vectorEffect="non-scaling-stroke"
            />
            <polyline
              points={points}
              fill="none"
              stroke={lineColor}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            <circle cx={lastX} cy={lastY} r="8" fill={lineColor} opacity="0.25">
              <animate attributeName="r" values="5;11;5" dur="1.8s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.35;0;0.35" dur="1.8s" repeatCount="indefinite" />
            </circle>
            <circle cx={lastX} cy={lastY} r="3.5" fill={lineColor} stroke="#fff" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
        <p className="mt-1.5 text-[10.5px] text-slate-500 tabular">
          {asset
            ? `Entry ${formatPrice(entryPrice, decimals)} · now ${formatPrice(price, decimals)} · ${new Date(nowMs).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" })}`
            : `Interest accrues live over the term · ${investment.return_rate_applied.toFixed(2)}% at maturity`}
        </p>

        {/* Term progress with moving pulse */}
        <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
          <div className="flex items-center justify-between gap-3 text-[11.5px]">
            <span className="flex items-center gap-1.5 font-medium text-slate-300">
              <Clock className="size-3.5 text-brand" aria-hidden />
              Term progress
            </span>
            <span className="text-slate-400 tabular">
              <span className="font-semibold text-white">{progress.toFixed(1)}%</span> · {daysLeft}{" "}
              day{daysLeft === 1 ? "" : "s"} left
            </span>
          </div>
          <div className="relative mt-2.5 h-2 w-full rounded-full bg-white/10">
            <div
              className="relative h-full rounded-full bg-gradient-to-r from-brand to-amber-200 transition-[width] duration-700 ease-linear"
              style={{ width: `${Math.max(progress, 2)}%` }}
            >
              <span className="pce-bar-shimmer absolute inset-y-0 left-0 w-1/3 rounded-full bg-white/50" />
            </div>
            <span
              className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_0_3px_rgba(245,158,11,0.45)] transition-[left] duration-700 ease-linear"
              style={{ left: `${Math.max(progress, 2)}%` }}
            >
              <span className="absolute inset-0 animate-ping rounded-full bg-brand opacity-70" />
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-[10.5px] text-slate-500">
            <span>Started {formatDate(investment.start_date)}</span>
            <span>
              {daysLeft === 0
                ? "Matures today"
                : `Matures ${formatDate(investment.expected_maturity_date)}`}
            </span>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-white/10 pt-4">
          {[
            { label: "Invested", value: formatCurrency(amount, investment.currency) },
            { label: "Return rate", value: formatPercent(investment.return_rate_applied) },
            {
              label: "Expected return",
              value: formatCurrency(investment.expected_return_amount, investment.currency),
            },
          ].map((row) => (
            <div key={row.label} className="min-w-0">
              <dt className="truncate text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                {row.label}
              </dt>
              <dd className="mt-1 truncate text-[13px] font-semibold text-white tabular">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>

        <Link
          href={`/dashboard/investments/${investment.id}`}
          className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-brand transition-colors hover:text-amber-300"
        >
          <TrendingUp className="size-3.5" aria-hidden />
          Open investment details
        </Link>
      </div>
    </div>
  );
}
