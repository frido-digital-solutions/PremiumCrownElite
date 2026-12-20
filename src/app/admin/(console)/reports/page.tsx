import type { Metadata } from "next";
import Link from "next/link";
import { Activity, ArrowDownRight, ArrowUpRight, Download } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/ui/card";
import {
  AreaTrendChart,
  BarTrendChart,
  DonutChart,
} from "@/components/charts/financial-charts";
import {
  getCashflowSeries,
  getDepositRailBreakdown,
  getRegistrationSeries,
  getReportSummary,
  getTopPlans,
  getTransactionMix,
  type ReportPeriod,
} from "@/lib/services/reports";
import { TRANSACTION_TYPE_LABELS } from "@/lib/constants";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Reports",
  description: "Platform performance computed directly from the financial ledger.",
};

const PERIODS: { value: ReportPeriod; label: string }[] = [
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
  { value: 365, label: "12 months" },
];

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const params = await searchParams;
  const period: ReportPeriod = (PERIODS.find((entry) => String(entry.value) === params.period)
    ?.value ?? 90) as ReportPeriod;

  const [summary, cashflow, mix, plans, registrations, rails] = await Promise.all([
    getReportSummary(period),
    getCashflowSeries(period),
    getTransactionMix(period),
    getTopPlans(period),
    getRegistrationSeries(period),
    getDepositRailBreakdown(period),
  ]);

  const mixChart = mix.map((entry) => ({
    label: TRANSACTION_TYPE_LABELS[entry.label] ?? entry.label,
    value: entry.value,
  }));

  const railChart = rails.map((entry) => ({ label: entry.label, value: entry.value }));

  const netPositive = summary.netPosition >= 0;

  return (
    <>
      <PageHeader
        eyebrow="System"
        title="Reports"
        description="Every figure on this page is computed from the transaction ledger and the balance accounts — nothing here is a stored or hand-entered statistic."
      />

      <nav className="mb-5 flex flex-wrap gap-1 border-b border-line" aria-label="Reporting period">
        {PERIODS.map((entry) => (
          <Link
            key={entry.value}
            href={`/admin/reports?period=${entry.value}`}
            className={cn(
              "relative px-3.5 pb-2.5 pt-2 text-[13px] font-medium transition-colors",
              entry.value === period
                ? "text-body after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-brand"
                : "text-muted hover:text-body",
            )}
          >
            {entry.label}
          </Link>
        ))}
      </nav>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Credited in"
          value={formatCurrency(summary.totalCreditedIn)}
          hint={`${summary.transactionCount} transactions recorded`}
          icon={<ArrowUpRight className="size-4" aria-hidden />}
          tone="positive"
        />
        <StatCard
          label="Paid out"
          value={formatCurrency(summary.totalPaidOut)}
          hint="Withdrawals settled to customers"
          icon={<ArrowDownRight className="size-4" aria-hidden />}
          tone="negative"
        />
        <StatCard
          label="Net position"
          value={formatCurrency(summary.netPosition)}
          hint={netPositive ? "More in than out" : "More out than in"}
          icon={<Activity className="size-4" aria-hidden />}
          tone={netPositive ? "positive" : "negative"}
        />
        <StatCard
          label="Funds held"
          value={formatCurrency(summary.platformBalance)}
          hint="Available, reserved and invested balances"
          icon={<Activity className="size-4" aria-hidden />}
        />
        <StatCard
          label="Gift card value credited"
          value={formatCurrency(summary.giftCardValue)}
          hint="Approved exchanges in the period"
          icon={<Activity className="size-4" aria-hidden />}
        />
        <StatCard
          label="Investment volume"
          value={formatCurrency(summary.grossInvestmentVolume)}
          hint="Lifetime capital allocated"
          icon={<Activity className="size-4" aria-hidden />}
        />
        <StatCard
          label="Returns credited"
          value={formatCurrency(summary.returnsCredited)}
          hint="Lifetime realised returns"
          icon={<Activity className="size-4" aria-hidden />}
          tone="positive"
        />
        <StatCard
          label="New customers"
          value={formatNumber(summary.newCustomers)}
          hint={`${summary.activeCustomers} with a positive balance`}
          icon={<Activity className="size-4" aria-hidden />}
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Cash flow</CardTitle>
            <p className="text-[12.5px] text-muted">
              Money in against money out, by month. Outflows include withdrawals,
              investment allocations and fees.
            </p>
          </CardHeader>
          <CardContent>
            <AreaTrendChart data={cashflow} height={280} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Credit mix</CardTitle>
            <p className="text-[12.5px] text-muted">
              Where the money came from.
            </p>
          </CardHeader>
          <CardContent>
            {mixChart.length ? (
              <DonutChart
                data={mixChart}
                height={240}
                centerLabel="Credited"
                centerValue={formatCurrency(summary.totalCreditedIn)}
              />
            ) : (
              <p className="py-8 text-center text-[13px] text-muted">
                No credits recorded in this period.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>New clients</CardTitle>
            <p className="text-[12.5px] text-muted">
              Client accounts created each month by referral invitation.
            </p>
          </CardHeader>
          <CardContent>
            <BarTrendChart data={registrations} height={240} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Investment by plan</CardTitle>
            <p className="text-[12.5px] text-muted">
              Capital allocated to each product in the period.
            </p>
          </CardHeader>
          <CardContent>
            {plans.length ? (
              <ul className="space-y-3">
                {plans.map((plan, index) => {
                  const top = plans[0]?.value || 1;
                  const share = Math.round((plan.value / top) * 100);
                  return (
                    <li key={`${plan.label}-${index}`}>
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-[13px] font-medium text-body">
                          {plan.label}
                        </span>
                        <span className="text-[12.5px] text-muted tabular">
                          {formatCurrency(plan.value)} · {plan.count} subscriptions
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-3">
                        <div
                          className="h-full rounded-full bg-brand"
                          style={{ width: `${Math.max(share, 3)}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="py-8 text-center text-[13px] text-muted">
                No investments were created in this period.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Deposit rails</CardTitle>
            <p className="text-[12.5px] text-muted">
              Approved deposit value by method.
            </p>
          </CardHeader>
          <CardContent>
            {railChart.length ? (
              <DonutChart
                data={railChart}
                height={240}
                centerLabel="Deposits"
                centerValue={formatCurrency(
                  railChart.reduce((sum, entry) => sum + entry.value, 0),
                )}
              />
            ) : (
              <p className="py-8 text-center text-[13px] text-muted">
                No approved deposits in this period.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>How to read this report</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-[13px] leading-relaxed text-muted">
            <p>
              <strong className="text-body">Credited in</strong> counts every
              completed credit in the period — deposits, approved gift card
              exchanges, settlement returns and administrative credits. Declined
              and reversed transactions are excluded.
            </p>
            <p>
              <strong className="text-body">Paid out</strong> counts debits
              against a customer balance, which includes the principal of settled
              withdrawals, the capital allocated to investments and fees charged.
            </p>
            <p>
              <strong className="text-body">Funds held</strong> is the sum of
              every customer&apos;s available, reserved and invested balance at
              the moment the report was generated.
            </p>
            <p className="flex items-center gap-2 text-[12.5px]">
              <Download className="size-3.5" aria-hidden />
              The full transaction ledger behind these numbers is browsable
              under Financial operations → Transactions.
            </p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
