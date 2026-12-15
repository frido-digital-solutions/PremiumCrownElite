import "server-only";

import type { MarketQuote, MarketSnapshot } from "./market-format";

export type { MarketQuote, MarketSnapshot };
export { formatMarketPrice, formatPercentChange } from "./market-format";

/**
 * Live crypto market data from the public CoinGecko API.
 *
 * No API key is required. Every value shown to a customer comes from this
 * live response — nothing is estimated or cached beyond a one minute
 * server-side revalidation window. If the upstream service is unreachable the
 * snapshot comes back empty and the UI shows an honest "unavailable" state
 * rather than stale or invented numbers.
 */

const ENDPOINT = "https://api.coingecko.com/api/v3/coins/markets";
const DEFAULT_IDS = ["bitcoin", "ethereum", "solana"];

export async function getMarketSnapshot(
  ids: string[] = DEFAULT_IDS,
): Promise<MarketSnapshot> {
  const updatedAt = new Date().toISOString();

  try {
    const url = new URL(ENDPOINT);
    url.searchParams.set("vs_currency", "usd");
    url.searchParams.set("ids", ids.join(","));
    url.searchParams.set("price_change_percentage", "24h");
    url.searchParams.set("precision", "2");

    const response = await fetch(url.toString(), {
      next: { revalidate: 60 },
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      console.error(`[market] CoinGecko responded with ${response.status}`);
      return { quotes: [], updatedAt, source: "unavailable" };
    }

    const payload: unknown = await response.json();
    if (!Array.isArray(payload)) {
      return { quotes: [], updatedAt, source: "unavailable" };
    }

    const quotes: MarketQuote[] = [];

    for (const entry of payload) {
      if (typeof entry !== "object" || entry === null) continue;
      const row = entry as Record<string, unknown>;

      const price = Number(row.current_price);
      if (!Number.isFinite(price)) continue;

      const change = Number(row.price_change_percentage_24h);

      quotes.push({
        id: String(row.id ?? ""),
        symbol: String(row.symbol ?? "").toUpperCase(),
        name: String(row.name ?? ""),
        price,
        change24h: Number.isFinite(change) ? change : 0,
      });
    }

    if (!quotes.length) return { quotes: [], updatedAt, source: "unavailable" };

    return { quotes, updatedAt, source: "coingecko" };
  } catch (error) {
    console.error(
      "[market] market data unavailable:",
      error instanceof Error ? error.message : error,
    );
    return { quotes: [], updatedAt, source: "unavailable" };
  }
}
