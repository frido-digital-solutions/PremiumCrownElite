import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/public/page-hero";
import { Section, SectionHeading } from "@/components/public/section";
import { FaqAccordion } from "@/components/public/sections/faq-accordion";
import { CtaBanner } from "@/components/public/sections/cta-banner";
import { getFaqs } from "@/lib/services/public-content";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description:
    "Answers about deposits, gift card exchange, investments, withdrawals, fees and support.",
  alternates: { canonical: "/faq" },
};

export default async function FaqPage() {
  const faqs = await getFaqs();

  const categories = [...new Set(faqs.map((faq) => faq.category))];

  return (
    <>
      <PageHero
        eyebrow="Support"
        title="Frequently asked questions."
        description="Straight answers about how the platform works. Membership is by referral invitation only. Administrators publish and update these answers from the admin console, so they always reflect current policy."
      />

      <Section tone="surface">
        {faqs.length ? (
          <>
            {categories.length > 1 ? (
              <div className="mb-8 flex flex-wrap justify-center gap-2">
                {categories.map((category) => (
                  <span
                    key={category}
                    className="rounded-full border border-line bg-surface-2 px-3 py-1.5 text-[12px] font-medium capitalize text-muted"
                  >
                    {category.replace(/_/g, " ")}
                  </span>
                ))}
              </div>
            ) : null}
            <FaqAccordion faqs={faqs} showAll />
          </>
        ) : (
          <div className="mx-auto max-w-xl rounded-card border border-line bg-surface p-8 text-center shadow-card">
            <p className="text-[15px] font-semibold text-body">
              No questions have been published yet
            </p>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
              Our support team can answer anything in the meantime.
            </p>
            <Link
              href="/contact"
              className="mt-5 inline-block text-[13.5px] font-medium text-brand hover:underline"
            >
              Contact us
            </Link>
          </div>
        )}
      </Section>

      <CtaBanner
        title="Still have a question?"
        description="Open a support ticket and our team will reply in the conversation and by email."
        primaryLabel="Contact support"
        primaryHref="/contact"
        secondaryLabel="Join with a referral code"
        secondaryHref="/join"
      />
    </>
  );
}
