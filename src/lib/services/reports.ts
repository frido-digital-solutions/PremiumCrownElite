import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { format, startOfMonth, subMonths } from "date-fns";

/** The last `count` calendar months, oldest first. */
function recentMonths(count: number) {
  const months: Date[] = [];
  const cursor = startOfMonth(new Date());
  for (let index = count - 1; index >= 0; index -= 1) {
    months.push(subMonths(cursor, index));
  }
  return months;
}

export type ReportPeriod = 30 | 90 | 365;

export interface ReportSummary {
  totalCreditedIn: number;
  totalPaidOut: number;
  netPosition: number;
  platformBalance: number;
  feesCollected: number;
  grossInvestmentVolume: number;
  returnsCredited: number;
  giftCardValue: number;
  activeCustomers: number;
  newCustomers: number;
  transactionCount: number;
}

export interface SeriesPoint {
  label: string;
  value: number;
  inflow: number;
  outflow: number;
}

function periodStart(days: ReportPeriod) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

/**
 * Aggregate the platform's financial activity for the reporting window.
 * Figures are computed from the ledger — never from marketing copy.
 */
export async function getReportSummary(
  days: ReportPeriod,
): Promise<ReportSummary> {
  const supabase = createAdminClient();
  const since = periodStart(days);

  const [
    { data: transactions },
    { data: accounts },
    { data: profiles },
    { data: investments },
  ] = await Promise.all([
    supabase
      .from("transactions")
      .select("type,status,direction,amount,bucket,created_at")
      .gte("created_at", since)
      .limit(10000),
    supabase
      .from("user_accounts")
      .select(
        "available_balance,reserved_balance,invested_balance,lifetime_deposited,lifetime_withdrawn,lifetime_invested,lifetime_returns",
      )
      .limit(10000),
    supabase
      .from("profiles")
      .select("id,status,created_at")
      .gte("created_at", since)
      .limit(10000),
    supabase
      .from("investments")
      .select("amount,status,realized_return_amount,created_at")
      .gte("created_at", since)
      .limit(10000),
  ]);

  let totalCreditedIn = 0;
  let totalPaidOut = 0;
  let feesCollected = 0;
  let giftCardValue = 0;
  let transactionCount = 0;

  for (const transaction of transactions ?? []) {
    const amount = Number(transaction.amount ?? 0);
    if (transaction.status === "declined" || transaction.status === "reversed") {
      continue;
    }
    transactionCount += 1;

    if (transaction.direction === "credit") {
      totalCreditedIn += amount;
      if (transaction.type === "gift_card_exchange") giftCardValue += amount;
      if (transaction.type === "withdrawal_fee") feesCollected += amount;
      if (transaction.type === "fee") feesCollected += amount;
    } else if (transaction.direction === "debit") {
      totalPaidOut += amount;
      if (transaction.type === "withdrawal_fee") feesCollected += amount;
    }
  }

  let platformBalance = 0;
  let grossInvestmentVolume = 0;
  let returnsCredited = 0;

  for (const account of accounts ?? []) {
    platformBalance +=
      Number(account.available_balance ?? 0) +
      Number(account.reserved_balance ?? 0) +
      Number(account.invested_balance ?? 0);
    grossInvestmentVolume += Number(account.lifetime_invested ?? 0);
    returnsCredited += Number(account.lifetime_returns ?? 0);
  }

  let activeCustomers = 0;
  for (const account of accounts ?? []) {
    if (Number(account.available_balance ?? 0) > 0) activeCustomers += 1;
  }

  const newCustomers = (profiles ?? []).length;
  const activeInvestmentCount = (investments ?? []).filter(
    (investment) => investment.status === "active",
  ).length;

  void activeInvestmentCount;

  return {
    totalCreditedIn,
    totalPaidOut,
    netPosition: totalCreditedIn - totalPaidOut,
    platformBalance,
    feesCollected,
    grossInvestmentVolume,
    returnsCredited,
    giftCardValue,
    activeCustomers,
    newCustomers,
    transactionCount,
  };
}

