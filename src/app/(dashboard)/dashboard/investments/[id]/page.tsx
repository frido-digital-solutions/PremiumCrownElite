import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarClock,
  CircleDollarSign,
  History,
  TrendingUp,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/skeleton";
import { getSessionProfile } from "@/lib/supabase/server";
import { getInvestment } from "@/lib/services/user";
import { PositionLiveCard } from "@/components/dashboard/live-markets";
import type { Investment, InvestmentRecord, MarketAsset } from "@/lib/types";
import {
  daysBetween,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatDuration,
  formatPercent,
} from "@/lib/utils";

export const metadata: Metadata = {
  title: "Investment details",
  description: "Details, terms and activity history for an investment.",
};

export default async function InvestmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user } = await getSessionProfile();
  if (!user) return null;

  const investment = await getInvestment(user.id, id);
  if (!investment) notFound();

  const plan = investment.plan as
    | {
        name?: string;
        slug?: string;
        duration_days?: number;
        risk_level?: string;
        terms?: string | null;
        risk_disclosure?: string | null;
        eligibility?: string | null;
        return_schedule?: string;
      }
    | null;

  const asset = ((investment as Investment).asset ?? null) as MarketAsset | null;
  const records = (investment.records ?? []) as InvestmentRecord[];

  const totalDays = daysBetween(
    investment.start_date,
    investment.expected_maturity_date,
  );
  const passed = Math.max(0, daysBetween(investment.start_date, new Date()));
  const progress =
    totalDays > 0 ? Math.min(100, (passed / totalDays) * 100) : 100;

  return (
    <>
      <Link
        href="/dashboard/investments"
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted transition-colors hover:text-body"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        Back to my investments
      </Link>

      <PageHeader
        eyebrow={investment.reference}
        title={plan?.name ?? asset?.name ?? "Investment"}
        description={
          investment.status === "completed"
            ? "This investment has been settled. The principal and the applicable return were credited to your available balance."
            : investment.status === "cancelled"
              ? "This investment was cancelled. The principal was returned to your available balance."
              : "Your subscription is running. The applicable return and maturity date are shown below."
        }
        actions={<StatusBadge status={investment.status} />}
      />

      {asset ? (
        <div className="mb-4">
          <PositionLiveCard
            investment={
              investment as Investment & { asset?: MarketAsset | null }
            }
          />
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          {/* Progress */}
          <Card>
            <CardHeader>
              <CardTitle>Term progress</CardTitle>
              <span className="text-[12.5px] text-muted tabular">
                {formatDuration(totalDays)}
              </span>
            </CardHeader>
            <CardContent>
              <Progress value={progress} showLabel />
              <div className="mt-3 flex items-center justify-between text-[12px] text-muted">
                <span>Started {formatDate(investment.start_date)}</span>
                <span>
                  {investment.actual_maturity_date
                    ? `Settled ${formatDate(investment.actual_maturity_date)}`
                    : `Matures ${formatDate(investment.expected_maturity_date)}`}
                </span>
              </div>

              <dl className="mt-5 grid gap-x-6 gap-y-4 border-t border-line pt-5 sm:grid-cols-2">
                {[
                  {
                    icon: CircleDollarSign,
                    label: "Amount invested",
                    value: formatCurrency(investment.amount, investment.currency),
                  },
                  {
                    icon: TrendingUp,
                    label: asset ? "Quoted return" : "Applicable return",
                    value: formatPercent(investment.return_rate_applied),
                  },
                  ...(asset
                    ? [
                        {
                          icon: TrendingUp,
                          label: "Return band",
                          value: `${Number(investment.min_return_rate ?? asset.min_return_rate).toFixed(1)}% – ${Number(investment.max_return_rate ?? asset.max_return_rate).toFixed(1)}%`,
                        },
                        {
                          icon: TrendingUp,
                          label: "Guaranteed minimum",
                          value: `${Number(investment.min_return_rate ?? asset.min_return_rate).toFixed(1)}%`,
                        },
                      ]
                    : []),
                  {
                    icon: TrendingUp,
                    label:
                      investment.status === "completed"
                        ? "Interest earned"
                        : "Interest expected",
                    value: formatCurrency(
                      investment.status === "completed"
                        ? investment.realized_return_amount
                        : investment.expected_return_amount,
                      investment.currency,
                    ),
                  },
                  {
                    icon: TrendingUp,
                    label: "Total expected balance",
                    value: formatCurrency(
                      Number(investment.amount) +
                        Number(
                          investment.status === "completed"
                            ? investment.realized_return_amount
                            : investment.expected_return_amount,
                        ),
                      investment.currency,
                    ),
                  },
                  {
                    icon: CalendarClock,
                    label: "Expected maturity",
                    value: formatDate(investment.expected_maturity_date),
                  },
                ].map((row) => {
                  const Icon = row.icon;
                  return (
                    <div key={row.label}>
                      <dt className="flex items-center gap-1.5 text-[11.5px] uppercase tracking-[0.05em] text-muted">
                        <Icon className="size-3.5" aria-hidden />
                        {row.label}
                      </dt>
                      <dd className="mt-1 text-[14px] font-semibold text-body tabular">
                        {row.value}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </CardContent>
          </Card>

          {/* Activity history */}
          <Card>
            <CardHeader>
              <CardTitle>Activity history</CardTitle>
            </CardHeader>
            <CardContent>
              {records.length ? (
                <ol className="relative space-y-5 pl-6">
                  <span
                    className="absolute left-[7px] top-1.5 h-[calc(100%-12px)] w-px bg-line"
                    aria-hidden
                  />
                  {records.map((record) => (
                    <li key={record.id} className="relative">
                      <span className="absolute -left-6 top-1 size-3.5 rounded-full border-2 border-surface bg-brand" />
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-[13px] font-semibold capitalize text-body">
                          {record.event_type}
                        </p>
                        <p className="text-[11.5px] text-muted">
                          {formatDateTime(record.created_at)}
                        </p>
                      </div>
                      {record.note ? (
                        <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                          {record.note}
                        </p>
                      ) : null}
                      {record.return_amount ? (
                        <p className="mt-1 text-[12.5px] font-medium text-accent-strong tabular">
                          Return {formatCurrency(record.return_amount)}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-[13px] text-muted">
                  No activity recorded for this investment yet.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Plan terms</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3.5">
              <dl className="space-y-2.5 text-[12.5px]">
                {[
                  ...(asset
                    ? [
                        {
                          label: "Asset class",
                          value: asset.category.replace("_", " "),
                        },
                        { label: "Symbol", value: asset.symbol },
                      ]
                    : [
                        {
                          label: "Return schedule",
                          value:
                            plan?.return_schedule === "lump_sum"
                              ? "Lump sum"
                              : "Periodic",
                        },
                      ]),
                  {
                    label: "Amount",
                    value: formatCurrency(investment.amount, investment.currency),
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-3"
                  >
                    <dt className="text-muted">{row.label}</dt>
                    <dd className="font-medium capitalize text-body">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>

              {plan?.eligibility ? (
                <div>
                  <p className="text-[11.5px] uppercase tracking-[0.05em] text-muted">
                    Eligibility
                  </p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-body">
                    {plan.eligibility}
                  </p>
                </div>
              ) : null}

              {plan?.terms ? (
                <div>
                  <p className="text-[11.5px] uppercase tracking-[0.05em] text-muted">
                    Terms
                  </p>
                  <p className="mt-1 whitespace-pre-line text-[12.5px] leading-relaxed text-muted">
                    {plan.terms}
                  </p>
                </div>
              ) : null}

              {plan?.slug ? (
                <Link
                  href={`/investment-plans/${plan.slug}`}
                  className="inline-block text-[12.5px] font-medium text-brand transition-colors hover:text-brand-strong"
                >
                  View the published plan →
                </Link>
              ) : null}
            </CardContent>
          </Card>

        </aside>
      </div>
    </>
  );
}
