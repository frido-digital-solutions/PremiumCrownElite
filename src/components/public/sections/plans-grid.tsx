import Link from "next/link";
import { ArrowRight, Clock, ShieldAlert, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { InvestmentPlan } from "@/lib/types";
import { formatCurrency, formatDuration, formatPercent } from "@/lib/utils";

const RISK_TONES = {
  low: "positive",
  moderate: "brand",
  high: "negative",
  speculative: "negative",
} as const;

export function PlansGrid({
  plans,
  compact = false,
}: {
  plans: InvestmentPlan[];
  compact?: boolean;
}) {
  if (!plans.length) {
    return (
      <p className="mt-10 text-center text-[14px] text-muted">
        No investment plans are currently available. Please check back soon.
      </p>
    );
  }

  return (
    <div
      className={
        compact
          ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          : "mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      }
    >
      {plans.map((plan) => {
        const category = plan.category as { name?: string } | null;

        return (
          <article
            key={plan.id}
            className="flex flex-col rounded-card border border-line bg-surface p-6 shadow-card transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-panel"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[17px] font-semibold tracking-tight text-body">
                  {plan.name}
                </h3>
                {category?.name ? (
                  <p className="mt-1 text-[12px] text-muted">{category.name}</p>
                ) : null}
              </div>
              <Badge tone={RISK_TONES[plan.risk_level] ?? "neutral"}>
                {plan.risk_level === "moderate"
                  ? "Moderate risk"
                  : `${plan.risk_level[0]?.toUpperCase()}${plan.risk_level.slice(1)} risk`}
              </Badge>
            </div>

            <p className="mt-3 flex-1 text-[13.5px] leading-relaxed text-muted">
              {plan.description}
            </p>

            <dl className="mt-5 space-y-2.5 rounded-xl bg-surface-2 p-4">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[12.5px] text-muted">Minimum</dt>
                <dd className="text-[13px] font-semibold text-body tabular">
                  {formatCurrency(plan.min_amount)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[12.5px] text-muted">Maximum</dt>
                <dd className="text-[13px] font-semibold text-body tabular">
                  {plan.max_amount ? formatCurrency(plan.max_amount) : "No limit"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-1.5 text-[12.5px] text-muted">
                  <Clock className="size-3.5" aria-hidden />
                  Duration
                </dt>
                <dd className="text-[13px] font-semibold text-body">
                  {formatDuration(plan.duration_days)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-1.5 text-[12.5px] text-muted">
                  <TrendingUp className="size-3.5" aria-hidden />
                  Applicable return
                </dt>
                <dd className="text-[13px] font-semibold text-brand-strong tabular">
                  {formatPercent(plan.return_rate)}
                </dd>
              </div>
            </dl>

            <p className="mt-3.5 flex items-start gap-2 text-[11.5px] leading-relaxed text-muted">
              <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-muted" aria-hidden />
              {plan.risk_disclosure ??
                "Returns are not guaranteed and capital is at risk. Capital is committed for the full duration."}
            </p>

            <Link
              href={`/investment-plans/${plan.slug}`}
              className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-brand transition-colors hover:text-brand-strong"
            >
              View details
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </article>
        );
      })}
    </div>
  );
}
