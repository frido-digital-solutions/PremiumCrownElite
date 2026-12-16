import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  Gift,
  Landmark,
  LifeBuoy,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { AreaTrendChart, BarTrendChart } from "@/components/charts/financial-charts";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { StatCard } from "@/components/ui/card";
import { createAdminClient } from "@/lib/supabase/admin";
import { countSupportTicketsAwaitingAdmin } from "@/app/actions/admin";
import { formatCurrency, formatDateTime, formatRelative } from "@/lib/utils";
import { TRANSACTION_TYPE_LABELS } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Admin dashboard",
  description: "Platform statistics, pending approvals and recent activity.",
};

function daysAgo(days: number) {
  return new Date(Date.now() - days * 86400000).toISOString();
}

export default async function AdminDashboardPage() {
  const supabase = createAdminClient();

  const thirtyDaysAgo = daysAgo(30);
  const sevenDaysAgo = daysAgo(7);

  const [
    usersCount,
    verifiedCount,
    activeCount,
    newUsers,
    deposits,
    pendingDeposits,
    giftCards,
    pendingGiftCards,
    activeInvestments,
    completedInvestments,
    pendingWithdrawals,
    completedWithdrawals,
    ticketsAwaitingAdmin,
    recentTransactions,
    recentActivity,
  ] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("is_email_verified", true),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("status", "active"),
    supabase
      .from("profiles")
      .select("id, email, first_name, last_name, created_at")
      .gte("created_at", thirtyDaysAgo)
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("deposit_requests")
      .select("amount, status, created_at")
      .gte("created_at", thirtyDaysAgo),
    supabase
      .from("deposit_requests")
      .select("id", { count: "exact", head: true })
      .in("status", ["pending", "under_review", "info_requested"]),
    supabase
      .from("gift_card_exchange_requests")
      .select("approved_value, status, created_at")
      .gte("created_at", thirtyDaysAgo),
    supabase
      .from("gift_card_exchange_requests")
      .select("id", { count: "exact", head: true })
      .in("status", ["pending", "under_review", "info_requested"]),
    supabase
      .from("investments")
      .select("id", { count: "exact", head: true })
      .eq("status", "active"),
    supabase
      .from("investments")
      .select("id", { count: "exact", head: true })
      .eq("status", "completed"),
    supabase
      .from("withdrawal_requests")
      .select("id", { count: "exact", head: true })
      .in("status", ["pending", "under_review", "approved", "processing"]),
    supabase
      .from("withdrawal_requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "paid"),
    // The same helper that feeds the sidebar badge, so the two always agree.
    countSupportTicketsAwaitingAdmin(),
    supabase
      .from("transactions")
      .select("*, profiles!inner(email, first_name, last_name)")
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("activity_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  const depositRows = deposits.data ?? [];
  const giftRows = giftCards.data ?? [];

  const totalDeposited = depositRows
    .filter((row) => ["approved", "completed"].includes(String(row.status)))
    .reduce((sum, row) => sum + Number(row.amount ?? 0), 0);

  const totalGiftValue = giftRows
    .filter((row) => ["approved", "completed"].includes(String(row.status)))
    .reduce((sum, row) => sum + Number(row.approved_value ?? 0), 0);

  // Daily series for the last 14 days.
  const days: { label: string; value: number; secondary?: number }[] = [];
  for (let i = 13; i >= 0; i -= 1) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - i);
    const next = new Date(date);
    next.setDate(next.getDate() + 1);

    const inRange = depositRows.filter((row) => {
      const created = new Date(String(row.created_at));
      return created >= date && created < next;
    });

    const users = (newUsers.data ?? []).filter((row) => {
      const created = new Date(String(row.created_at));
      return created >= date && created < next;
    });

    days.push({
      label: date.toLocaleDateString("en-US", { day: "numeric", month: "short" }),
      value: inRange.reduce((sum, row) => sum + Number(row.amount ?? 0), 0),
      secondary: users.length,
    });
  }

  const newUserCount = newUsers.data?.length ?? 0;

  const stats = [
    {
      label: "Registered users",
      value: (usersCount.count ?? 0).toLocaleString("en-US"),
      hint: `${verifiedCount.count ?? 0} verified`,
      icon: <Users className="size-[18px]" aria-hidden />,
      tone: "brand" as const,
    },
    {
      label: "Active users",
      value: (activeCount.count ?? 0).toLocaleString("en-US"),
      hint: `${newUserCount} new this month`,
      icon: <UserPlus className="size-[18px]" aria-hidden />,
      tone: "positive" as const,
    },
    {
      label: "Total deposits",
      value: formatCurrency(totalDeposited, "USD", { compact: true }),
      hint: `${pendingDeposits.count ?? 0} pending approval`,
      icon: <Landmark className="size-[18px]" aria-hidden />,
      tone: "info" as const,
    },
    {
      label: "Gift card volume",
      value: formatCurrency(totalGiftValue, "USD", { compact: true }),
      hint: `${pendingGiftCards.count ?? 0} awaiting review`,
      icon: <Gift className="size-[18px]" aria-hidden />,
      tone: "brand" as const,
    },
    {
      label: "Active investments",
      value: (activeInvestments.count ?? 0).toLocaleString("en-US"),
      hint: `${completedInvestments.count ?? 0} completed`,
      icon: <TrendingUp className="size-[18px]" aria-hidden />,
      tone: "positive" as const,
    },
    {
      label: "Pending withdrawals",
      value: (pendingWithdrawals.count ?? 0).toLocaleString("en-US"),
      hint: `${completedWithdrawals.count ?? 0} paid out`,
      icon: <Wallet className="size-[18px]" aria-hidden />,
      tone: "negative" as const,
    },
  ];

  const pendingApprovals = [
    {
      label: "Deposit requests awaiting verification",
      count: pendingDeposits.count ?? 0,
      href: "/admin/deposits",
      icon: Landmark,
    },
    {
      label: "Gift card exchanges awaiting review",
      count: pendingGiftCards.count ?? 0,
      href: "/admin/gift-cards",
      icon: Gift,
    },
    {
      label: "Withdrawals awaiting a decision",
      count: pendingWithdrawals.count ?? 0,
      href: "/admin/withdrawals",
      icon: Wallet,
    },
    {
      label: "Support tickets awaiting a reply",
      count: ticketsAwaitingAdmin,
      href: "/admin/support",
      icon: LifeBuoy,
    },
  ];

  const totalPending = pendingApprovals.reduce((sum, item) => sum + item.count, 0);

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="Platform overview"
        description="Live figures from the ledger, the request queue and the activity log."
        actions={
          <Link
            href="/admin/reports"
            className="rounded-lg border border-line bg-surface px-3.5 py-2 text-[13px] font-medium text-body transition-colors hover:bg-surface-2"
          >
            View reports
          </Link>
        }
      />

      {totalPending > 0 ? (
        <div className="mb-6 flex items-start gap-3 rounded-card border border-amber-200 bg-amber-50 px-4 py-3.5">
          <AlertTriangle
            className="mt-0.5 size-[18px] shrink-0 text-amber-600"
            aria-hidden
          />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-amber-900">
              {totalPending} item{totalPending === 1 ? "" : "s"} waiting for you
            </p>
            <p className="mt-0.5 text-[12.5px] text-amber-800">
              Balances only change once the relevant request has been verified
              and approved.
            </p>
          </div>
        </div>
      ) : null}

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {stats.map((stat) => (
          <StatCard
            key={stat.label}
            label={stat.label}
            value={stat.value}
            hint={stat.hint}
            icon={stat.icon}
            tone={stat.tone}
          />
        ))}
      </div>

      {/* Charts */}
      <div className="mt-6 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Deposit volume</CardTitle>
              <p className="mt-0.5 text-[12.5px] text-muted">
                Deposits submitted over the last fourteen days.
              </p>
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <AreaTrendChart data={days} height={260} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>New registrations</CardTitle>
              <p className="mt-0.5 text-[12.5px] text-muted">
                Accounts created over the last fourteen days.
              </p>
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <BarTrendChart data={days} height={260} color="var(--vc-accent)" />
          </CardContent>
        </Card>
      </div>

      {/* Pending approvals + activity */}
      <div className="mt-6 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Pending approvals</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ul className="divide-y divide-line">
                {pendingApprovals.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.label}>
                      <Link
                        href={item.href}
                        className="flex items-center gap-3.5 px-5 py-3.5 transition-colors hover:bg-surface-2"
                      >
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-brand-strong">
                          <Icon className="size-4" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1 text-[13px] text-body">
                          {item.label}
                        </span>
                        <Badge tone={item.count > 0 ? "warning" : "muted"}>
                          {item.count}
                        </Badge>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent transactions</CardTitle>
              <Link
                href="/admin/transactions"
                className="text-[12.5px] font-medium text-brand hover:text-brand-strong"
              >
                View all
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {recentTransactions.data?.length ? (
                <ul className="divide-y divide-line">
                  {recentTransactions.data.map((transaction) => {
                    const profile = transaction.profiles as unknown as {
                      email?: string;
                      first_name?: string;
                    };
                    return (
                      <li
                        key={transaction.id}
                        className="flex items-center gap-3.5 px-5 py-3"
                      >
                        <span
                          className={
                            transaction.direction === "credit"
                              ? "flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-accent-strong"
                              : "flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-muted"
                          }
                        >
                          {transaction.direction === "credit" ? (
                            <ArrowDownLeft className="size-4" aria-hidden />
                          ) : (
                            <ArrowUpRight className="size-4" aria-hidden />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12.5px] font-medium text-body">
                            {TRANSACTION_TYPE_LABELS[transaction.type] ??
                              transaction.type}
                            <span className="ml-2 font-normal text-muted">
                              {profile?.email ?? "—"}
                            </span>
                          </p>
                          <p className="truncate text-[11px] text-muted tabular">
                            {transaction.reference} ·{" "}
                            {formatRelative(transaction.created_at)}
                          </p>
                        </div>
                        <span className="shrink-0 text-[12.5px] font-semibold text-body tabular">
                          {formatCurrency(transaction.amount)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EmptyState
                  compact
                  title="No transactions yet"
                  description="Ledger entries appear here as soon as the first request is processed."
                />
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent registrations</CardTitle>
              <Link
                href="/admin/users"
                className="text-[12.5px] font-medium text-brand hover:text-brand-strong"
              >
                View all
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {newUsers.data?.length ? (
                <ul className="divide-y divide-line">
                  {newUsers.data.map((row) => (
                    <li key={row.id} className="px-5 py-3">
                      <Link
                        href={`/admin/users/${row.id}`}
                        className="block truncate text-[12.5px] font-medium text-body hover:text-brand"
                      >
                        {row.first_name} {row.last_name}
                      </Link>
                      <p className="truncate text-[11px] text-muted">{row.email}</p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {formatRelative(row.created_at)}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  compact
                  title="No new registrations"
                  description="New accounts will appear here."
                />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent activity</CardTitle>
              <Link
                href="/admin/logs"
                className="text-[12.5px] font-medium text-brand hover:text-brand-strong"
              >
                View log
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {recentActivity.data && recentActivity.data.length ? (
                <ul className="divide-y divide-line">
                  {recentActivity.data.map((row) => (
                    <li key={String(row.id)} className="px-5 py-3">
                      <p className="truncate text-[12.5px] text-body">
                        {String(row.description ?? row.action ?? "")}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {String(row.admin_email ?? "system")} ·{" "}
                        {formatDateTime(String(row.created_at))}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  compact
                  icon={<Clock className="size-5" aria-hidden />}
                  title="No activity recorded"
                  description="Administrator actions are logged here."
                />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
