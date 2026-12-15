import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/public/page-hero";
import { LegalContent } from "@/components/public/legal-content";
import { Section } from "@/components/public/section";
import { CtaBanner } from "@/components/public/sections/cta-banner";
import { getLegalPage } from "@/lib/services/public-content";

const SLUGS = [
  "privacy-policy",
  "terms-and-conditions",
  "risk-disclosure",
  "refund-policy",
  "cookie-policy",
] as const;

export type LegalSlug = (typeof SLUGS)[number];

export function isLegalSlug(value: string): value is LegalSlug {
  return (SLUGS as readonly string[]).includes(value);
}

export async function LegalPageView({ slug }: { slug: LegalSlug }) {
  const page = await getLegalPage(slug);
  if (!page) notFound();

  return (
    <>
      <PageHero
        eyebrow="Legal"
        title={page.title}
        description={`Last updated ${new Date(page.updated_at).toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        })}`}
      />
      <Section tone="surface">
        <div className="mx-auto max-w-3xl">
          <LegalContent content={page.content} />
        </div>
      </Section>
      <CtaBanner
        title="Questions about this policy?"
        description="Our support team can walk you through any of our terms, or explain how a specific request will be handled."
        primaryLabel="Contact support"
        primaryHref="/contact"
        secondaryLabel="Read the FAQ"
        secondaryHref="/faq"
      />
    </>
  );
}

export function legalMetadata(slug: LegalSlug): Metadata {
  const titles: Record<LegalSlug, string> = {
    "privacy-policy": "Privacy Policy",
    "terms-and-conditions": "Terms and Conditions",
    "risk-disclosure": "Risk Disclosure",
    "refund-policy": "Refund Policy",
    "cookie-policy": "Cookie Policy",
  };

  return {
    title: titles[slug],
    description: `Read the ${titles[slug]} for Premium Crown Elite.`,
    alternates: { canonical: `/${slug}` },
  };
}
