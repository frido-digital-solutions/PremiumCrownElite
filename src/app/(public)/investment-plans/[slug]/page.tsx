import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, Coins, TrendingUp, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PageHero } from "@/components/public/page-hero";
import { Section } from "@/components/public/section";
import { CtaBanner } from "@/components/public/sections/cta-banner";
import { getPublicPlans } from "@/lib/services/public-content";
import { formatCurrency, formatDuration, formatPercent } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const plans = await getPublicPlans();
  const plan = plans.find((entry) => entry.slug === slug);

  return {
    title: plan ? `${plan.name} investment plan` : "Investment plan",
    description: plan
      ? `${plan.description} Minimum ${formatCurrency(plan.min_amount)}, duration ${formatDuration(plan.duration_days)}.`
      : "Investment plan details.",
  };
}

export default async function InvestmentPlanDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const plans = await getPublicPlans();
  const plan = plans.find((entry) => entry.slug === slug);

  if (!plan) notFound();

  const category = plan.category as { name?: string; description?: string } | null;
  const tiers = (plan.return_schedules ?? []) as {
    id: string;
    tier_label: string;
    min_amount: number;
    max_amount: number | null;
    return_rate: number;
    notes: string | null;
  }[];

  const facts = [
    { icon: Coins, label: "Minimum investment", value: formatCurrency(plan.min_amount) },
    {
      icon: Coins,
      label: "Maximum investment",
      value: plan.max_amount ? formatCurrency(plan.max_amount) : "No maximum",
    },
    { icon: Clock, label: "Investment duration", value: formatDuration(plan.duration_days) },
    {
      icon: TrendingUp,
      label: "Applicable return",
      value:
        plan.return_type === "tiered"
          ? `${formatPercent(plan.return_rate)} – ${formatPercent(
              tiers.length ? Math.max(...tiers.map((tier) => tier.return_rate)) : plan.return_rate,
            )}`
          : formatPercent(plan.return_rate),
    },
    {
      icon: Users,
      label: "Eligibility",
      value: plan.eligibility ?? "Open to all verified account holders",
    },
  ];

  return (
    <>
      <PageHero
        eyebrow={category?.name ?? "Investment plan"}
        title={plan.name}
        description={plan.long_description ?? plan.description}
      />

      <Section tone="surface">
        <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <Badge tone="neutral">
                {plan.return_type === "tiered" ? "Tiered return" : "Fixed return"}
              </Badge>
              {plan.requires_approval ? (
                <Badge tone="info">Reviewed before activation</Badge>
              ) : null}
            </div>

            <dl className="mt-7 grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {facts.map((fact) => {
                const Icon = fact.icon;
                return (
                  <div key={fact.label}>
                    <dt className="flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.06em] text-muted">
                      <Icon className="size-3.5" aria-hidden />
                      {fact.label}
                    </dt>
                    <dd className="mt-1.5 text-[15px] font-semibold text-body">
                      {fact.value}
                    </dd>
                  </div>
                );
              })}
            </dl>

            {tiers.length ? (
              <div className="mt-9">
                <h2 className="text-[16px] font-semibold tracking-tight text-body">
                  Return tiers
                </h2>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
                  The tier is resolved from the amount you invest. Whichever tier
                  applies is recorded on your investment when it is created.
                </p>
                <div className="mt-4 overflow-hidden rounded-card border border-line bg-surface shadow-card">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-line bg-surface-2 text-left">
                        <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                          Tier
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                          Amount
                        </th>
                        <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                          Return
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {tiers.map((tier) => (
                        <tr key={tier.id}>
                          <td className="px-4 py-3 text-[13px] font-medium text-body">
                            {tier.tier_label}
                          </td>
                          <td className="px-4 py-3 text-[13px] text-muted tabular">
                            {formatCurrency(tier.min_amount)}
                            {tier.max_amount
                              ? ` – ${formatCurrency(tier.max_amount)}`
                              : "+"}
                          </td>
                          <td className="px-4 py-3 text-right text-[13px] font-semibold text-brand-strong tabular">
                            {formatPercent(tier.return_rate)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}

            {plan.terms ? (
              <div className="mt-9">
                <h2 className="text-[16px] font-semibold tracking-tight text-body">
                  Terms
                </h2>
                <p className="mt-2 whitespace-pre-line text-[13.5px] leading-relaxed text-muted">
                  {plan.terms}
                </p>
              </div>
            ) : null}
          </div>

          <aside>
            <div className="sticky top-24 rounded-card border border-line bg-surface p-6 shadow-card">
              <div className="mt-5 space-y-2.5 text-[13px] text-muted">
                <p className="flex items-center justify-between gap-3">
                  <span>Minimum</span>
                  <span className="font-semibold text-body tabular">
                    {formatCurrency(plan.min_amount)}
                  </span>
                </p>
                <p className="flex items-center justify-between gap-3">
                  <span>Duration</span>
                  <span className="font-semibold text-body">
                    {formatDuration(plan.duration_days)}
                  </span>
                </p>
                <p className="flex items-center justify-between gap-3">
                  <span>Return schedule</span>
                  <span className="font-semibold text-body">
                    {plan.return_schedule === "lump_sum" ? "Lump sum" : "Periodic"}
                  </span>
                </p>
              </div>

              <Link
                href="/join"
                className="mt-6 flex h-11 w-full items-center justify-center rounded-[10px] bg-brand text-sm font-medium text-ink shadow-brand transition-colors hover:bg-brand-strong"
              >
                Join with a referral code
              </Link>
              <p className="mt-3 text-center text-[11.5px] leading-relaxed text-muted">
                Premium Crown Elite is invitation only. Use the referral code
                and account ID from your invitation email to open your
                account. Existing clients can subscribe from the investment
                section of their dashboard.
              </p>
            </div>
          </aside>
        </div>
      </Section>

      <CtaBanner
        title="Questions about this plan?"
        description="Our support team can walk you through the terms and how settlement works before you subscribe."
        primaryLabel="Contact support"
        primaryHref="/contact"
        secondaryLabel="See all plans"
        secondaryHref="/investment-plans"
      />
    </>
  );
}
