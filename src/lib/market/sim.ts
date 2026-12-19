"use client";

import { useEffect, useMemo, useRef, useState } from "react";

/**
 * Client-side market simulation.
 *
 * Generates a realistic, continuously moving price series for the instruments
 * the platform offers. Every output is deterministic from a seed for the first
 * paint (so server and client markup match) and then drifts with small random
 * steps. It is a simulation for display — it is never used to settle money.
 */

export type SimCategory =
  | "stocks"
  | "etfs"
  | "crypto"
  | "forex"
  | "commodities"
  | "indices"
  | "bonds"
  | "real_estate";

export const MARKET_CATEGORY_LABELS: Record<SimCategory, string> = {
  stocks: "Stocks",
  etfs: "ETFs",
  crypto: "Crypto",
  forex: "Forex",
  commodities: "Commodities",
  indices: "Indices",
  bonds: "Bonds",
  real_estate: "Real Estate",
};

export const MARKET_CATEGORY_ORDER: SimCategory[] = [
  "stocks",
  "etfs",
  "crypto",
  "forex",
  "commodities",
  "indices",
  "bonds",
  "real_estate",
];

export interface SimInstrument {
  id: string;
  symbol: string;
  name: string;
  category: SimCategory;
  basePrice: number;
  decimals: number;
  logo?: string | null;
  color: string;
  volatility: number;
  drift: number;
}

export const SIM_INSTRUMENTS: SimInstrument[] = [
  { id: "aapl", symbol: "AAPL", name: "Apple Inc.", category: "stocks", basePrice: 229.87, decimals: 2, color: "#A2AAAD", volatility: 0.0035, drift: 0.00012 },
  { id: "nvda", symbol: "NVDA", name: "NVIDIA Corp.", category: "stocks", basePrice: 138.25, decimals: 2, color: "#76B900", volatility: 0.0065, drift: 0.0002 },
  { id: "msft", symbol: "MSFT", name: "Microsoft Corp.", category: "stocks", basePrice: 438.42, decimals: 2, color: "#00A4EF", volatility: 0.003, drift: 0.0001 },
  { id: "tsla", symbol: "TSLA", name: "Tesla Inc.", category: "stocks", basePrice: 342.1, decimals: 2, color: "#E82127", volatility: 0.008, drift: 0.00015 },
  { id: "amzn", symbol: "AMZN", name: "Amazon.com Inc.", category: "stocks", basePrice: 224.56, decimals: 2, color: "#FF9900", volatility: 0.004, drift: 0.00012 },
  { id: "spy", symbol: "SPY", name: "S&P 500 ETF", category: "etfs", basePrice: 598.12, decimals: 2, color: "#1F6FEB", volatility: 0.002, drift: 0.0001 },
  { id: "qqq", symbol: "QQQ", name: "NASDAQ 100 ETF", category: "etfs", basePrice: 521.44, decimals: 2, color: "#7C3AED", volatility: 0.0028, drift: 0.00012 },
  { id: "urth", symbol: "URTH", name: "Global Markets ETF", category: "etfs", basePrice: 152.3, decimals: 2, color: "#0EA5E9", volatility: 0.0018, drift: 0.00008 },
  { id: "gld", symbol: "GLD", name: "Gold Trust ETF", category: "etfs", basePrice: 246.75, decimals: 2, color: "#D4AF37", volatility: 0.0015, drift: 0.00009 },
  { id: "btc", symbol: "BTC", name: "Bitcoin", category: "crypto", basePrice: 98420, decimals: 2, logo: "/crypto/btc.svg", color: "#F7931A", volatility: 0.007, drift: 0.0002 },
  { id: "eth", symbol: "ETH", name: "Ethereum", category: "crypto", basePrice: 3425.8, decimals: 2, logo: "/crypto/eth.svg", color: "#627EEA", volatility: 0.008, drift: 0.00018 },
  { id: "sol", symbol: "SOL", name: "Solana", category: "crypto", basePrice: 198.4, decimals: 2, logo: "/crypto/sol.svg", color: "#9945FF", volatility: 0.01, drift: 0.00022 },
  { id: "xrp", symbol: "XRP", name: "XRP", category: "crypto", basePrice: 2.42, decimals: 4, logo: "/crypto/xrp.svg", color: "#23292F", volatility: 0.009, drift: 0.00015 },
  { id: "eurusd", symbol: "EUR/USD", name: "Euro / US Dollar", category: "forex", basePrice: 1.0842, decimals: 4, color: "#2563EB", volatility: 0.0012, drift: 0.00002 },
  { id: "gbpusd", symbol: "GBP/USD", name: "British Pound / US Dollar", category: "forex", basePrice: 1.2675, decimals: 4, color: "#7C3AED", volatility: 0.0013, drift: 0.00001 },
  { id: "xauusd", symbol: "XAU/USD", name: "Gold Spot", category: "commodities", basePrice: 2648.3, decimals: 2, color: "#D4AF37", volatility: 0.0016, drift: 0.00008 },
  { id: "wti", symbol: "WTI", name: "Crude Oil (WTI)", category: "commodities", basePrice: 71.24, decimals: 2, color: "#334155", volatility: 0.0045, drift: 0.00003 },
  { id: "us30", symbol: "US30", name: "US 30 Index", category: "indices", basePrice: 43210.5, decimals: 2, color: "#0F172A", volatility: 0.002, drift: 0.0001 },
  { id: "nas100", symbol: "NAS100", name: "NASDAQ 100 Index", category: "indices", basePrice: 21540.8, decimals: 2, color: "#7C3AED", volatility: 0.003, drift: 0.00013 },
  { id: "uk100", symbol: "UK100", name: "FTSE 100 Index", category: "indices", basePrice: 8240.25, decimals: 2, color: "#1D4ED8", volatility: 0.0018, drift: 0.00007 },
  { id: "ustbond", symbol: "UST10Y", name: "US Treasury Bond", category: "bonds", basePrice: 97.85, decimals: 2, color: "#0D9488", volatility: 0.0006, drift: 0.00003 },
  { id: "reit", symbol: "REIT", name: "Global Real Estate (REIT)", category: "real_estate", basePrice: 112.4, decimals: 2, color: "#B45309", volatility: 0.0022, drift: 0.00007 },
];

