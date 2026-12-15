/**
 * Client-safe shapes and formatters for live crypto market data.
 *
 * The data itself is fetched on the server by `market.ts`, which is marked
 * `server-only`. Only these pure helpers cross into client components, so the
 * browser never receives a server module.
 */

export interface MarketQuote {
  id: string;
  symbol: string;
  name: string;
  price: number;
  /** Percentage change over the last 24 hours. */
  change24h: number;
}

export interface MarketSnapshot {
  quotes: MarketQuote[];
  updatedAt: string;
  source: "coingecko" | "unavailable";
}

/** Formats a USD price with sensible precision. */
export function formatMarketPrice(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const digits = value >= 1000 ? 2 : value >= 1 ? 2 : 4;
  return `$${value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;
}

/** Formats a percentage change with an explicit sign. */
export function formatPercentChange(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}
