import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building2, Target } from "lucide-react";
import { buttonStyles } from "@/components/ui/button-styles";
import { Section, SectionHeading } from "@/components/public/section";
import { Hero } from "@/components/public/sections/hero";
import { ServicesGrid } from "@/components/public/sections/services-grid";
import { PlansGrid } from "@/components/public/sections/plans-grid";
import { HowItWorks } from "@/components/public/sections/how-it-works";
import { Partnerships, Stats } from "@/components/public/sections/partnerships";
import { DEFAULT_PARTNERSHIPS } from "@/lib/partners";
import { Testimonials } from "@/components/public/sections/testimonials";
import { FaqAccordion } from "@/components/public/sections/faq-accordion";
import { CtaBanner } from "@/components/public/sections/cta-banner";
import {
  getFaqs,
  getGiftCardBrands,
  getLiveStats,
  getPartnerships,
  getPublicPlans,
  getServices,
  getTestimonials,
} from "@/lib/services/public-content";
import { getCompanyIdentity, getPublicSetting, readJson } from "@/lib/services/settings";

export const metadata: Metadata = {
  title: "Smart capital. Steady growth.",
  description:
    "Investment management, gift card exchange, bank and cryptocurrency deposits, and account management on one professional financial platform.",
  alternates: { canonical: "/" },
};

