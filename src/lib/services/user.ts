import "server-only";

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { settleDueInvestmentsForUser } from "@/lib/services/investments";
import type {
  DepositRequest,
  FinancialSummary,
  GiftCardExchangeRequest,
  Investment,
  Notification,
  Transaction,
  UserAccount,
  UserSettings,
  WithdrawalRequest,
} from "@/lib/types";

/** The caller's account row. */
export const getUserAccount = cache(
  async (userId: string): Promise<UserAccount | null> => {
    const supabase = await createClient();
    const { data } = await supabase
      .from("user_accounts")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    return (data as UserAccount | null) ?? null;
  },
);

/** Aggregate dashboard figures, calculated by the database. */
export const getFinancialSummary = cache(
  async (userId: string): Promise<FinancialSummary | null> => {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("fn_user_financial_summary", {
      p_user_id: userId,
    });

    if (error) {
      console.error("[summary] failed:", error.message);
      return null;
    }
    return (data as FinancialSummary | null) ?? null;
  },
);

export const getUserSettings = cache(
  async (userId: string): Promise<UserSettings | null> => {
    const supabase = await createClient();
    const { data } = await supabase
      .from("user_settings")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    return (data as UserSettings | null) ?? null;
  },
);

export interface TransactionFilters {
  type?: string;
  status?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export const getTransactions = cache(
  async (userId: string, filters: TransactionFilters = {}) => {
    const supabase = await createClient();
    const page = Math.max(1, filters.page ?? 1);
    const pageSize = Math.min(100, Math.max(10, filters.pageSize ?? 20));
    const from = (page - 1) * pageSize;

    let query = supabase
      .from("transactions")
      .select("*", { count: "exact" })
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .range(from, from + pageSize - 1);

    if (filters.type && filters.type !== "all") query = query.eq("type", filters.type);
    if (filters.status && filters.status !== "all") {
      query = query.eq("status", filters.status);
    }
    if (filters.search) {
      query = query.or(
        `reference.ilike.%${filters.search}%,description.ilike.%${filters.search}%`,
      );
    }

    const { data, count } = await query;

    return {
      rows: (data ?? []) as Transaction[],
      count: count ?? 0,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil((count ?? 0) / pageSize)),
    };
  },
);

export const getInvestments = cache(async (userId: string) => {
  await settleDueInvestmentsForUser(userId);
  const supabase = await createClient();
  const { data } = await supabase
    .from("investments")
    .select(
      "*, plan:investment_plans(id, name, slug, risk_level, duration_days), asset:market_assets(id, slug, symbol, name, category, logo_url, accent_color, base_price, price_decimals, min_return_rate, max_return_rate, duration_days, risk_level)",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  return (data ?? []) as Investment[];
});

export const getInvestment = cache(async (userId: string, id: string) => {
  await settleDueInvestmentsForUser(userId);
  const supabase = await createClient();
  const { data } = await supabase
    .from("investments")
    .select(
      "*, plan:investment_plans(*), asset:market_assets(*), records:investment_records(*)",
    )
    .eq("user_id", userId)
    .eq("id", id)
    .maybeSingle();
  return data as Investment | null;
});

export const getNotifications = cache(
  async (userId: string, limit = 50) => {
    const supabase = await createClient();
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);
    return (data ?? []) as Notification[];
  },
);

export const getUnreadNotificationCount = cache(async (userId: string) => {
  const supabase = await createClient();
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("read_at", null);
  return count ?? 0;
});

