import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge conditional class names with Tailwind conflict resolution. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format a numeric amount with a currency symbol and 2 decimals. */
export function formatCurrency(
  amount: number | string | null | undefined,
  currency = "USD",
  options: { compact?: boolean; decimals?: number } = {},
) {
  const value = Number(amount ?? 0);
  const decimals = options.decimals ?? 2;

  if (options.compact && Math.abs(value) >= 1000) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value);
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number.isFinite(value) ? value : 0);
}

/** Format a plain number (no currency symbol). */
export function formatNumber(
  value: number | string | null | undefined,
  decimals = 0,
) {
  const n = Number(value ?? 0);
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number.isFinite(n) ? n : 0);
}

/** Format a percentage value, e.g. 3.5 -> "3.50%". */
export function formatPercent(
  value: number | string | null | undefined,
  decimals = 2,
) {
  const n = Number(value ?? 0);
  return `${n.toFixed(decimals)}%`;
}

const DATE_FMT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const DATE_TIME_FMT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const TIME_FMT = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
});

export function formatDate(value: string | Date | null | undefined) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : DATE_FMT.format(d);
}

export function formatDateTime(value: string | Date | null | undefined) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : DATE_TIME_FMT.format(d);
}

export function formatTime(value: string | Date | null | undefined) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : TIME_FMT.format(d);
}

/** Relative time such as "3 minutes ago". */
export function formatRelative(value: string | Date | null | undefined) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";

  const diff = d.getTime() - Date.now();
  const abs = Math.abs(diff);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31536000000],
    ["month", 2592000000],
    ["day", 86400000],
    ["hour", 3600000],
    ["minute", 60000],
    ["second", 1000],
  ];

  const rtf = new Intl.RelativeTimeFormat("en-US", { numeric: "auto" });
  for (const [unit, ms] of units) {
    if (abs >= ms) return rtf.format(Math.round(diff / ms), unit);
  }
  return "just now";
}

/** Days between two dates (may be negative). */
export function daysBetween(from: string | Date, to: string | Date) {
  const a = new Date(from).getTime();
  const b = new Date(to).getTime();
  return Math.round((b - a) / 86400000);
}

/** Human friendly duration such as "90 days" or "3 months". */
export function formatDuration(days: number | null | undefined) {
  const d = Number(days ?? 0);
  if (!Number.isFinite(d) || d <= 0) return "—";
  if (d === 1) return "1 day";
  if (d < 30) return `${d} days`;
  if (d % 365 === 0) {
    const years = d / 365;
    return `${years} ${years === 1 ? "year" : "years"}`;
  }
  if (d % 30 === 0) {
    const months = d / 30;
    return `${months} ${months === 1 ? "month" : "months"}`;
  }
  return `${d} days`;
}

/** Initials for avatar fallbacks. */
export function initials(name: string | null | undefined) {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase();
}

/** Mask a gift card code for display: ****-****-1234 */
export function maskCode(code: string | null | undefined, visible = 4) {
  if (!code) return "—";
  const clean = code.replace(/\s/g, "");
  if (clean.length <= visible) return "•".repeat(clean.length);
  return `${"•".repeat(Math.max(clean.length - visible, 4))}${clean.slice(-visible)}`;
}

/** Convert a human file name into a safe storage path segment. */
export function slugifyFileName(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Build a query string, dropping undefined / empty values. */
export function buildQuery(params: Record<string, string | number | boolean | undefined | null>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

/** Truncate a string with an ellipsis. */
export function truncate(text: string, length = 80) {
  if (!text) return "";
  return text.length <= length ? text : `${text.slice(0, length - 1)}…`;
}

/** Title-case a slug: "gift-card-exchange" -> "Gift Card Exchange". */
export function titleCase(value: string) {
  return value
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Uppercase the first letter of a sentence. */
export function sentenceCase(value: string) {
  if (!value) return "";
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/** Clamp a number between a min and max. */
export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

/** Parse a JSON string safely. */
export function safeJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}
