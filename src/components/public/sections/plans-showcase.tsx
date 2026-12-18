import Link from "next/link";
import { ArrowRight, Clock, TrendingUp } from "lucide-react";
import type { InvestmentPlan } from "@/lib/types";
import { formatCurrency, formatDuration, formatPercent } from "@/lib/utils";
import { Reveal } from "@/components/public/landing/reveal";

/**
 * The published plans.
 *
 * Only plans an administrator has published are shown, with the same terms
 * the product page states — duration, return, minimum, maximum and risk.
 */
export function PlansShowcase({ plans }: { plans: InvestmentPlan[] }) {
  if (!plans.length) {
    return (
      <p className="mt-12 text-center text-[14px] text-muted">
        No investment plans are currently available. Please check back soon.
      </p>
    );
  }

  return (
    <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {plans.map((plan, index) => {
        const category = plan.category as { name?: string } | null;

        return (
          <Reveal key={plan.id} delay={index * 70}>
            <article className="group flex h-full flex-col rounded-[26px] border border-black/[0.07] bg-white p-7 transition-[transform,box-shadow,border-color] duration-500 hover:-translate-y-1.5 hover:border-gold/40 hover:shadow-[0_26px_56px_-30px_rgba(11,18,32,0.4)]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-gold-deep">
                    {category?.name ?? "Investment"}
                  </p>
                  <h3 className="mt-2.5 font-display text-[27px] font-medium leading-tight text-ink">
                    {plan.name}
                  </h3>
                </div>

                <p className="font-display text-[30px] font-medium leading-none text-gold-deep tabular">
                  {formatPercent(plan.return_rate, 2)}
                </p>
              </div>

              <p className="mt-4 flex-1 text-[13.5px] leading-relaxed text-muted">
                {plan.description}
              </p>

              <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-black/[0.06] bg-black/[0.06]">
                <div className="bg-[#faf8f4] px-4 py-3.5">
                  <dt className="text-[11px] uppercase tracking-[0.1em] text-muted">
                    Minimum
                  </dt>
                  <dd className="mt-1 text-[14px] font-semibold text-ink tabular">
                    {formatCurrency(plan.min_amount, "USD", { decimals: 0 })}
                  </dd>
                </div>
                <div className="bg-[#faf8f4] px-4 py-3.5">
                  <dt className="text-[11px] uppercase tracking-[0.1em] text-muted">
                    Maximum
                  </dt>
                  <dd className="mt-1 text-[14px] font-semibold text-ink tabular">
                    {plan.max_amount
                      ? formatCurrency(plan.max_amount, "USD", { decimals: 0 })
                      : "No limit"}
                  </dd>
                </div>
                <div className="bg-[#faf8f4] px-4 py-3.5">
                  <dt className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.1em] text-muted">
                    <Clock className="size-3.5" aria-hidden />
                    Duration
                  </dt>
                  <dd className="mt-1 text-[14px] font-semibold text-ink">
                    {formatDuration(plan.duration_days)}
                  </dd>
                </div>
                <div className="bg-[#faf8f4] px-4 py-3.5">
                  <dt className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.1em] text-muted">
                    <TrendingUp className="size-3.5" aria-hidden />
                    Return
                  </dt>
                  <dd className="mt-1 text-[14px] font-semibold text-ink">
                    {plan.return_type === "fixed" ? "Fixed" : plan.return_type}
                  </dd>
                </div>
              </dl>

              <div className="mt-6 flex items-center justify-between gap-4">
                <p className="text-[11.5px] leading-relaxed text-muted">
                  {plan.risk_level === "moderate"
                    ? "Moderate risk"
                    : `${plan.risk_level.charAt(0).toUpperCase()}${plan.risk_level.slice(1)} risk`}
                </p>
                <Link
                  href={`/investment-plans/${plan.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-4 py-2 text-[12.5px] font-medium text-ink transition-colors duration-300 hover:border-gold/50 hover:bg-gold/[0.06] hover:text-gold-deep"
                >
                  View terms
                  <ArrowRight
                    className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              </div>
            </article>
          </Reveal>
        );
      })}
    </div>
  );
}
