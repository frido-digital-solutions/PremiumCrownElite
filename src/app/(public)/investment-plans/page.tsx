import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/public/page-hero";
import { Section, SectionHeading } from "@/components/public/section";
import { PlansGrid } from "@/components/public/sections/plans-grid";
import { CtaBanner } from "@/components/public/sections/cta-banner";
import { getMarketAssets, getPublicPlans } from "@/lib/services/public-content";

export const metadata: Metadata = {
  title: "Investment Plans",
  description:
    "Browse available investment plans with published minimums, maximums, duration and applicable return.",
  alternates: { canonical: "/investment-plans" },
};

export default async function InvestmentPlansPage() {
  const [plans, marketAssets] = await Promise.all([
    getPublicPlans(),
    getMarketAssets(),
  ]);

  return (
    <>
      <PageHero
        eyebrow="Investment plans"
        title="Products with their terms in plain sight."
        description="Only plans that are approved and currently available are listed. Each one publishes its minimum and maximum amount, duration and applicable return before you subscribe."
      />

      <Section tone="surface">
        {plans.length ? (
          <>
            <SectionHeading
              eyebrow="Available now"
              title={`${plans.length} plan${plans.length === 1 ? "" : "s"} open for subscription`}
              description="The rate that applies to your subscription is recorded when the investment is created and does not change during the term."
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

      <Section tone="canvas" id="markets">
        <SectionHeading
          eyebrow="Global markets"
          title="Market assets with a guaranteed minimum return."
          description="Beyond our fixed company plans you can invest in stocks, ETFs, crypto, forex, commodities, indices, bonds and real estate. Each asset publishes a return band; the platform guarantees the minimum rate even when the market does not."
          highlight="guaranteed"
        />
        {marketAssets.length ? (
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {marketAssets.map((asset) => (
              <article
                key={asset.id}
                className="flex flex-col rounded-card border border-line bg-surface p-5 shadow-card transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-panel"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    {asset.logo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={asset.logo_url}
                        alt=""
                        className="size-9 rounded-full border border-line bg-surface-2 p-1.5"
                      />
                    ) : (
                      <span
                        className="flex size-9 items-center justify-center rounded-full text-[10.5px] font-bold text-white"
                        style={{ background: asset.accent_color }}
                        aria-hidden
                      >
                        {asset.symbol.slice(0, 2)}
                      </span>
                    )}
                    <div>
                      <h3 className="text-[14px] font-semibold text-body">{asset.symbol}</h3>
                      <p className="text-[11.5px] text-muted">{asset.name}</p>
                    </div>
                  </div>
                </div>

                <p className="mt-3 flex-1 text-[12.5px] leading-relaxed text-muted">
                  {asset.description}
                </p>

                <dl className="mt-4 space-y-1.5 border-t border-line pt-3.5 text-[12px]">
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Return band</dt>
                    <dd className="font-semibold text-brand-strong tabular">
                      {Number(asset.min_return_rate).toFixed(1)}% – {Number(asset.max_return_rate).toFixed(1)}%
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Guaranteed min</dt>
                    <dd className="font-medium text-body tabular">
                      {Number(asset.min_return_rate).toFixed(1)}%
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Amount</dt>
                    <dd className="font-medium text-body tabular">
                      {new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number(asset.min_amount))}
                      {asset.max_amount ? ` – ${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number(asset.max_amount))}` : "+"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Duration</dt>
                    <dd className="font-medium text-body">{asset.duration_days} days</dd>
                  </div>
                </dl>

                <Link
                  href="/join"
                  className="mt-4 inline-flex items-center justify-center rounded-full bg-ink px-4 py-2.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#16233a]"
                >
                  Invest in {asset.symbol}
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-10 text-center text-[14px] text-muted">
            Market assets are being prepared. Please check back soon.
          </p>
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
              "Choose the plan whose duration and return fit your horizon.",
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
        description="Joining is by referral invitation only. Once you have joined, subscribe in a few steps and track the full life of every investment from allocation to settlement."
      />
    </>
  );
}