function hashString(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic price path for a seed key. */
export function generateSeries(
  seedKey: string,
  basePrice: number,
  points = 40,
  volatility = 0.004,
  drift = 0,
): number[] {
  const random = mulberry32(hashString(seedKey));
  const series: number[] = [];
  let price = basePrice * (1 - volatility * points * 0.15);
  for (let i = 0; i < points; i += 1) {
    const shock = (random() - 0.5) * 2 * volatility;
    const wave = Math.sin(i / 4) * volatility * 0.4;
    price = Math.max(basePrice * 0.35, price * (1 + shock + wave + drift));
    series.push(price);
  }
  series[series.length - 1] = basePrice;
  return series;
}

export function formatPrice(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return "—";
  if (value >= 1000) {
    return `$${value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  return `$${value.toLocaleString("en-US", {
    minimumFractionDigits: Math.min(decimals, 4),
    maximumFractionDigits: Math.min(decimals, 4),
  })}`;
}

export interface LiveQuote {
  id: string;
  price: number;
  changePct: number;
  series: number[];
}

const POINTS = 36;

function initialQuote(instrument: SimInstrument): LiveQuote {
  const series = generateSeries(
    `mkt-${instrument.id}`,
    instrument.basePrice,
    POINTS,
    instrument.volatility,
    instrument.drift,
  );
  const first = series[0] || instrument.basePrice;
  const last = series[series.length - 1];
  return {
    id: instrument.id,
    price: last,
    changePct: ((last - first) / first) * 100,
    series,
  };
}

/**
 * Live simulated feed for the supplied instruments (or all of them).
 * Returns a map keyed by instrument id and a tick counter.
 */
export function useMarketFeed(
  instruments: SimInstrument[] = SIM_INSTRUMENTS,
  intervalMs = 1800,
): { quotes: Record<string, LiveQuote>; tick: number } {
  const key = useMemo(() => instruments.map((i) => i.id).join(","), [instruments]);
  const [quotes, setQuotes] = useState<Record<string, LiveQuote>>(() => {
    const map: Record<string, LiveQuote> = {};
    for (const instrument of instruments) map[instrument.id] = initialQuote(instrument);
    return map;
  });
  const [tick, setTick] = useState(0);
  const instrumentsRef = useRef(instruments);
  instrumentsRef.current = instruments;

  useEffect(() => {
    const map: Record<string, LiveQuote> = {};
    for (const instrument of instrumentsRef.current) map[instrument.id] = initialQuote(instrument);
    setQuotes(map);
  }, [key]);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setQuotes((current) => {
        const next: Record<string, LiveQuote> = {};
        for (const instrument of instrumentsRef.current) {
          const quote = current[instrument.id] ?? initialQuote(instrument);
          const shock = (Math.random() - 0.5) * 2 * instrument.volatility;
          const price = Math.max(
            instrument.basePrice * 0.35,
            quote.price * (1 + shock + instrument.drift),
          );
          const series = [...quote.series.slice(-(POINTS - 1)), price];
          const first = series[0] || price;
          next[instrument.id] = {
            id: instrument.id,
            price,
            changePct: ((price - first) / first) * 100,
            series,
          };
        }
        return next;
      });
      setTick((value) => value + 1);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);

  return { quotes, tick };
}

/**
 * Live value for a single invested position. The series runs from the entry
 * price so the chart shows the position against where it was bought.
 */
export function useLivePosition({
  seedKey,
  entryPrice,
  units,
  intervalMs = 1600,
}: {
  seedKey: string;
  entryPrice: number;
  units: number;
  intervalMs?: number;
}) {
  const initial = useMemo(() => {
    const series = generateSeries(`pos-${seedKey}`, entryPrice, 40, 0.0035, 0.00015);
    return series;
  }, [seedKey, entryPrice]);

  const [series, setSeries] = useState<number[]>(initial);
  const [price, setPrice] = useState<number>(initial[initial.length - 1]);

  useEffect(() => {
    setSeries(initial);
    setPrice(initial[initial.length - 1]);
  }, [initial]);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setSeries((current) => {
        const last = current[current.length - 1] ?? entryPrice;
        const shock = (Math.random() - 0.5) * 2 * 0.0035;
        const nextPrice = Math.max(entryPrice * 0.4, last * (1 + shock + 0.00015));
        setPrice(nextPrice);
        return [...current.slice(-39), nextPrice];
      });
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [entryPrice, intervalMs]);

  const value = price * units;
  const changePctOffset = units > 0 ? ((value - entryPrice * units) / (entryPrice * units)) * 100 : 0;
  return { series, price, value, changePctOffset };
}