export default async function LandingPage() {
  const [
    identity,
    services,
    plans,
    testimonials,
    faqs,
    partnerships,
    brands,
    liveStats,
    configuredStats,
    heroEyebrow,
    heroTitle,
    heroSubtitle,
    heroCtaPrimary,
    heroCtaSecondary,
    aboutText,
    missionText,
  ] = await Promise.all([
    getCompanyIdentity(),
    getServices(),
    getPublicPlans(),
    getTestimonials(),
    getFaqs(),
    getPartnerships(),
    getGiftCardBrands(),
    getLiveStats(),
    getPublicSetting<unknown>("public_stats", []),
    getPublicSetting<string>("hero_eyebrow", "FINANCIAL SERVICES, BUILT TO OPERATE"),
    getPublicSetting<string>("hero_title", "Put your capital to work, with clarity."),
    getPublicSetting<string>(
      "hero_subtitle",
      "Investment products with documented terms, multi-rail deposits you can track end to end, and a support desk that answers.",
    ),
    getPublicSetting<string>("hero_cta_primary", "Create an account"),
    getPublicSetting<string>("hero_cta_secondary", "Explore investment plans"),
    getPublicSetting<string>("company_about", ""),
    getPublicSetting<string>("company_mission", ""),
  ]);

  const adminStats = readJson<{ label: string; value: string; hint?: string }[]>(
    configuredStats,
    [],
  );

  // Only show statistics that come from approved configuration or live
  // platform data — never invented figures.
  const stats =
    adminStats.length > 0
      ? adminStats.slice(0, 4)
      : [
          {
            label: "Registered accounts",
            value: liveStats.accounts.toLocaleString("en-US"),
            hint: "Live platform count",
          },
          {
            label: "Investment plans",
            value: liveStats.plans.toLocaleString("en-US"),
            hint: "Currently available",
          },
          {
            label: "Gift card brands",
            value: brands.length.toLocaleString("en-US"),
            hint: "Accepted for exchange",
          },
          {
            label: "Services offered",
            value: services.length.toLocaleString("en-US"),
            hint: "Across one account",
          },
        ];

  return (
    <>
      <Hero
        eyebrow={heroEyebrow}
        title={heroTitle}
        subtitle={heroSubtitle}
        ctaPrimary={heroCtaPrimary}
        ctaSecondary={heroCtaSecondary}
      />

      {/* About */}
      <Section tone="surface">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <SectionHeading
              align="left"
              eyebrow="About the company"
              title="A financial platform built around clarity, not complexity."
            />
            <p className="mt-5 text-[14px] leading-relaxed text-muted">
              {aboutText || identity.about || identity.description}
            </p>
            {missionText ? (
              <div className="mt-6 flex gap-3.5 rounded-card border-l-2 border-brand bg-surface-2 p-4">
                <Target className="mt-0.5 size-[18px] shrink-0 text-brand" aria-hidden />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                    Our mission
                  </p>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-body">
                    {missionText}
                  </p>
                </div>
              </div>
            ) : null}
            <Link
              href="/about"
              className="mt-6 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-brand transition-colors hover:text-brand-strong"
            >
              Read more about us
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                icon: <Building2 className="size-5" aria-hidden />,
                title: "One account",
                body: "Deposits, investments, exchanges and withdrawals share a single ledger.",
              },
              {
                icon: <Target className="size-5" aria-hidden />,
                title: "Published terms",
                body: "Every plan states its duration, return and risk before you commit.",
              },
              {
                icon: <ArrowRight className="size-5" aria-hidden />,
                title: "Tracked end to end",
                body: "References, statuses and an activity history on every request.",
              },
              {
                icon: <Building2 className="size-5" aria-hidden />,
                title: "Human support",
                body: "A real conversation with the team, not a ticket black hole.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-card border border-line bg-surface p-5 shadow-card"
              >
                <span className="flex size-10 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
                  {item.icon}
                </span>
                <h3 className="mt-4 text-[14px] font-semibold tracking-tight text-body">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* Services */}
      <Section tone="canvas">
        <SectionHeading
          eyebrow="Our services"
          title="Everything you need to move and manage money."
          description="Six services on one account, each with its own clear workflow, published terms and full transaction history."
        />
        <ServicesGrid services={services} />
      </Section>

      {/* Investment plans */}
      <Section tone="surface">
        <SectionHeading
          eyebrow="Investment plans"
          title="Products with the terms written down."
          description="Each plan publishes its minimum and maximum amount, duration, applicable return and risk level before you subscribe. Only plans that are approved and currently available are listed here."
        />
        <PlansGrid plans={plans.slice(0, 6)} />
        {plans.length > 3 ? (
          <div className="mt-9 text-center">
            <Link
              href="/investment-plans"
              className={buttonStyles({ variant: "secondary", size: "md" })}
            >
              View all investment plans
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        ) : null}
      </Section>

      {/* How it works */}
      <Section tone="canvas">
        <SectionHeading
          eyebrow="How it works"
          title="From sign-up to settlement, in seven steps."
          description="The same journey every time, whether you are funding the account, exchanging a gift card or taking out an investment."
        />
        <HowItWorks />
      </Section>

      {/* Partnerships — always part of the home page. */}
      <Section tone="surface">
        <SectionHeading
          eyebrow="In partnership with"
          title="The organisations our platform is built around."
          description="Banking rails, card networks and digital asset institutions that our platform works with every day."
        />
        <Partnerships
          partnerships={partnerships.length ? partnerships : DEFAULT_PARTNERSHIPS}
        />
      </Section>

      {/* Statistics */}
      <Section tone="ink" className="!py-16 sm:!py-20">
        <SectionHeading
          invert
          eyebrow="By the numbers"
          title="The platform, measured."
          description="Figures below come from live platform data or administrator-approved configuration."
        />
        <Stats stats={stats} />
      </Section>

      {/* Testimonials */}
      {testimonials.length ? (
        <Section tone="surface">
          <SectionHeading
            eyebrow="Testimonials"
            title="What our clients say."
            description="Only approved testimonials published by our administrators appear here."
          />
          <Testimonials testimonials={testimonials} />
        </Section>
      ) : null}

      {/* FAQ */}
      {faqs.length ? (
        <Section tone="canvas">
          <SectionHeading
            eyebrow="FAQ"
            title="Questions we hear most."
            description="If your question is not answered here, our support team will be happy to help."
          />
          <FaqAccordion faqs={faqs} />
          <div className="mt-8 text-center">
            <Link
              href="/faq"
              className="text-[13.5px] font-medium text-brand transition-colors hover:text-brand-strong"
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
