import type { Metadata } from "next";
import { PageHero } from "@/components/public/page-hero";
import { Section, SectionHeading } from "@/components/public/section";
import { HowItWorks } from "@/components/public/sections/how-it-works";
import { CtaBanner } from "@/components/public/sections/cta-banner";

export const metadata: Metadata = {
  title: "How It Works",
  description:
    "The seven step journey from your referral invitation to tracking a completed transaction.",
  alternates: { canonical: "/how-it-works" },
};

export default function HowItWorksPage() {
  return (
    <>
      <PageHero
        eyebrow="How it works"
        title="The same journey, every time."
        description="Whether you are funding the account, exchanging a gift card, subscribing to a plan or taking funds out, the workflow is the same — and every step is visible to you."
      />

      <Section tone="surface">
        <SectionHeading
          eyebrow="Seven steps"
          title="From invitation to settlement."
          description="Nothing is credited to your balance until the relevant verification step has been completed."
        />
        <HowItWorks />
      </Section>

      <Section tone="canvas">
        <div className="mx-auto max-w-3xl">
          <SectionHeading
            align="left"
            eyebrow="Where things stand"
            title="What each status means."
          />
          <dl className="mt-6 space-y-4">
            {[
              ["Pending", "Your request has been received and is waiting to be reviewed."],
              ["Under review", "An administrator is checking the details you provided."],
              ["Info requested", "We need something further from you before we can continue."],
              ["Approved", "The request has been verified and the funds have been credited."],
              ["Processing", "Approved and actively being completed."],
              ["Paid", "The money has actually been sent and the transaction is settled."],
              ["Declined", "We could not verify the request, so nothing has been credited."],
              ["Expired", "The session passed its deadline before it was confirmed."],
            ].map(([status, meaning]) => (
              <div
                key={status}
                className="flex flex-col gap-1 rounded-card border border-line bg-surface p-4 sm:flex-row sm:gap-5"
              >
                <dt className="w-40 shrink-0 text-[13px] font-semibold text-body">
                  {status}
                </dt>
                <dd className="text-[13px] leading-relaxed text-muted">{meaning}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Section>

      <CtaBanner />
    </>
  );
}
