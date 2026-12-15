"use client";

import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  formatMarketPrice,
  formatPercentChange,
  type MarketSnapshot,
} from "@/lib/services/market-format";

/* -------------------------------------------------------------------------- */
/* Shared chrome                                                               */
/* -------------------------------------------------------------------------- */

const GOLD = "var(--vc-gold)";
const GOLD_SOFT = "var(--vc-gold-soft)";
const EMERALD = "var(--vc-accent)";
const ROSE = "var(--vc-danger)";
const GRID = "#E6EAF0";
const AXIS = {
  stroke: "#94A3B8",
  fontSize: 11,
  tickLine: false,
  axisLine: false,
} as const;

function formatCompactCurrency(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

/* -------------------------------------------------------------------------- */
/* Portfolio performance                                                       */
/* -------------------------------------------------------------------------- */

export interface PortfolioPoint {
  date: string;
  label: string;
  value: number;
}

export interface PortfolioPerformanceChartProps {
  data: PortfolioPoint[];
  ranges?: { key: string; label: string }[];
  activeRange?: string;
  onRangeChange?: (key: string) => void;
  loading?: boolean;
  emptyMessage?: string;
}

export function PortfolioPerformanceChart({
  data,
  ranges,
  activeRange,
  onRangeChange,
  loading = false,
  emptyMessage = "Your portfolio history will appear here once your account is funded.",
}: PortfolioPerformanceChartProps) {
  const values = data.map((point) => point.value);
  const first = values[0] ?? 0;
  const last = values[values.length - 1] ?? 0;
  const change = last - first;
  const changePercent = first > 0 ? (change / first) * 100 : 0;
  const positive = change > 0;
  const flat = change === 0;

  return (
    <div className="rounded-panel border border-line bg-surface p-5 shadow-card sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            Portfolio value
          </p>
          <p className="mt-2 text-[30px] font-semibold leading-none tracking-tight text-body tabular">
            {formatCompactCurrency(last)}
          </p>
          <p
            className={cn(
              "mt-2 inline-flex items-center gap-1 text-[12.5px] font-semibold tabular",
              flat ? "text-muted" : positive ? "text-accent-strong" : "text-danger",
            )}
          >
            {flat ? (
              <Minus className="size-3.5" aria-hidden />
            ) : positive ? (
              <ArrowUpRight className="size-3.5" aria-hidden />
            ) : (
              <ArrowDownRight className="size-3.5" aria-hidden />
            )}
            {flat
              ? "No change"
              : `${positive ? "+" : "−"}${formatCompactCurrency(Math.abs(change))} (${changePercent.toFixed(2)}%)`}
            <span className="font-normal text-muted">over this period</span>
          </p>
        </div>

        {ranges?.length ? (
          <div className="flex rounded-lg border border-line bg-surface-2 p-0.5">
            {ranges.map((range) => (
              <button
                key={range.key}
                type="button"
                onClick={() => onRangeChange?.(range.key)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[11.5px] font-semibold transition-colors",
                  activeRange === range.key
                    ? "bg-surface text-body shadow-sm"
                    : "text-muted hover:text-body",
                )}
              >
                {range.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="skeleton h-[240px] w-full rounded-xl" />
        ) : data.length ? (
          <div style={{ height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
                <defs>
                  <linearGradient id="pcePortfolioFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={GOLD} stopOpacity={0.28} />
                    <stop offset="100%" stopColor={GOLD} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis dataKey="label" {...AXIS} />
                <YAxis
                  {...AXIS}
                  width={62}
                  tickFormatter={(value: number) => formatCompactCurrency(value)}
                />
                <Tooltip
                  content={<PortfolioTooltip />}
                  cursor={{ stroke: GOLD, strokeWidth: 1, strokeDasharray: "3 3" }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  name="Portfolio value"
                  stroke={GOLD}
                  strokeWidth={2}
                  fill="url(#pcePortfolioFill)"
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface-2 text-center">
            <p className="max-w-xs px-6 text-[13px] leading-relaxed text-muted">
              {emptyMessage}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

const RANGE_OPTIONS = [
  { key: "3m", label: "3M", months: 3 },
  { key: "6m", label: "6M", months: 6 },
  { key: "12m", label: "1Y", months: 12 },
  { key: "all", label: "ALL", months: 0 },
];

/**
 * The portfolio chart with its range selector. The series is supplied by the
 * server from the ledger; the range only controls how much of it is shown.
 */
export function PortfolioPerformancePanel({
  data,
}: {
  data: PortfolioPoint[];
}) {
  const [range, setRange] = useState("12m");

  const visible = useMemo(() => {
    const option = RANGE_OPTIONS.find((entry) => entry.key === range);
    if (!option?.months) return data;
    return data.slice(-option.months);
  }, [data, range]);

  return (
    <PortfolioPerformanceChart
      data={visible}
      ranges={RANGE_OPTIONS.map(({ key, label }) => ({ key, label }))}
      activeRange={range}
      onRangeChange={setRange}
    />
  );
}

function PortfolioTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value?: number }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const value = Number(payload[0]?.value ?? 0);

  return (
    <div className="rounded-lg border border-line bg-ink px-3 py-2 shadow-lg">
      <p className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-white/50">
        {label}
      </p>
      <p className="mt-0.5 text-[14px] font-semibold text-white tabular">
        {formatCompactCurrency(value)}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Allocation                                                                   */
/* -------------------------------------------------------------------------- */

export interface AllocationDatum {
  label: string;
  value: number;
  color?: string;
}

const ALLOCATION_COLORS = [GOLD, EMERALD, "#38bdf8", "#a78bfa", "#f472b6", "#94a3b8"];

export function AllocationBreakdown({
  data,
  title = "Allocation",
  subtitle = "How your balance is currently distributed.",
}: {
  data: AllocationDatum[];
  title?: string;
  subtitle?: string;
}) {
  const total = data.reduce((sum, row) => sum + (Number(row.value) || 0), 0);

  return (
    <div className="rounded-panel border border-line bg-surface p-5 shadow-card sm:p-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
        {title}
      </p>
      <p className="mt-1 text-[12.5px] text-muted">{subtitle}</p>

      {total > 0 ? (
        <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
          <div className="relative size-[172px] shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="label"
                  innerRadius={54}
                  outerRadius={82}
                  paddingAngle={2}
                  stroke="none"
                  cornerRadius={4}
                >
                  {data.map((row, index) => (
                    <Cell
                      key={row.label}
                      fill={row.color ?? ALLOCATION_COLORS[index % ALLOCATION_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip content={<AllocationTooltip total={total} />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">
                Total
              </span>
              <span className="text-[18px] font-semibold text-body tabular">
                {formatCompactCurrency(total)}
              </span>
            </div>
          </div>

          <ul className="w-full min-w-0 flex-1 space-y-2.5">
            {data.map((row, index) => {
              const percent = total > 0 ? (row.value / total) * 100 : 0;
              return (
                <li
                  key={row.label}
                  className="flex items-center justify-between gap-3 text-[13px]"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="size-2.5 shrink-0 rounded-[3px]"
                      style={{
                        background:
                          row.color ?? ALLOCATION_COLORS[index % ALLOCATION_COLORS.length],
                      }}
                      aria-hidden
                    />
                    <span className="truncate text-body">{row.label}</span>
                  </span>
                  <span className="shrink-0 font-semibold text-body tabular">
                    {percent.toFixed(1)}%
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <div className="mt-5 flex h-[172px] flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface-2 px-6 text-center">
          <p className="text-[13px] leading-relaxed text-muted">
            Nothing is allocated yet. Fund your account and your allocation will
            appear here.
          </p>
        </div>
      )}
    </div>
  );
}

function AllocationTooltip({
  active,
  payload,
  total,
}: {
  active?: boolean;
  payload?: { name?: string; value?: number }[];
  total: number;
}) {
  if (!active || !payload?.length) return null;
  const value = Number(payload[0]?.value ?? 0);
  const percent = total > 0 ? (value / total) * 100 : 0;

  return (
    <div className="rounded-lg border border-line bg-ink px-3 py-2 shadow-lg">
      <p className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-white/50">
        {payload[0]?.name}
      </p>
      <p className="mt-0.5 text-[14px] font-semibold text-white tabular">
        {formatCompactCurrency(value)}
      </p>
      <p className="text-[11px] text-white/50 tabular">{percent.toFixed(1)}%</p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Market ticker                                                                */
/* -------------------------------------------------------------------------- */

export function MarketTicker({
  snapshot,
  loading = false,
}: {
  snapshot: MarketSnapshot | null;
  loading?: boolean;
}) {
  const quotes = snapshot?.quotes ?? [];

  return (
    <div className="rounded-panel border border-line bg-surface p-5 shadow-card sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          Market
        </p>
        {quotes.length ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-accent-strong">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-75" />
              <span className="relative inline-flex size-1.5 rounded-full bg-accent" />
            </span>
            Live
          </span>
        ) : null}
      </div>

      {loading ? (
        <div className="skeleton mt-4 h-16 w-full rounded-xl" />
      ) : quotes.length ? (
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {quotes.map((quote) => {
            const up = quote.change24h > 0;
            const down = quote.change24h < 0;

            return (
              <li
                key={quote.id}
                className="rounded-xl border border-line bg-surface-2 px-3.5 py-3"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[12.5px] font-semibold text-body">
                    {quote.symbol}
                  </span>
                  <span
                    className={cn(
                      "text-[11.5px] font-semibold tabular",
                      up ? "text-accent-strong" : down ? "text-danger" : "text-muted",
                    )}
                  >
                    {formatPercentChange(quote.change24h)}
                  </span>
                </div>
                <p className="mt-1.5 text-[16px] font-semibold text-body tabular">
                  {formatMarketPrice(quote.price)}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-muted">{quote.name}</p>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-4 rounded-xl border border-dashed border-line bg-surface-2 px-4 py-4 text-center text-[12.5px] leading-relaxed text-muted">
          Live market data is temporarily unavailable. Balances and transactions
          are unaffected.
        </p>
      )}

      {quotes.length ? (
        <p className="mt-4 border-t border-line pt-3 text-[11px] text-muted">
          Prices from CoinGecko, indicative only and not a trading feed.
        </p>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Metric tile                                                                  */
/* -------------------------------------------------------------------------- */

export function PerformanceMetricTile({
  label,
  value,
  change,
  hint,
  icon,
  tone = "neutral",
}: {
  label: string;
  value: string;
  change?: number;
  hint?: string;
  icon?: React.ReactNode;
  tone?: "neutral" | "positive" | "negative";
}) {
  const up = (change ?? 0) > 0;
  const down = (change ?? 0) < 0;

  return (
    <div className="rounded-card border border-line bg-surface p-4 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
          {label}
        </p>
        {icon ? (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-brand-strong">
            {icon}
          </span>
        ) : null}
      </div>

      <p
        className={cn(
          "mt-2.5 text-[22px] font-semibold leading-none tracking-tight tabular",
          tone === "positive"
            ? "text-accent-strong"
            : tone === "negative"
              ? "text-danger"
              : "text-body",
        )}
      >
        {value}
      </p>

      {change !== undefined ? (
        <p
          className={cn(
            "mt-2 inline-flex items-center gap-1 text-[11.5px] font-semibold tabular",
            up ? "text-accent-strong" : down ? "text-danger" : "text-muted",
          )}
        >
          {up ? (
            <ArrowUpRight className="size-3.5" aria-hidden />
          ) : down ? (
            <ArrowDownRight className="size-3.5" aria-hidden />
          ) : (
            <Minus className="size-3.5" aria-hidden />
          )}
          {formatPercentChange(change)}
        </p>
      ) : null}

      {hint ? <p className="mt-2 text-[11.5px] text-muted">{hint}</p> : null}
    </div>
  );
}
