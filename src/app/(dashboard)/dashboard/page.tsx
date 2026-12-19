import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Bell,
  Gift,
  LifeBuoy,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { AreaTrendChart } from "@/components/charts/financial-charts";
import {
  AllocationBreakdown,
  MarketTicker,
  PortfolioPerformancePanel,
} from "@/components/dashboard/portfolio-visuals";
import { PageHeader } from "@/components/dashboard/page-header";
import { LiveMarketBoard } from "@/components/dashboard/live-markets";
import { DepositsInProgress } from "@/components/dashboard/deposits-in-progress";
import { Alert } from "@/components/ui/alert";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Progress } from "@/components/ui/skeleton";
import { buttonStyles } from "@/components/ui/button-styles";
import { getSessionProfile } from "@/lib/supabase/server";
import {
  getActivitySeries,
  getFinancialSummary,
  getInvestments,
  getNotifications,
  getPendingRequests,
  getPortfolioSeries,
  getTransactions,
} from "@/lib/services/user";
import { getMarketSnapshot } from "@/lib/services/market";
import { hasTransactionPin } from "@/lib/services/transaction-pin";
import {
  daysBetween,
  formatCurrency,
  formatRelative,
  TREND_LABEL,
} from "@/components/dashboard/dashboard-helpers";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your account overview, balances and recent activity.",
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string }>;
}) {
  const { user, profile } = await getSessionProfile();
  if (!user) return null;

  // A customer who has confirmed their email but has not completed the
  // account setup questionnaire is sent to the wizard.
  if (profile?.is_email_verified && !profile?.onboarding_completed_at) {
    redirect("/onboarding");
  }

  const [
    summary,
    transactions,
    investments,
    notifications,
    pending,
    activity,
    portfolio,
    market,
    hasPin,
  ] = await Promise.all([
    getFinancialSummary(user.id),
    getTransactions(user.id, { pageSize: 6 }),
    getInvestments(user.id),
    getNotifications(user.id, 5),
    getPendingRequests(user.id),
    getActivitySeries(user.id),
    getPortfolioSeries(user.id, 12),
    getMarketSnapshot(),
    hasTransactionPin(user.id),
  ]);

  const firstName = profile?.first_name ?? "";
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const activeInvestments = investments.filter(
    (investment) =>
      investment.status === "active" || investment.status === "pending",
  );
  const completedInvestments = investments.filter(
    (investment) => investment.status === "completed",
  );

  const pendingTotal =
    pending.deposits.length + pending.withdrawals.length + pending.giftCards.length;

  const quickActions = [
    { href: "/dashboard/deposit", label: "Deposit", icon: Wallet, tone: "brand" },
    {
      href: "/dashboard/gift-cards",
      label: "Exchange gift card",
      icon: Gift,
      tone: "violet",
    },
    {
      href: "/dashboard/investments",
      label: "Invest",
      icon: TrendingUp,
      tone: "positive",
    },
    {
      href: "/dashboard/withdraw",
      label: "Withdraw",
      icon: ArrowLeftRight,
      tone: "info",
    },
    {
      href: "/dashboard/support",
      label: "Support",
      icon: LifeBuoy,
      tone: "neutral",
    },
  ] as const;

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title={`${greeting}${firstName ? `, ${firstName}` : ""}`}
        description="Here is the current state of your account, including everything still waiting to be verified."
      />

      {!profile?.is_email_verified ? (
        <Alert
          tone="warning"
          title="Verify your email address"
          className="mb-6"
          action={
            <Link
              href="/verify-email"
              className="text-[13px] font-semibold text-amber-800 underline underline-offset-4"
            >
              Resend the link
            </Link>
          }
        >
          Some features stay locked until your email address is confirmed.
        </Alert>
      ) : null}

      {!hasPin ? (
        <Alert
          tone="warning"
          title="Set your transaction PIN"
          className="mb-6"
          action={
            <Link
              href="/dashboard/settings"
              className="text-[13px] font-semibold text-amber-800 underline underline-offset-4"
            >
              Set it now
            </Link>
          }
        >
          Your 4-digit transaction PIN authorises every withdrawal, investment
          and deposit. It is not set on this account yet.
        </Alert>
      ) : null}

      {/* Balance hero */}
      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className="relative overflow-hidden rounded-panel bg-ink p-6 shadow-panel sm:p-7">
          <div className="surface-grid absolute inset-0 opacity-[0.14]" aria-hidden />
          <div
            className="absolute -right-20 -top-20 size-[320px] rounded-full opacity-30 blur-[90px]"
            style={{
              background: "radial-gradient(circle, var(--vc-brand), transparent 65%)",
            }}
            aria-hidden
          />

          <div className="relative">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
              Total balance
            </p>
            <p className="mt-2.5 text-[34px] font-semibold leading-none tracking-tight text-white tabular sm:text-[40px]">
              {formatCurrency(summary?.total_balance ?? 0)}
            </p>

            <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/10 pt-5">
              {[
                {
                  label: "Available",
                  value: summary?.available_balance ?? 0,
                  tone: "text-accent",
                },
                {
                  label: "Reserved",
                  value: summary?.reserved_balance ?? 0,
                  tone: "text-brand",
                },
                {
                  label: "Invested",
                  value: summary?.invested_balance ?? 0,
                  tone: "text-sky-300",
                },
              ].map((item) => (
                <div key={item.label}>
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                    {item.label}
                  </p>
                  <p className={`mt-1 text-[15px] font-semibold tabular ${item.tone}`}>
                    {formatCurrency(item.value)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Account summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { label: "Total deposited", value: summary?.lifetime_deposited ?? 0 },
              { label: "Total invested", value: summary?.lifetime_invested ?? 0 },
              {
                label: "Realised returns",
                value: summary?.lifetime_returns ?? 0,
                positive: (summary?.lifetime_returns ?? 0) > 0,
              },
              { label: "Total withdrawn", value: summary?.lifetime_withdrawn ?? 0 },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-3 text-[13px]"
              >
                <span className="text-muted">{row.label}</span>
                <span
                  className={
                    row.positive
                      ? "font-semibold text-accent-strong tabular"
                      : "font-semibold text-body tabular"
                  }
                >
                  {formatCurrency(row.value)}
                </span>
              </div>
            ))}

            <div className="!mt-4 border-t border-line pt-4">
              <Link
                href="/dashboard/transactions"
                className="text-[13px] font-medium text-brand transition-colors hover:text-brand-strong"
              >
                View full transaction history →
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pending work */}
      {pendingTotal > 0 ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <PendingCard
            label="Pending deposits"
            count={pending.deposits.length}
            amount={summary?.pending_deposits ?? 0}
            href="/dashboard/transactions"
          />
          <PendingCard
            label="Pending withdrawals"
            count={pending.withdrawals.length}
            amount={summary?.pending_withdrawals ?? 0}
            href="/dashboard/transactions"
          />
          <PendingCard
            label="Gift cards in review"
            count={pending.giftCards.length}
            amount={null}
            href="/dashboard/gift-cards"
          />
        </div>
      ) : null}

      {/* Payments in progress */}
      {pending.deposits.length ? (
        <div className="mt-4">
          <DepositsInProgress deposits={pending.deposits} />
        </div>
      ) : null}

      {/* Quick actions */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.href}
              href={action.href}
              className="group flex flex-col items-start gap-3 rounded-card border border-line bg-surface p-4 shadow-card transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-panel"
            >
              <span className="flex size-9 items-center justify-center rounded-lg bg-surface-2 text-brand-strong transition-colors group-hover:bg-brand group-hover:text-ink">
                <Icon className="size-[17px]" aria-hidden />
              </span>
              <span className="text-[13px] font-medium text-body">{action.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Portfolio performance + allocation + market */}
      <div className="mt-6 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <PortfolioPerformancePanel data={portfolio} />

        <div className="space-y-4">
          <AllocationBreakdown
            data={[
              {
                label: "Available",
                value: Number(summary?.available_balance ?? 0),
                color: "var(--vc-gold)",
              },
              {
                label: "Invested",
                value: Number(summary?.invested_balance ?? 0),
                color: "var(--vc-accent)",
              },
              {
                label: "Reserved",
                value: Number(summary?.reserved_balance ?? 0),
                color: "#38bdf8",
              },
            ]}
          />
          <MarketTicker snapshot={market} />
        </div>
      </div>

      {/* Live markets */}
      <div className="mt-6">
        <LiveMarketBoard />
      </div>

      {/* Chart + investments */}
      <div className="mt-6 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Financial activity</CardTitle>
              <p className="mt-0.5 text-[12.5px] text-muted">
                Money in and out over the last six months.
              </p>
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            {activity.some((point) => point.value > 0) ? (
              <AreaTrendChart data={activity} height={250} />
            ) : (
              <EmptyState
                compact
                icon={<ArrowUpRight className="size-6" aria-hidden />}
                title="No activity yet"
                description="Once you make a deposit, exchange or investment your activity will appear here."
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Active investments</CardTitle>
            <Link
              href="/dashboard/investments"
              className="text-[12.5px] font-medium text-brand hover:text-brand-strong"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {activeInvestments.length ? (
              <ul className="space-y-4">
                {activeInvestments.slice(0, 4).map((investment) => {
                  const plan = investment.plan as { name?: string } | null;
                  const asset = investment.asset as { name?: string } | null | undefined;
                  const title = plan?.name ?? asset?.name ?? "Investment";
                  const elapsed = daysBetween(
                    investment.start_date,
                    investment.expected_maturity_date,
                  );
                  const passed = Math.max(
                    0,
                    daysBetween(investment.start_date, new Date()),
                  );
                  const progress = elapsed > 0 ? (passed / elapsed) * 100 : 0;

                  return (
                    <li key={investment.id}>
                      <Link
                        href={`/dashboard/investments/${investment.id}`}
                        className="block rounded-lg p-2 transition-colors hover:bg-surface-2"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-[13.5px] font-medium text-body">
                              {title}
                            </p>
                            <p className="mt-0.5 text-[11.5px] text-muted tabular">
                              {investment.reference}
                            </p>
                          </div>
                          <StatusBadge status={investment.status} />
                        </div>
                        <div className="mt-2.5 flex items-center justify-between gap-3">
                          <Progress value={progress} className="flex-1" />
                          <span className="shrink-0 text-[12px] font-semibold text-body tabular">
                            {formatCurrency(investment.amount)}
                          </span>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState
                compact
                icon={<TrendingUp className="size-5" aria-hidden />}
                title="No active investments"
                description="Browse the published plans and subscribe from your investments page."
                action={
                  <Link
                    href="/dashboard/investments"
                    className={buttonStyles({ variant: "secondary", size: "sm" })}
                  >
                    View plans
                  </Link>
                }
              />
            )}

            {completedInvestments.length ? (
              <p className="mt-4 border-t border-line pt-4 text-[12.5px] text-muted">
                {completedInvestments.length} completed investment
                {completedInvestments.length === 1 ? "" : "s"} ·{" "}
                <span className="font-semibold text-accent-strong tabular">
                  {formatCurrency(summary?.realized_returns ?? 0)}
                </span>{" "}
                realised
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      {/* Transactions + notifications */}
      <div className="mt-6 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Recent transactions</CardTitle>
            <Link
              href="/dashboard/transactions"
              className="text-[12.5px] font-medium text-brand hover:text-brand-strong"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {transactions.rows.length ? (
              <ul className="divide-y divide-line">
                {transactions.rows.map((transaction) => (
                  <li
                    key={transaction.id}
                    className="flex items-center gap-3.5 px-5 py-3.5 transition-colors hover:bg-surface-2"
                  >
                    <span
                      className={
                        transaction.direction === "credit"
                          ? "flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-accent-strong"
                          : "flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-muted"
                      }
                    >
                      {transaction.direction === "credit" ? (
                        <ArrowDownLeft className="size-[17px]" aria-hidden />
                      ) : (
                        <ArrowUpRight className="size-[17px]" aria-hidden />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-body">
                        {TREND_LABEL[transaction.type] ?? transaction.type}
                      </p>
                      <p className="mt-0.5 truncate text-[11.5px] text-muted">
                        {transaction.reference} ·{" "}
                        {formatRelative(transaction.created_at)}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p
                        className={
                          transaction.direction === "credit"
                            ? "text-[13px] font-semibold text-accent-strong tabular"
                            : "text-[13px] font-semibold text-body tabular"
                        }
                      >
                        {transaction.direction === "credit" ? "+" : "−"}
                        {formatCurrency(transaction.amount)}
                      </p>
                      <div className="mt-1">
                        <StatusBadge status={transaction.status} />
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                compact
                title="No transactions yet"
                description="Your deposits, exchanges, investments and withdrawals will be listed here."
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
            <Link
              href="/dashboard/notifications"
              className="text-[12.5px] font-medium text-brand hover:text-brand-strong"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {notifications.length ? (
              <ul className="space-y-3.5">
                {notifications.map((notification) => (
                  <li key={notification.id} className="flex gap-3">
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-brand-strong">
                      <Bell className="size-4" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-[13px] font-medium text-body">
                          {notification.title}
                        </p>
                        {!notification.read_at ? (
                          <span className="size-1.5 shrink-0 rounded-full bg-brand" />
                        ) : null}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[12px] leading-relaxed text-muted">
                        {notification.body}
                      </p>
                      <p className="mt-1 text-[11px] text-muted">
                        {formatRelative(notification.created_at)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                compact
                icon={<Bell className="size-5" aria-hidden />}
                title="Nothing to report"
                description="Updates on your deposits, investments and withdrawals will appear here."
              />
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function PendingCard({
  label,
  count,
  amount,
  href,
}: {
  label: string;
  count: number;
  amount: number | null;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between gap-3 rounded-card border border-line bg-surface p-4 shadow-card transition-[transform,box-shadow,border-color] hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-panel"
    >
      <div className="min-w-0">
        <p className="text-[12.5px] text-muted">{label}</p>
        <p className="mt-1 text-[18px] font-semibold text-body tabular">{count}</p>
      </div>
      {amount !== null ? (
        <Badge tone="warning">{formatCurrency(amount)}</Badge>
      ) : (
        <Badge tone="warning">in review</Badge>
      )}
    </Link>
  );
}
