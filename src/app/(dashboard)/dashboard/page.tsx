import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowUpRight,
  ArrowLeftRight,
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
import { PendingOverview } from "@/components/dashboard/pending-overview";
import {
  ActiveInvestmentShowcase,
  type ShowcaseInvestment,
} from "@/components/dashboard/active-investment-showcase";
import { TransactionsList } from "@/components/dashboard/transactions-list";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonStyles } from "@/components/ui/button-styles";
import { getSessionProfile } from "@/lib/supabase/server";
import {
  getActivitySeries,
  getFinancialSummary,
  getInvestments,
  getPendingRequests,
  getPortfolioSeries,
  getTransactions,
} from "@/lib/services/user";
import { getMarketSnapshot } from "@/lib/services/market";
import { hasTransactionPin } from "@/lib/services/transaction-pin";
import { formatCurrency } from "@/components/dashboard/dashboard-helpers";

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
    pending,
    activity,
    portfolio,
    market,
    hasPin,
  ] = await Promise.all([
    getFinancialSummary(user.id),
    getTransactions(user.id, { pageSize: 6 }),
    getInvestments(user.id),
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
  const showcaseInvestments: ShowcaseInvestment[] = activeInvestments.map((investment) => {
    const asset = investment.asset as
      | {
          name?: string | null;
          symbol?: string | null;
          base_price?: number | string | null;
          price_decimals?: number | string | null;
          logo_url?: string | null;
          accent_color?: string | null;
        }
      | null
      | undefined;
    const plan = investment.plan as { name?: string | null } | null | undefined;
    return {
      id: investment.id,
      reference: investment.reference,
      amount: Number(investment.amount) || 0,
      currency: investment.currency || "USD",
      start_date: investment.start_date,
      expected_maturity_date: investment.expected_maturity_date,
      status: investment.status,
      return_rate_applied: Number(investment.return_rate_applied) || 0,
      expected_return_amount: Number(investment.expected_return_amount) || 0,
      asset: asset
        ? {
            name: asset.name ?? "Market asset",
            symbol: asset.symbol ?? "",
            base_price: Number(asset.base_price) || 100,
            price_decimals: Number(asset.price_decimals ?? 2),
            logo_url: asset.logo_url ?? null,
            accent_color: asset.accent_color ?? null,
          }
        : null,
      plan: plan?.name ? { name: plan.name } : null,
    };
  });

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

      {/* Pending work — one card with a bottom sheet per type */}
      <div className="mt-4">
        <PendingOverview
          deposits={pending.deposits}
          withdrawals={pending.withdrawals}
          giftCards={pending.giftCards}
          depositAmount={Number(summary?.pending_deposits ?? 0)}
          withdrawalAmount={Number(summary?.pending_withdrawals ?? 0)}
        />
      </div>

      {/* Quick actions (desktop; phones use the bottom navigation) */}
      <div className="mt-6 hidden grid-cols-5 gap-3 lg:grid">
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

      {/* Active investment + portfolio performance + allocation + market */}
      <div className="mt-6 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="min-w-0 space-y-4">
          <ActiveInvestmentShowcase investments={showcaseInvestments} />
          <PortfolioPerformancePanel data={portfolio} />
        </div>

        <div className="min-w-0 space-y-4">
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

      {/* Financial activity */}
      <div className="mt-6">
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
      </div>

      {/* Recent transactions */}
      <Card className="mt-6">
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
            <TransactionsList rows={transactions.rows} variant="compact" />
          ) : (
            <EmptyState
              compact
              title="No transactions yet"
              description="Your deposits, exchanges, investments and withdrawals will be listed here."
            />
          )}
        </CardContent>
      </Card>

      {activeInvestments.length === 0 ? (
        <div className="mt-6">
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 py-5">
              <div className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-lg bg-surface-2 text-brand-strong">
                  <TrendingUp className="size-4" aria-hidden />
                </span>
                <div>
                  <p className="text-[13px] font-medium text-body">No active investments</p>
                  <p className="text-[12px] text-muted">
                    Browse the published plans and subscribe from your investments page.
                  </p>
                </div>
              </div>
              <Link
                href="/dashboard/investments"
                className={buttonStyles({ variant: "secondary", size: "sm" })}
              >
                View plans
              </Link>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </>
  );
}
