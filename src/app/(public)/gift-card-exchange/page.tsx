import type { Metadata } from "next";
import { Camera, CheckCircle2, Clock, ShieldCheck } from "lucide-react";
import { PageHero } from "@/components/public/page-hero";
import { Section, SectionHeading } from "@/components/public/section";
import { CtaBanner } from "@/components/public/sections/cta-banner";
import { getGiftCardBrands } from "@/lib/services/public-content";

export const metadata: Metadata = {
  title: "Gift Card Exchange",
  description:
    "Exchange supported gift cards for available balance through a verified review process.",
  alternates: { canonical: "/gift-card-exchange" },
};

export default async function GiftCardExchangePage() {
  const brands = await getGiftCardBrands();

  const steps = [
    {
      icon: Camera,
      title: "Photograph the card",
      body: "Upload a clear image of the card and the code area. The card should be sealed and unscratched.",
    },
    {
      icon: ShieldCheck,
      title: "We verify it",
      body: "An authorised administrator reviews your submission and the images you provided.",
    },
    {
      icon: CheckCircle2,
      title: "Balance is credited",
      body: "Once verified, the approved value is credited to your available balance with a matching transaction.",
    },
    {
      icon: Clock,
      title: "You track it",
      body: "Every submission has a reference and a status you can follow from your dashboard.",
    },
  ];

  return (
    <>
      <PageHero
        eyebrow="Gift card exchange"
        title="Turn a gift card into usable balance."
        description="Submit the card details and clear photographs, then track the review. Nothing is credited until an authorised administrator has verified the card, and every approval creates a matching transaction record."
      />

      <Section tone="surface">
        <SectionHeading
          eyebrow="Accepted brands"
          title="Brands currently enabled for exchange."
          description="Our administrators add, edit and disable brands, so this list always reflects what we can actually process."
        />

        {brands.length ? (
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {brands.map((brand) => (
              <article
                key={brand.id}
                className="flex flex-col rounded-card border border-line bg-surface p-5 shadow-card transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-panel"
              >
                <div className="flex items-center gap-3">
                  {brand.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={brand.logo_url}
                      alt={brand.name}
                      className="h-9 w-auto max-w-[110px] object-contain"
                    />
                  ) : (
                    <span className="flex size-10 items-center justify-center rounded-xl bg-surface-2 text-[13px] font-semibold uppercase text-muted">
                      {brand.name.slice(0, 2)}
                    </span>
                  )}
                </div>

                <h3 className="mt-4 text-[15px] font-semibold tracking-tight text-body">
                  {brand.name}
                </h3>
                <p className="mt-1.5 flex-1 text-[12.5px] leading-relaxed text-muted">
                  {brand.description}
                </p>

                <dl className="mt-4 space-y-1.5 border-t border-line pt-3.5 text-[12px]">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted">Exchange rate</dt>
                    <dd className="font-semibold text-body tabular">
                      {brand.exchange_rate.toFixed(2)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted">Currencies</dt>
                    <dd className="font-semibold text-body">
                      {brand.currencies.join(", ")}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted">Regions</dt>
                    <dd className="font-semibold text-body">
                      {brand.countries.join(", ")}
                    </dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-10 text-center text-[14px] text-muted">
            No gift card brands are currently enabled. Please check back soon.
          </p>
        )}
      </Section>

      <Section tone="canvas">
        <SectionHeading
          eyebrow="The process"
          title="Four steps from submission to balance."
        />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="rounded-card border border-line bg-surface p-5 shadow-card"
              >
                <div className="flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-surface-2 text-brand-strong">
                    <Icon className="size-[18px]" aria-hidden />
                  </span>
                  <span className="text-[24px] font-semibold leading-none text-line tabular">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-4 text-[14.5px] font-semibold tracking-tight text-body">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
                  {step.body}
                </p>
              </div>
            );
          })}
        </div>
      </Section>

      <Section tone="surface">
        <div className="mx-auto max-w-3xl">
          <SectionHeading
            align="left"
            eyebrow="What we need from you"
            title="Clear images make fast reviews."
          />
          <ul className="mt-6 space-y-3.5">
            {[
              "A clear photograph of the front of the card, with all edges visible.",
              "A clear photograph of the code or PIN area — cover the code in your own copy if you like, but the reviewer must be able to read it.",
              "The card code and PIN exactly as printed, including any dashes.",
              "The face value of the card and the region the card was issued in.",
            ].map((item) => (
              <li key={item} className="flex gap-3 text-[14px] leading-relaxed text-muted">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand/70" />
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-6 rounded-card border-l-2 border-brand bg-surface-2 p-4 text-[13px] leading-relaxed text-muted">
            Card codes and PINs are encrypted before they are stored and are
            never shown in ordinary administrative lists. A screenshot on its
            own is not treated as proof that a card has been redeemed.
          </p>
        </div>
      </Section>

      <CtaBanner
        title="Ready to exchange a card?"
        description="Joining is by referral invitation only. Once you have joined, submit your card details and photographs, and follow the review from your dashboard."
      />
    </>
  );
}