/** Month-by-month inflow and outflow for the reporting window. */
export async function getCashflowSeries(days: ReportPeriod): Promise<SeriesPoint[]> {
  const supabase = createAdminClient();
  const since = periodStart(days);

  const { data: transactions } = await supabase
    .from("transactions")
    .select("type,status,direction,amount,created_at")
    .gte("created_at", since)
    .limit(10000);

  const months = recentMonths(Math.min(12, Math.ceil(days / 30)));
  const buckets = new Map<string, SeriesPoint>();

  for (const month of months) {
    const key = format(month, "yyyy-MM");
    buckets.set(key, { label: format(month, "MMM yy"), value: 0, inflow: 0, outflow: 0 });
  }

  for (const transaction of transactions ?? []) {
    if (transaction.status === "declined" || transaction.status === "reversed") {
      continue;
    }
    const key = String(transaction.created_at).slice(0, 7);
    const bucket = buckets.get(key);
    if (!bucket) continue;

    const amount = Number(transaction.amount ?? 0);
    if (transaction.direction === "credit") {
      bucket.inflow += amount;
      bucket.value += amount;
    } else if (transaction.direction === "debit") {
      bucket.outflow += amount;
      bucket.value -= amount;
    }
  }

  return [...buckets.values()];
}

/** Breakdown of the transaction mix by type for the reporting window. */
export async function getTransactionMix(
  days: ReportPeriod,
): Promise<{ label: string; value: number }[]> {
  const supabase = createAdminClient();
  const since = periodStart(days);

  const { data: transactions } = await supabase
    .from("transactions")
    .select("type,status,amount,direction")
    .gte("created_at", since)
    .limit(10000);

  const totals = new Map<string, number>();

  for (const transaction of transactions ?? []) {
    if (transaction.status === "declined" || transaction.status === "reversed") {
      continue;
    }
    if (transaction.direction !== "credit") continue;
    const type = String(transaction.type);
    totals.set(type, (totals.get(type) ?? 0) + Number(transaction.amount ?? 0));
  }

  return [...totals.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
}

/** The plans that attracted the most capital in the reporting window. */
export async function getTopPlans(
  days: ReportPeriod,
): Promise<{ label: string; value: number; count: number }[]> {
  const supabase = createAdminClient();
  const since = periodStart(days);

  const { data: investments } = await supabase
    .from("investments")
    .select("amount, plan_id, created_at")
    .gte("created_at", since)
    .limit(10000);

  const totals = new Map<string, { value: number; count: number }>();

  for (const investment of investments ?? []) {
    const planId = String(investment.plan_id);
    const current = totals.get(planId) ?? { value: 0, count: 0 };
    current.value += Number(investment.amount ?? 0);
    current.count += 1;
    totals.set(planId, current);
  }

  if (!totals.size) return [];

  const { data: plans } = await supabase
    .from("investment_plans")
    .select("id,name")
    .in(
      "id",
      [...totals.keys()],
    );

  const names = new Map((plans ?? []).map((plan) => [plan.id, plan.name]));

  return [...totals.entries()]
    .map(([id, entry]) => ({
      label: names.get(id) ?? "Retired plan",
      value: entry.value,
      count: entry.count,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);
}

/** New customer registrations per month. */
export async function getRegistrationSeries(
  days: ReportPeriod,
): Promise<{ label: string; value: number }[]> {
  const supabase = createAdminClient();
  const since = periodStart(days);

  const { data: profiles } = await supabase
    .from("profiles")
    .select("created_at")
    .gte("created_at", since)
    .limit(10000);

  const months = recentMonths(Math.min(12, Math.ceil(days / 30)));
  const buckets = new Map<string, number>();

  for (const month of months) {
    buckets.set(format(month, "yyyy-MM"), 0);
  }

  for (const profile of profiles ?? []) {
    const key = String(profile.created_at).slice(0, 7);
    if (buckets.has(key)) {
      buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }
  }

  return [...buckets.entries()].map(([key, value]) => ({
    label: format(new Date(`${key}-01`), "MMM yy"),
    value,
  }));
}

/** The most-used deposit rails in the reporting window. */
export async function getDepositRailBreakdown(
  days: ReportPeriod,
): Promise<{ label: string; value: number }[]> {
  const supabase = createAdminClient();
  const since = periodStart(days);

  const { data: requests } = await supabase
    .from("deposit_requests")
    .select("deposit_method_id,status,amount")
    .gte("created_at", since)
    .limit(10000);

  const { data: methods } = await supabase
    .from("deposit_methods")
    .select("id,name");

  const names = new Map((methods ?? []).map((method) => [method.id, method.name]));
  const totals = new Map<string, number>();

  for (const request of requests ?? []) {
    if (request.status !== "approved" && request.status !== "completed") continue;
    const id = String(request.deposit_method_id);
    const label = names.get(id) ?? "Other rail";
    totals.set(label, (totals.get(label) ?? 0) + Number(request.amount ?? 0));
  }

  return [...totals.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
}

export { periodStart, startOfMonth };
