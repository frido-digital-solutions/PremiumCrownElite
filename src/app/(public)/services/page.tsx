import type { Metadata } from "next";
import { PageHero } from "@/components/public/page-hero";
import { Section, SectionHeading } from "@/components/public/section";
import { ServicesGrid } from "@/components/public/sections/services-grid";
import { CtaBanner } from "@/components/public/sections/cta-banner";
import { getServices } from "@/lib/services/public-content";

export const metadata: Metadata = {
  title: "Our Services",
  description:
    "Investment management, gift card exchange, bank and cryptocurrency deposits, account management and withdrawals on one platform.",
  alternates: { canonical: "/services" },
};

export default async function ServicesPage() {
  const services = await getServices();

  return (
    <>
      <PageHero
        eyebrow="Our services"
        title="Six services. One account. One ledger."
        description="Every service below runs on the same account and the same transaction history, so you always know exactly what is available, what is committed and what has returned."
      />

      <Section tone="surface">
        <ServicesGrid services={services} />
      </Section>

      <Section tone="canvas">
        <div className="mx-auto max-w-3xl">
          <SectionHeading
            align="left"
            eyebrow="Working together"
            title="How the services fit into one journey."
          />
          <div className="mt-6 space-y-5 text-[14.5px] leading-relaxed text-muted">
            <p>
              A typical client funds the account with a bank transfer or a
              cryptocurrency deposit, converts a gift card when they need
              liquidity, commits part of the balance to an investment plan with
              published terms, and withdraws what they need when they need it.
            </p>
            <p>
              Because everything shares one ledger, each step is visible as its
              own transaction with a reference, and your available balance always
              reflects only what has actually been verified and credited.
            </p>
          </div>
        </div>
      </Section>

      <CtaBanner />
    </>
  );
}