export const getPendingRequests = cache(async (userId: string) => {
  const supabase = await createClient();

  // Unpaid crypto payment windows that have passed are closed so they never
  // show as pending or offer a resume link again.
  const nowIso = new Date().toISOString();
  await createAdminClient()
    .from("deposit_requests")
    .update({ status: "expired", updated_at: nowIso })
    .eq("user_id", userId)
    .eq("method_type", "crypto")
    .eq("status", "pending")
    .is("payment_reference", null)
    .not("expires_at", "is", null)
    .lte("expires_at", nowIso);

  const [deposits, withdrawals, gifts] = await Promise.all([
    supabase
      .from("deposit_requests")
      .select("*")
      .eq("user_id", userId)
      .in("status", ["pending", "under_review", "info_requested"])
      .order("created_at", { ascending: false }),
    supabase
      .from("withdrawal_requests")
      .select("*")
      .eq("user_id", userId)
      .in("status", ["pending", "under_review", "info_requested", "approved", "processing"])
      .order("created_at", { ascending: false }),
    supabase
      .from("gift_card_exchange_requests")
      .select("*")
      .eq("user_id", userId)
      .in("status", ["pending", "under_review", "info_requested"])
      .order("created_at", { ascending: false }),
  ]);

  return {
    deposits: (deposits.data ?? []) as DepositRequest[],
    withdrawals: (withdrawals.data ?? []) as WithdrawalRequest[],
    giftCards: (gifts.data ?? []) as GiftCardExchangeRequest[],
  };
});

/** Monthly activity for the dashboard chart. */
export const getActivitySeries = cache(async (userId: string, months = 6) => {
  const supabase = await createClient();

  const { data } = await supabase
    .from("transactions")
    .select("amount, direction, type, created_at")
    .eq("user_id", userId)
    .gte("created_at", new Date(Date.now() - months * 30 * 86400000).toISOString())
    .order("created_at", { ascending: true });

  const buckets = new Map<string, { credits: number; debits: number }>();

  for (let i = months - 1; i >= 0; i -= 1) {
    const date = new Date();
    date.setMonth(date.getMonth() - i);
    buckets.set(date.toISOString().slice(0, 7), { credits: 0, debits: 0 });
  }

  for (const row of data ?? []) {
    const key = String(row.created_at).slice(0, 7);
    const bucket = buckets.get(key);
    if (!bucket) continue;
    if (row.direction === "credit") bucket.credits += Number(row.amount ?? 0);
    else bucket.debits += Number(row.amount ?? 0);
  }

  return [...buckets.entries()].map(([month, value]) => {
    const date = new Date(`${month}-01`);
    return {
      label: date.toLocaleDateString("en-US", { month: "short" }),
      credits: Math.round(value.credits * 100) / 100,
      debits: Math.round(value.debits * 100) / 100,
      value: Math.round((value.credits + value.debits) * 100) / 100,
    };
  });
});

export interface PortfolioPoint {
  /** YYYY-MM-DD */
  date: string;
  /** Short axis label, e.g. "Jan". */
  label: string;
  /** Total value across every balance bucket at that point in time. */
  value: number;
}

/**
 * Total account value at the end of each month, rebuilt from the ledger.
 *
 * `ledger_entries.balance_after` is the balance of the affected bucket after
 * the entry was applied, so the portfolio value at any point is the sum of
 * the most recent `balance_after` for each bucket. No value is estimated —
 * if the customer has no ledger activity the series is empty.
 */
export const getPortfolioSeries = cache(
  async (userId: string, months = 12): Promise<PortfolioPoint[]> => {
    const supabase = await createClient();

    const { data } = await supabase
      .from("ledger_entries")
      .select("bucket, balance_after, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: true });

    const entries = data ?? [];
    if (!entries.length) return [];

    // Month boundaries, oldest first.
    const boundaries: { key: string; label: string; end: number }[] = [];
    for (let i = months - 1; i >= 0; i -= 1) {
      const date = new Date();
      date.setDate(1);
      date.setMonth(date.getMonth() - i);
      const end = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
      boundaries.push({
        key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
        label: date.toLocaleDateString("en-US", { month: "short" }),
        end: end.getTime(),
      });
    }

    const bucketBalances = new Map<string, number>();
    const points: PortfolioPoint[] = [];
    let cursor = 0;

    for (const boundary of boundaries) {
      while (
        cursor < entries.length &&
        new Date(String(entries[cursor].created_at)).getTime() <= boundary.end
      ) {
        const entry = entries[cursor];
        bucketBalances.set(String(entry.bucket), Number(entry.balance_after ?? 0));
        cursor += 1;
      }

      let total = 0;
      for (const value of bucketBalances.values()) total += value;

      points.push({
        date: boundary.key,
        label: boundary.label,
        value: Math.round(total * 100) / 100,
      });
    }

    // A month with no activity still carries the previous balance forward.
    return points;
  },
);
