import type { Metadata } from "next";
import Link from "next/link";
import { Clock, TrendingUp } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { InvestmentDialog } from "@/components/dashboard/investment-dialog";
import {
  LiveMarketBoard,
  MarketAssetGrid,
  PositionLiveCard,
} from "@/components/dashboard/live-markets";
import { SegmentedSwitch } from "@/components/ui/segmented-switch";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Progress } from "@/components/ui/skeleton";
import { getSessionProfile } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getFinancialSummary, getInvestments } from "@/lib/services/user";
import type {
  Investment,
  InvestmentPlan,
  InvestmentReturnSchedule,
  MarketAsset,
} from "@/lib/types";
import { hasTransactionPin } from "@/lib/services/transaction-pin";
import {
  daysBetween,
  formatCurrency,
  formatDate,
  formatDuration,
  formatPercent,
} from "@/lib/utils";

export const metadata: Metadata = {
  title: "Investments",
  description: "Your investment subscriptions, progress and returns.",
};

export default async function InvestmentsPage() {
  const { user } = await getSessionProfile();
  if (!user) return null;

  const supabase = createAdminClient();

  const [investments, summary, plansRes, tiersRes, assetsRes, hasPin] = await Promise.all([
    getInvestments(user.id),
    getFinancialSummary(user.id),
    supabase
      .from("investment_plans")
      .select("*, category:investment_categories(*)")
      .eq("is_public", true)
      .eq("status", "active")
      .order("display_order"),
    // The return tiers, so the customer is shown the rate their amount
    // actually earns rather than the plan's headline rate.
    supabase
      .from("investment_return_schedules")
      .select("*")
      .order("display_order"),
    supabase
      .from("market_assets")
      .select("*")
      .eq("is_public", true)
      .eq("is_active", true)
      .order("display_order"),
    hasTransactionPin(user.id),
  ]);

  const plans = (plansRes.data ?? []) as InvestmentPlan[];
  const tiers = (tiersRes.data ?? []) as InvestmentReturnSchedule[];
  const marketAssets = (assetsRes.data ?? []) as MarketAsset[];
  const available = Number(summary?.available_balance ?? 0);

  const marketPositions = investments.filter((investment) => investment.asset_id) as (Investment & {
    asset?: MarketAsset | null;
  })[];
  const activeMarket = marketPositions.filter((investment) =>
    ["active", "pending", "matured"].includes(investment.status),
  );
  const closedMarket = marketPositions.filter((investment) =>
    ["completed", "cancelled"].includes(investment.status),
  );

  const active = investments.filter(
    (investment) =>
      !investment.asset_id &&
      ["active", "pending", "matured"].includes(investment.status),
  );
  const closed = investments.filter(
    (investment) =>
      !investment.asset_id &&
      ["completed", "cancelled"].includes(investment.status),
  );

  const stats = [
    {
      label: "Active",
      value: String(
        investments.filter((investment) => investment.status === "active").length,
      ),
      hint: formatCurrency(summary?.active_investments ?? 0),
    },
    {
      label: "Market positions",
      value: String(activeMarket.length),
      hint: "Live positions",
    },
    {
      label: "Total invested",
      value: formatCurrency(summary?.total_invested ?? 0),
      hint: "All time",
    },
    {
      label: "Realised returns",
      value: formatCurrency(summary?.realized_returns ?? 0),
      hint: "Credited",
    },
    {
      label: "Completed",
      value: String(
        investments.filter((investment) => investment.status === "completed").length,
      ),
      hint: "Settled",
    },
  ];

  /* ------------------------------------------------------------------------ */
  /* My investments                                                           */
  /* ------------------------------------------------------------------------ */

  const myInvestments = (
    <div className="space-y-4">
      {/* Positions with live charts */}
      {activeMarket.length ? (
        <div>
          <div className="mb-3">
            <h2 className="text-[15px] font-semibold tracking-tight text-body">
              Your market positions
            </h2>
            <p className="mt-0.5 text-[12.5px] text-muted">
              Live prices against your entry price. The quoted return and
              guaranteed minimum are locked at purchase.
            </p>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {activeMarket.map((position) => (
              <PositionLiveCard key={position.id} investment={position} />
            ))}
          </div>
        </div>
      ) : null}

      {/* Active company plans */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Company plan investments</CardTitle>
            <p className="mt-0.5 text-[12.5px] text-muted">
              Active subscriptions with their term progress and expected return.
            </p>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {active.length ? (
            <ul className="divide-y divide-line">
              {active.map((investment) => {
                const plan = investment.plan as
                  | { name?: string; slug?: string; duration_days?: number }
                  | null;
                const totalDays = daysBetween(
                  investment.start_date,
                  investment.expected_maturity_date,
                );
                const passed = Math.max(
                  0,
                  daysBetween(investment.start_date, new Date()),
                );
                const progress =
                  totalDays > 0 ? Math.min(100, (passed / totalDays) * 100) : 0;

                return (
                  <li key={investment.id}>
                    <Link
                      href={`/dashboard/investments/${investment.id}`}
                      className="block px-5 py-4 transition-colors hover:bg-surface-2"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-semibold text-body">
                            {plan?.name ?? "Investment"}
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-muted tabular">
                            {investment.reference} · started{" "}
                            {formatDate(investment.start_date)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={investment.status} />
                          <span className="text-[14px] font-semibold text-body tabular">
                            {formatCurrency(investment.amount)}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto] sm:items-center">
                        <Progress value={progress} showLabel />
                        <p className="flex items-center gap-1.5 text-[11.5px] text-muted">
                          <Clock className="size-3.5" aria-hidden />
                          Matures {formatDate(investment.expected_maturity_date)}
                        </p>
                      </div>

                      <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-[11.5px] text-muted">
                        <span>
                          Return{" "}
                          <span className="font-semibold text-brand-strong tabular">
                            {formatPercent(investment.return_rate_applied)}
                          </span>
                        </span>
                        <span>
                          Interest{" "}
                          <span className="font-semibold text-body tabular">
                            {formatCurrency(investment.expected_return_amount)}
                          </span>
                        </span>
                        <span>
                          Total{" "}
                          <span className="font-semibold text-brand-strong tabular">
                            {formatCurrency(
                              Number(investment.amount) +
                                Number(investment.expected_return_amount),
                              investment.currency,
                            )}
                          </span>
                        </span>
                        <span>
                          Duration{" "}
                          <span className="font-semibold text-body">
                            {formatDuration(totalDays)}
                          </span>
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
              icon={<TrendingUp className="size-6" aria-hidden />}
              title="No active company plans"
              description="Open the New investment tab to subscribe to a published plan."
            />
          )}
        </CardContent>
      </Card>

      {/* Closed market positions */}
      {closedMarket.length ? (
        <Card>
          <CardHeader>
            <CardTitle>Closed market positions</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ul className="divide-y divide-line">
              {closedMarket.map((investment) => (
                <li key={investment.id}>
                  <Link
                    href={`/dashboard/investments/${investment.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-surface-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-medium text-body">
                        {investment.asset?.name ?? "Market investment"}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-muted tabular">
                        {investment.reference} · {formatDate(investment.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-[13px] font-semibold text-body tabular">
                          {formatCurrency(investment.amount)}
                        </p>
                        <p className="text-[11px] text-accent-strong tabular">
                          +{formatCurrency(investment.realized_return_amount)}
                        </p>
                      </div>
                      <StatusBadge status={investment.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      {/* Closed company plans */}
      {closed.length ? (
        <Card>
          <CardHeader>
            <CardTitle>Closed investments</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ul className="divide-y divide-line">
              {closed.map((investment) => {
                const plan = investment.plan as { name?: string } | null;
                return (
                  <li key={investment.id}>
                    <Link
                      href={`/dashboard/investments/${investment.id}`}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-surface-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px] font-medium text-body">
                          {plan?.name ?? "Investment"}
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-muted tabular">
                          {investment.reference} ·{" "}
                          {formatDate(investment.created_at)}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-[13px] font-semibold text-body tabular">
                            {formatCurrency(investment.amount)}
                          </p>
                          <p className="text-[11px] text-accent-strong tabular">
                            +{formatCurrency(investment.realized_return_amount)}
                          </p>
                        </div>
                        <StatusBadge status={investment.status} />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      {/* Live market board */}
      <LiveMarketBoard limit={4} />
    </div>
  );

  /* ------------------------------------------------------------------------ */
  /* New investment                                                           */
  /* ------------------------------------------------------------------------ */

  const marketsPanel = (
    <div className="space-y-4">
      <div>
        <h2 className="text-[15px] font-semibold tracking-tight text-body">
          Invest in global markets
        </h2>
        <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">
          Stocks, ETFs, crypto, forex, commodities, indices, bonds and real
          estate. The return is set inside each asset&apos;s published band, and
          the minimum is always guaranteed.
        </p>
      </div>
      <Card>
        <CardContent className="pt-5">
          {marketAssets.length ? (
            <MarketAssetGrid
              assets={marketAssets}
              availableBalance={available}
              hasPin={hasPin}
            />
          ) : (
            <EmptyState
              compact
              title="No market assets are open"
              description="Our administrators have not published any market assets at the moment."
            />
          )}
        </CardContent>
      </Card>
    </div>
  );

  const plansPanel = (
    <div className="space-y-4">
      <div>
        <h2 className="text-[15px] font-semibold tracking-tight text-body">
          Company investment plans
        </h2>
        <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">
          Fixed-duration plans with a published return. Only plans that are
          approved and open for subscription are listed.
        </p>
      </div>
      <Card>
        <CardContent className="pt-5">
          {plans.length ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {plans.map((plan) => (
                <div
                  key={plan.id}
                  className="flex flex-col rounded-card border border-line bg-surface p-4 transition-[transform,box-shadow,border-color] hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-panel"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-[14.5px] font-semibold text-body">
                      {plan.name}
                    </h3>
                    <Badge
                      tone={
                        plan.risk_level === "low"
                          ? "positive"
                          : plan.risk_level === "high" ||
                              plan.risk_level === "speculative"
                            ? "negative"
                            : "brand"
                      }
                    >
                      {plan.risk_level}
                    </Badge>
                  </div>

                  <p className="mt-1.5 flex-1 text-[12.5px] leading-relaxed text-muted">
                    {plan.description}
                  </p>

                  <dl className="mt-3 space-y-1.5 text-[12px]">
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted">Amount</dt>
                      <dd className="font-medium text-body tabular">
                        {formatCurrency(plan.min_amount)}
                        {plan.max_amount
                          ? ` – ${formatCurrency(plan.max_amount)}`
                          : "+"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted">Duration</dt>
                      <dd className="font-medium text-body">
                        {formatDuration(plan.duration_days)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted">Return</dt>
                      <dd className="font-semibold text-brand-strong tabular">
                        {formatPercent(plan.return_rate)}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex items-center gap-2">
                    <InvestmentDialog
                      plan={plan}
                      availableBalance={available}
                      tiers={tiers.filter((tier) => tier.plan_id === plan.id)}
                      hasPin={hasPin}
                    />
                    <Link
                      href={`/investment-plans/${plan.slug}`}
                      className="text-[12.5px] font-medium text-muted transition-colors hover:text-body"
                    >
                      Terms
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              compact
              title="No plans are open for subscription"
              description="Our administrators have not published an open plan at the moment."
            />
          )}
        </CardContent>
      </Card>
    </div>
  );

  const newInvestment = (
    <SegmentedSwitch
      defaultValue="markets"
      tabs={[
        { id: "markets", label: "Global markets", content: marketsPanel },
        { id: "plans", label: "Company plans", content: plansPanel },
      ]}
    />
  );

  return (
    <>
      <PageHeader
        eyebrow="Investments"
        title="Investments"
        description="Track your positions and subscribe to market assets or company plans."
      />

      {/* Compact summary strip */}
      <div className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
        <div className="grid grid-cols-2 divide-line sm:grid-cols-5 sm:divide-x">
          {stats.map((stat, index) => (
            <div
              key={stat.label}
              className={`px-4 py-3.5 ${index < 4 ? "border-b border-line sm:border-b-0" : ""} ${index % 2 === 0 ? "border-r border-line sm:border-r-0" : ""}`}
            >
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">
                {stat.label}
              </p>
              <p className="mt-1 text-[17px] font-semibold tracking-tight text-body tabular">
                {stat.value}
              </p>
              <p className="mt-0.5 text-[11px] text-muted">{stat.hint}</p>
            </div>
          ))}
        </div>
      </div>

      <SegmentedSwitch
        className="mt-6"
        defaultValue="portfolio"
        tabs={[
          { id: "portfolio", label: "My investments", content: myInvestments },
          { id: "new", label: "New investment", content: newInvestment },
        ]}
      />
    </>
  );
}
