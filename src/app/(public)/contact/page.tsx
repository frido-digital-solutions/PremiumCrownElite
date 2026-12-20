import type { Metadata } from "next";
import Link from "next/link";
import { Clock, KeyRound, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { PageHero } from "@/components/public/page-hero";
import { Section } from "@/components/public/section";
import { ContactForm } from "@/components/public/sections/contact-form";
import { CtaBanner } from "@/components/public/sections/cta-banner";
import { getCompanyIdentity } from "@/lib/services/settings";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Get in touch with the Premium Crown Elite support team by email, phone or support ticket.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const identity = await getCompanyIdentity();

  const channels = [
    {
      icon: Mail,
      label: "Email",
      value: identity.email,
      href: identity.email ? `mailto:${identity.email}` : undefined,
    },
    {
      icon: Phone,
      label: "Phone",
      value: identity.phone,
      href: identity.phone
        ? `tel:${identity.phone.replace(/[^\d+]/g, "")}`
        : undefined,
    },
    {
      icon: MapPin,
      label: "Office",
      value: identity.address,
    },
    {
      icon: Clock,
      label: "Support hours",
      value: "Monday to Friday, 09:00 – 18:00 (GMT)",
    },
  ];

  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="Talk to a person, not a form."
        description="Send us a message and it lands directly in the support desk. Clients can also open a ticket from their dashboard and follow the conversation there. Joining Premium Crown Elite is by referral invitation only."
      />

      <Section tone="surface">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
          <div className="space-y-4">
            {channels.map((channel) => {
              const Icon = channel.icon;
              const content = (
                <>
                  <span className="flex size-10 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
                    <Icon className="size-[18px]" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-muted">
                      {channel.label}
                    </p>
                    <p className="mt-1 break-words text-[13.5px] font-medium text-body">
                      {channel.value || "—"}
                    </p>
                  </div>
                </>
              );

              return channel.href ? (
                <a
                  key={channel.label}
                  href={channel.href}
                  className="flex items-center gap-3.5 rounded-card border border-line bg-surface p-4 shadow-card transition-[transform,box-shadow,border-color] hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-panel"
                >
                  {content}
                </a>
              ) : (
                <div
                  key={channel.label}
                  className="flex items-center gap-3.5 rounded-card border border-line bg-surface p-4 shadow-card"
                >
                  {content}
                </div>
              );
            })}

            <div className="flex gap-3.5 rounded-card border border-line bg-surface-2 p-4">
              <MessageCircle
                className="mt-0.5 size-[18px] shrink-0 text-brand"
                aria-hidden
              />
              <div>
                <p className="text-[13px] font-semibold text-body">
                  Already have an account?
                </p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                  Open a support ticket from your dashboard to attach files and
                  keep the whole conversation in one place.
                </p>
              </div>
            </div>

            <div className="flex gap-3.5 rounded-card border border-line bg-surface-2 p-4">
              <KeyRound
                className="mt-0.5 size-[18px] shrink-0 text-gold-deep"
                aria-hidden
              />
              <div>
                <p className="text-[13px] font-semibold text-body">
                  New to Premium Crown Elite?
                </p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                  Membership is by referral invitation only. If you have
                  received a referral code and account ID by email, use the{" "}
                  <Link
                    href="/join"
                    className="font-medium text-gold-deep underline-offset-2 hover:underline"
                  >
                    Join page
                  </Link>{" "}
                  to complete your registration.
                </p>
              </div>
            </div>
          </div>

          <ContactForm />
        </div>
      </Section>

      <CtaBanner
        title="Prefer to browse first?"
        description="Read about our services, the investment plans we publish and exactly how each status works."
        primaryLabel="Explore services"
        primaryHref="/services"
        secondaryLabel="See investment plans"
        secondaryHref="/investment-plans"
      />
    </>
  );
}
