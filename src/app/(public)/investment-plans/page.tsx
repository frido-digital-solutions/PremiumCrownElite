import type { Metadata } from "next";
import { PageHero } from "@/components/public/page-hero";
import { Section, SectionHeading } from "@/components/public/section";
import { PlansGrid } from "@/components/public/sections/plans-grid";
import { CtaBanner } from "@/components/public/sections/cta-banner";
import { getPublicPlans } from "@/lib/services/public-content";

export const metadata: Metadata = {
  title: "Investment Plans",
  description:
    "Browse available investment plans with published minimums, maximums, duration, applicable return and risk information.",
  alternates: { canonical: "/investment-plans" },
};

export default async function InvestmentPlansPage() {
  const plans = await getPublicPlans();

  return (
    <>
      <PageHero
        eyebrow="Investment plans"
        title="Products with their terms in plain sight."
        description="Only plans that are approved and currently available are listed. Each one publishes its minimum and maximum amount, duration, applicable return and risk level before you subscribe."
      />

      <Section tone="surface">
        {plans.length ? (
          <>
            <SectionHeading
              eyebrow="Available now"
              title={`${plans.length} plan${plans.length === 1 ? "" : "s"} open for subscription`}
              description="Returns are not guaranteed. The rate that applies to your subscription is recorded when the investment is created and does not change during the term."
            />
            <PlansGrid plans={plans} />
          </>
        ) : (
          <div className="mx-auto max-w-xl rounded-card border border-line bg-surface p-8 text-center shadow-card">
            <p className="text-[15px] font-semibold text-body">
              No plans are available right now
            </p>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
              Our administrators have not published an open plan at the moment.
              Please check back shortly, or contact our team to be notified.
            </p>
          </div>
        )}
      </Section>

      <Section tone="canvas">
        <div className="mx-auto max-w-3xl">
          <SectionHeading
            align="left"
            eyebrow="Before you subscribe"
            title="What happens when you invest."
          />
          <ol className="mt-6 space-y-4">
            {[
              "Choose the plan whose duration and risk fit your horizon.",
              "Enter the amount you want to commit. We validate it against the plan limits and your available balance.",
              "The amount moves from your available balance into your invested balance and a transaction record is created.",
              "Your investment appears in the dashboard with its own reference, activity history and maturity date.",
              "When the term completes, the principal and the applicable return are settled back to your available balance.",
            ].map((step, index) => (
              <li key={step} className="flex gap-4">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[12px] font-semibold text-brand-strong tabular">
                  {index + 1}
                </span>
                <p className="pt-1 text-[14px] leading-relaxed text-muted">{step}</p>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      <CtaBanner
        title="Found the right plan?"
        description="Open an account to subscribe, then track the full life of every investment from allocation to settlement."
      />
    </>
  );
}
