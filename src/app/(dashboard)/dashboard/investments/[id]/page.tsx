import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarClock,
  CircleDollarSign,
  Clock,
  History,
  LifeBuoy,
  ShieldCheck,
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
        description?: string;
        terms?: string | null;
        risk_disclosure?: string | null;
        eligibility?: string | null;
        return_schedule?: string;
      }
    | null;

  const asset = ((investment as Investment).asset ?? null) as MarketAsset | null;
  const records = ((investment.records ?? []) as InvestmentRecord[]).slice().sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );

  const isClosed = investment.status === "completed" || investment.status === "cancelled";
  const totalDays = daysBetween(
    investment.start_date,
    investment.expected_maturity_date,
  );
  const passed = isClosed
    ? totalDays
    : Math.max(0, daysBetween(investment.start_date, new Date()));
  const progress = totalDays > 0 ? Math.min(100, (passed / totalDays) * 100) : 100;

  const returnAmount =
    investment.status === "completed"
      ? Number(investment.realized_return_amount ?? 0)
      : Number(investment.expected_return_amount ?? 0);
  const totalExpected = Number(investment.amount) + returnAmount;
  const daysLeft = Math.max(
    0,
    daysBetween(new Date(), investment.expected_maturity_date),
  );

  const title = plan?.name ?? asset?.name ?? "Investment";
  const subtitle = asset
    ? `${asset.symbol} · ${asset.name ?? "Market asset"}`
    : plan?.name
      ? "Company investment plan"
      : "Investment";

  const statusDescription =
    investment.status === "completed"
      ? "This investment has been settled. The principal and the applicable return were credited to your available balance."
      : investment.status === "cancelled"
        ? "This investment was cancelled. The principal was returned to your available balance."
        : investment.status === "pending"
          ? "This investment is waiting for approval before its term starts."
          : "Your investment is running. The applicable return and maturity date are shown below.";

  const metrics = [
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
    {
      icon: TrendingUp,
      label: investment.status === "completed" ? "Interest earned" : "Interest expected",
      value: formatCurrency(returnAmount, investment.currency),
    },
    {
      icon: CircleDollarSign,
      label: investment.status === "completed" ? "Total received" : "Total at maturity",
      value: formatCurrency(totalExpected, investment.currency),
    },
    {
      icon: CalendarClock,
      label: "Started",
      value: formatDate(investment.start_date),
    },
    {
      icon: CalendarClock,
      label:
        investment.actual_maturity_date != null
          ? "Settled"
          : isClosed
            ? "Closed"
            : "Matures",
      value: formatDate(
        investment.actual_maturity_date ??
          (investment.status === "cancelled"
            ? investment.cancelled_at ?? investment.updated_at
            : investment.expected_maturity_date),
      ),
    },
  ];

  const detailRows = [
    { label: "Reference", value: investment.reference, mono: true },
    { label: "Type", value: asset ? "Market position" : "Company plan" },
    ...(asset
      ? [
          { label: "Asset class", value: asset.category.replace("_", " ") },
          { label: "Symbol", value: asset.symbol },
          {
            label: "Entry price",
            value: formatCurrency(
              Number(
                (investment.meta as Record<string, unknown>)?.entry_price ??
                  asset.base_price,
              ) || 0,
            ),
          },
          {
            label: "Return band",
            value: `${Number(investment.min_return_rate ?? asset.min_return_rate).toFixed(1)}% – ${Number(investment.max_return_rate ?? asset.max_return_rate).toFixed(1)}%`,
          },
          {
            label: "Guaranteed minimum",
            value: `${Number(investment.min_return_rate ?? asset.min_return_rate).toFixed(1)}%`,
          },
        ]
      : [
          {
            label: "Return schedule",
            value:
              plan?.return_schedule === "lump_sum" ? "Lump sum at maturity" : "Periodic",
          },
          {
            label: "Risk level",
            value: plan?.risk_level ? plan.risk_level : "—",
          },
        ]),
    { label: "Currency", value: investment.currency },
    { label: "Duration", value: formatDuration(totalDays) },
    {
      label: "Payout status",
      value: String(investment.payout_status ?? "—").replace(/_/g, " "),
    },
    { label: "Auto renew", value: investment.auto_renew ? "Yes" : "No" },
    { label: "Opened", value: formatDateTime(investment.created_at) },
  ];

  return (
    <>
      <Link
        href="/dashboard/investments"
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted transition-colors hover:text-body"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        Back to investments
      </Link>

      {/* Hero */}
      <div className="relative overflow-hidden rounded-panel border border-line bg-surface p-5 shadow-card sm:p-6">
        <div
          className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full opacity-20 blur-3xl"
          style={{
            background: asset?.accent_color ?? "var(--vc-brand)",
          }}
          aria-hidden
        />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3.5">
            {asset?.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={asset.logo_url}
                alt=""
                className="size-12 shrink-0 rounded-2xl border border-line bg-white p-2"
              />
            ) : (
              <span
                className="flex size-12 shrink-0 items-center justify-center rounded-2xl text-[13px] font-bold text-white"
                style={{ background: asset?.accent_color ?? "var(--vc-ink)" }}
                aria-hidden
              >
                {(asset?.symbol ?? plan?.name ?? "IN").slice(0, 2).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                Investment details
              </p>
              <h1 className="mt-0.5 truncate text-[20px] font-semibold tracking-tight text-body sm:text-[22px]">
                {title}
              </h1>
              <p className="mt-0.5 truncate text-[12.5px] text-muted">{subtitle}</p>
            </div>
          </div>

          <div className="flex flex-col items-start gap-2 sm:items-end">
            <div className="flex items-center gap-2">
              <StatusBadge status={investment.status} />
              {plan?.risk_level ? (
                <Badge
                  tone={
                    plan.risk_level === "low"
                      ? "positive"
                      : plan.risk_level === "high" || plan.risk_level === "speculative"
                        ? "negative"
                        : "brand"
                  }
                >
                  {plan.risk_level}
                </Badge>
              ) : null}
            </div>
            <p className="font-mono text-[11.5px] text-muted">{investment.reference}</p>
          </div>
        </div>

        <div className="relative mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              {asset ? "Current value" : "Invested amount"}
            </p>
            <p className="mt-1 text-[24px] font-semibold tracking-tight text-body tabular">
              {formatCurrency(investment.amount, investment.currency)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              {investment.status === "completed" ? "Profit realised" : "Expected profit"}
            </p>
            <p className="mt-1 text-[24px] font-semibold tracking-tight text-accent-strong tabular">
              +{formatCurrency(returnAmount, investment.currency)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              {isClosed ? "Closed on" : "Time remaining"}
            </p>
            <p className="mt-1 text-[24px] font-semibold tracking-tight text-body tabular">
              {isClosed
                ? formatDate(
                    investment.actual_maturity_date ??
                      investment.completed_at ??
                      investment.cancelled_at ??
                      investment.updated_at,
                  )
                : daysLeft > 0
                  ? `${daysLeft} day${daysLeft === 1 ? "" : "s"}`
                  : "Due today"}
            </p>
          </div>
        </div>
      </div>

      <p className="mt-3 text-[12.5px] leading-relaxed text-muted">{statusDescription}</p>

      {asset ? (
        <div className="mt-5">
          <PositionLiveCard
            investment={
              investment as Investment & { asset?: MarketAsset | null }
            }
          />
        </div>
      ) : null}

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <div className="min-w-0 space-y-4">
          {/* Term progress */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Term progress</CardTitle>
                <p className="mt-0.5 text-[12.5px] text-muted">
                  {formatDate(investment.start_date)} →{" "}
                  {formatDate(investment.expected_maturity_date)}
                </p>
              </div>
              <span className="text-[12.5px] font-semibold text-body tabular">
                {Math.round(progress)}%
              </span>
            </CardHeader>
            <CardContent>
              <Progress value={progress} showLabel />
              <div className="mt-3 flex items-center justify-between text-[12px] text-muted">
                <span className="flex items-center gap-1.5">
                  <Clock className="size-3.5" aria-hidden />
                  Started {formatDate(investment.start_date)}
                </span>
                <span>
                  {investment.actual_maturity_date
                    ? `Settled ${formatDate(investment.actual_maturity_date)}`
                    : `Matures ${formatDate(investment.expected_maturity_date)}`}
                </span>
              </div>

              <dl className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-2 lg:grid-cols-3">
                {metrics.map((row) => {
                  const Icon = row.icon;
                  return (
                    <div key={row.label}>
                      <dt className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.05em] text-muted">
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
              <span className="text-[12px] text-muted">
                {records.length} record{records.length === 1 ? "" : "s"}
              </span>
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
                          {record.event_type.replace(/_/g, " ")}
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
                          Return {formatCurrency(record.return_amount, investment.currency)}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ol>
              ) : (
                <div className="flex items-center gap-3 rounded-xl bg-surface-2 px-4 py-5 text-[12.5px] text-muted">
                  <History className="size-4 shrink-0" aria-hidden />
                  No activity recorded for this investment yet. Events appear here
                  when the investment is approved, earns returns or settles.
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-4">
          {/* Full details */}
          <Card>
            <CardHeader>
              <CardTitle>Investment details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-line">
                {detailRows.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <dt className="text-[12px] text-muted">{row.label}</dt>
                    <dd
                      className={`max-w-[60%] break-words text-right text-[12.5px] font-medium capitalize text-body ${row.mono ? "font-mono normal-case" : ""}`}
                    >
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>

          {/* Terms */}
          {plan?.description || plan?.eligibility || plan?.terms || plan?.risk_disclosure ? (
            <Card>
              <CardHeader>
                <CardTitle>Plan terms</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {plan?.description ? (
                  <p className="text-[12.5px] leading-relaxed text-body">
                    {plan.description}
                  </p>
                ) : null}
                {plan?.eligibility ? (
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.05em] text-muted">
                      Eligibility
                    </p>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-body">
                      {plan.eligibility}
                    </p>
                  </div>
                ) : null}
                {plan?.terms ? (
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.05em] text-muted">
                      Terms
                    </p>
                    <p className="mt-1 whitespace-pre-line text-[12.5px] leading-relaxed text-muted">
                      {plan.terms}
                    </p>
                  </div>
                ) : null}
                {plan?.risk_disclosure ? (
                  <div className="flex gap-2.5 rounded-lg border border-line bg-surface-2 p-3.5">
                    <ShieldCheck
                      className="mt-0.5 size-4 shrink-0 text-brand-strong"
                      aria-hidden
                    />
                    <p className="text-[12px] leading-relaxed text-muted">
                      {plan.risk_disclosure}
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
          ) : null}

          <div className="flex items-center gap-3 rounded-card border border-line bg-surface p-4 shadow-card">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-brand-strong">
              <LifeBuoy className="size-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium text-body">Need help?</p>
              <p className="text-[11.5px] text-muted">
                Our team can answer questions about this investment.
              </p>
            </div>
            <Link
              href="/dashboard/support"
              className="shrink-0 text-[12.5px] font-medium text-brand hover:text-brand-strong"
            >
              Support →
            </Link>
          </div>
        </aside>
      </div>
    </>
  );
}
