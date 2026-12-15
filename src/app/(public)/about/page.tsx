import type { Metadata } from "next";
import Link from "next/link";
import { Compass, Scale, ShieldCheck, Target } from "lucide-react";
import { buttonStyles } from "@/components/ui/button-styles";
import { PageHero } from "@/components/public/page-hero";
import { Section, SectionHeading } from "@/components/public/section";
import { CtaBanner } from "@/components/public/sections/cta-banner";
import { getCompanyIdentity } from "@/lib/services/settings";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn how Premium Crown Elite operates, the services we provide and the principles behind our platform.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const identity = await getCompanyIdentity();

  const principles = [
    {
      icon: Scale,
      title: "Terms before promises",
      body: "Every product publishes its duration, applicable return, minimum and maximum and risk level before you subscribe. Nothing about a plan is discovered after the fact.",
    },
    {
      icon: ShieldCheck,
      title: "Verification before credit",
      body: "Deposits, exchanges and withdrawals are only settled once the instruction has been verified by an authorised administrator, or confirmed on the relevant network for cryptocurrency.",
    },
    {
      icon: Compass,
      title: "One clear ledger",
      body: "Available, reserved and invested balances are tracked separately, and every movement carries a transaction record with a reference and a balance before and after.",
    },
    {
      icon: Target,
      title: "Support that answers",
      body: "A support ticket is a real conversation with a real person. You see every reply in one place and receive email reminders if we take too long.",
    },
  ];

  return (
    <>
      <PageHero
        eyebrow="About us"
        title="Financial services built to be understood."
        description={identity.about || identity.description}
      />

      <Section tone="surface">
        <div className="mx-auto max-w-3xl">
          <SectionHeading
            align="left"
            eyebrow="Who we are"
            title="A platform for people who want control over their money."
          />
          <div className="mt-6 space-y-5 text-[14.5px] leading-relaxed text-muted">
            <p>
              {identity.about ||
                identity.description ||
                "Premium Crown Elite operates a digital financial services platform. We combine disciplined investment products with practical everyday money services so clients can build, manage and access their funds through a single account."}
            </p>
            <p>
              The platform covers investment management, gift card exchange, bank
              transfer deposits, cryptocurrency deposits, account management and
              withdrawals. Each of those areas is governed by the same idea: the
              terms are published up front, the money only moves once the
              relevant check has been completed, and every movement is recorded
              so you can audit it yourself.
            </p>
            {identity.mission ? (
              <div className="rounded-card border-l-2 border-brand bg-surface-2 p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                  Our mission
                </p>
                <p className="mt-2 text-[14.5px] leading-relaxed text-body">
                  {identity.mission}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </Section>

      <Section tone="canvas">
        <SectionHeading
          eyebrow="How we work"
          title="Four principles we do not bend."
          description="These are the rules our administrators and our systems operate under."
        />
        <div className="mt-12 grid gap-4 sm:grid-cols-2">
          {principles.map((principle) => {
            const Icon = principle.icon;
            return (
              <article
                key={principle.title}
                className="rounded-card border border-line bg-surface p-6 shadow-card"
              >
                <span className="flex size-11 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-4 text-[15.5px] font-semibold tracking-tight text-body">
                  {principle.title}
                </h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
                  {principle.body}
                </p>
              </article>
            );
          })}
        </div>
      </Section>

      <Section tone="surface">
        <div className="mx-auto max-w-3xl text-center">
          <SectionHeading
            eyebrow="Start here"
            title="See what the platform actually does."
            description="Browse the live investment plans, the exchange brands we accept and the deposit and withdrawal rails available to you."
          />
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/investment-plans"
              className={buttonStyles({ variant: "primary", size: "lg" })}
            >
              View investment plans
            </Link>
            <Link
              href="/services"
              className={buttonStyles({ variant: "secondary", size: "lg" })}
            >
              Explore all services
            </Link>
          </div>
        </div>
      </Section>

      <CtaBanner />
    </>
  );
}
