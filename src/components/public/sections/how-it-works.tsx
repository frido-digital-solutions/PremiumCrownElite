import {
  BadgeCheck,
  Banknote,
  Landmark,
  Search,
  Send,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Reveal } from "@/components/public/landing/reveal";

const STEPS = [
  {
    icon: UserCheck,
    title: "Create your account",
    body: "Register with your name, email, phone number and country. It takes a couple of minutes.",
  },
  {
    icon: BadgeCheck,
    title: "Verify your email",
    body: "Open the confirmation link we send you so your account can be activated.",
  },
  {
    icon: ShieldCheck,
    title: "Complete account setup",
    body: "Finish your profile and confirm the details we hold for you.",
  },
  {
    icon: Search,
    title: "Choose a service",
    body: "Pick an investment plan, a deposit rail, a gift card exchange or a withdrawal method.",
  },
  {
    icon: Banknote,
    title: "Submit the information",
    body: "Enter the amount and any reference, payment evidence or card photographs we need.",
  },
  {
    icon: Landmark,
    title: "We verify and process",
    body: "An authorised administrator checks the instruction before anything is credited.",
  },
  {
    icon: Send,
    title: "Track it end to end",
    body: "Every request has a reference, a status and a full activity history in your dashboard.",
  },
];

/**
 * The journey.
 *
 * Seven steps, the same for every service: the flow a client actually walks,
 * written once and reused everywhere.
 */
export function HowItWorks() {
  return (
    <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {STEPS.map((step, index) => {
        const Icon = step.icon;
        return (
          <Reveal key={step.title} delay={index * 60}>
            <div className="group relative flex h-full flex-col rounded-[24px] border border-black/[0.07] bg-white p-7 transition-[transform,box-shadow,border-color] duration-500 hover:-translate-y-1 hover:border-gold/35 hover:shadow-[0_22px_50px_-30px_rgba(11,18,32,0.45)]">
              <div className="flex items-center justify-between">
                <span className="flex size-12 items-center justify-center rounded-2xl border border-gold/25 bg-gold/[0.06] text-gold-deep transition-colors duration-500 group-hover:bg-gold group-hover:text-ink">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="font-display text-[34px] font-medium leading-none text-black/[0.08] tabular">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>

              <h3 className="mt-6 font-display text-[21px] font-medium leading-snug text-ink">
                {step.title}
              </h3>
              <p className="mt-2.5 text-[13px] leading-relaxed text-muted">
                {step.body}
              </p>
            </div>
          </Reveal>
        );
      })}
    </div>
  );
}
