import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Section, SectionHeading } from "@/components/public/section";
import { Hero, type HeroSlide } from "@/components/public/sections/hero";
import { PartnersMarquee } from "@/components/public/sections/partners-marquee";
import {
  TrustStats,
  DEFAULT_STAT_DEPOSITED,
  DEFAULT_STAT_INVESTORS,
} from "@/components/public/sections/trust-stats";
import {
  ServicesGrid,
  SERVICE_IMAGES,
} from "@/components/public/sections/services-grid";
import { MarketPulse } from "@/components/public/sections/market-pulse";
import { MarketsShowcase } from "@/components/public/sections/markets-showcase";
import { TrustPillars } from "@/components/public/sections/trust-pillars";
import { SpreadsBand } from "@/components/public/sections/spreads-band";
import { SecurityBand } from "@/components/public/sections/security-band";
import { PlansShowcase } from "@/components/public/sections/plans-showcase";
import { GrowthCalculator } from "@/components/public/sections/growth-calculator";
import { HowItWorks } from "@/components/public/sections/how-it-works";
import { FaqAccordion } from "@/components/public/sections/faq-accordion";
import { CtaBanner } from "@/components/public/sections/cta-banner";
import { DEFAULT_PARTNERSHIPS } from "@/lib/partners";
import {
  getFaqs,
  getMarketAssets,
  getPartnerships,
  getPublicPlans,
  getServices,
} from "@/lib/services/public-content";
import { getCompanyIdentity, getPublicSetting } from "@/lib/services/settings";

export async function generateMetadata(): Promise<Metadata> {
  const identity = await getCompanyIdentity();
  return {
    title: identity.siteTitle || "Premium Crown Elite",
    description:
      identity.siteDescription ||
      "Private wealth management, managed investment products, gift card exchange and multi-rail deposits on one professional financial platform.",
    alternates: { canonical: "/" },
  };
}

export default async function LandingPage() {
  const [
    identity,
    services,
    plans,
    faqs,
    partnerships,
    marketAssets,
    heroCtaPrimary,
    heroCtaSecondary,
    aboutText,
    missionText,
    statDeposited,
    statInvestors,
  ] = await Promise.all([
    getCompanyIdentity(),
    getServices(),
    getPublicPlans(),
    getFaqs(),
    getPartnerships(),
    getMarketAssets(),
    getPublicSetting<string>("hero_cta_primary", "Join with a referral code"),
    getPublicSetting<string>("hero_cta_secondary", "Explore investment plans"),
    getPublicSetting<string>("company_about", ""),
    getPublicSetting<string>("company_mission", ""),
    getPublicSetting<string>("house_stat_deposited", DEFAULT_STAT_DEPOSITED),
    getPublicSetting<string>("house_stat_investors", DEFAULT_STAT_INVESTORS),
  ]);

  // Older installations stored the direct-registration label. Show the
  // invitation wording instead of a call to action that no longer exists.
  const heroCtaLabel =
    !heroCtaPrimary || heroCtaPrimary.trim().toLowerCase() === "create an account"
      ? "Join with a referral code"
      : heroCtaPrimary;

  const heroSlides: HeroSlide[] = services
    .map((service) => ({
      name: service.name,
      description: service.description,
      image: service.image_url ?? SERVICE_IMAGES[service.slug] ?? "",
      href: service.link ?? `/services#${service.slug}`,
    }))
    .filter((slide) => Boolean(slide.image));

  const calculatorPlans = plans.map((plan) => ({
    id: plan.id,
    slug: plan.slug,
    name: plan.name,
    category: (plan.category as { name?: string } | null)?.name ?? "Investment",
    min_amount: Number(plan.min_amount),
    max_amount: Number(plan.max_amount),
    duration_days: Number(plan.duration_days),
    return_rate: Number(plan.return_rate),
  }));

  return (
    <>
      <Hero
        ctaPrimary={heroCtaLabel}
        ctaSecondary={heroCtaSecondary}
        slides={heroSlides}
      />

      <PartnersMarquee
        partners={partnerships.length ? partnerships : DEFAULT_PARTNERSHIPS}
      />

      <MarketPulse />

      <TrustStats
        about={aboutText || identity.about || identity.description}
        mission={missionText}
        deposited={statDeposited}
        investors={statInvestors}
      />

      <MarketsShowcase assets={marketAssets} />

      <SpreadsBand />

      {/* Services */}
      <Section tone="canvas">
        <SectionHeading
          eyebrow="Our services"
          title="Everything you need to move and manage money."
          description="Six services on one account, each with its own clear workflow, published terms and a full transaction history."
          highlight="money"
        />
        <ServicesGrid services={services} />
      </Section>

      {/* Plans */}
      <Section tone="canvas" className="pt-4 sm:pt-5 lg:pt-6">
        <SectionHeading
          eyebrow="Investment plans"
          title="Products with the terms written down."
          description="Each plan publishes its minimum and maximum amount, duration and applicable return before you subscribe. Only plans that are approved and currently available are listed here."
          highlight="terms"
        />
        <PlansShowcase plans={plans.slice(0, 6)} />
        {plans.length > 3 ? (
          <div className="mt-10 text-center">
            <Link
              href="/investment-plans"
              className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-7 py-3.5 text-[13.5px] font-medium text-ink transition-colors hover:border-gold/50 hover:text-gold-deep"
            >
              View all investment plans
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        ) : null}
      </Section>

      <TrustPillars />

      <SecurityBand />

      {/* How it works */}
      <Section tone="canvas" className="pt-0 sm:pt-0 lg:pt-0">
        <SectionHeading
          eyebrow="How it works"
          title="From invitation to settlement, in four clear steps."
          description="The same journey every time, whether you are funding the account, exchanging a gift card or opening an investment."
        />
        <HowItWorks />
        <div className="mt-12 text-center">
          <Link
            href="/how-it-works"
            className="inline-flex items-center gap-2 text-[13.5px] font-medium text-gold-deep transition-colors hover:text-gold"
          >
            See the full seven-step journey
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </Section>

      {/* Calculator */}
      <Section tone="canvas" className="pt-4 sm:pt-5 lg:pt-6">
        <SectionHeading
          eyebrow="Projection"
          title="See what a published plan would do with your money."
          description="Choose one of the plans above, set the amount and the number of terms. The figures come from that plan's own published return — nothing here is an assumed rate."
          highlight="published"
        />
        {calculatorPlans.length ? (
          <GrowthCalculator plans={calculatorPlans} />
        ) : (
          <p className="mt-12 text-center text-[14px] text-muted">
            No plans are published yet, so there is nothing to project. Please
            check back soon.
          </p>
        )}
      </Section>

      {/* FAQ */}
      {faqs.length ? (
        <Section tone="surface">
          <SectionHeading
            eyebrow="FAQ"
            title="Questions we hear most."
            description="If your question is not answered here, our support team will be happy to help."
          />
          <FaqAccordion faqs={faqs} />
          <div className="mt-8 text-center">
            <Link
              href="/faq"
              className="text-[13.5px] font-medium text-gold-deep transition-colors hover:text-gold"
            >
              See all questions
            </Link>
          </div>
        </Section>
      ) : null}

      <CtaBanner />
    </>
  );
}
