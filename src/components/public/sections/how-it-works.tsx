import {
  Activity,
  ClipboardCheck,
  Compass,
  UserPlus,
} from "lucide-react";
import { Reveal } from "@/components/public/landing/reveal";

const STEPS = [
  {
    icon: UserPlus,
    title: "Join with your invitation",
    body: "Use the referral code and account ID from your invitation email. Your name and email are already filled in; choose a password and complete your profile.",
  },
  {
    icon: Compass,
    title: "Choose a service",
    body: "Pick an investment plan, a deposit rail, a gift card exchange or a withdrawal method.",
  },
  {
    icon: ClipboardCheck,
    title: "Submit the details",
    body: "Enter the amount and add any reference, payment evidence or card photographs we need.",
  },
  {
    icon: Activity,
    title: "We verify, you track",
    body: "An administrator checks each request before it is credited. Follow every step in your dashboard.",
  },
];

/**
 * The four main stages of the journey.
 *
 * The full seven-step flow lives on the How it works page. The landing shows
 * the four stages a client walks for every service.
 */
export function HowItWorks() {
  return (
    <div className="mx-auto mt-14 grid max-w-[760px] gap-x-10 gap-y-12 sm:grid-cols-2">
      {STEPS.map((step, index) => {
        const Icon = step.icon;
        return (
          <Reveal key={step.title} delay={index * 70}>
            <div className="flex flex-col items-center text-center">
              <div className="relative">
                <span className="flex size-16 items-center justify-center rounded-[22px] border border-gold/30 bg-white text-gold-deep shadow-[0_18px_36px_-22px_rgba(11,18,32,0.45)]">
                  <Icon className="size-7" aria-hidden />
                </span>
                <span className="absolute -right-2.5 -top-2.5 flex size-6 items-center justify-center rounded-full bg-[#0b1220] text-[10.5px] font-semibold text-gold-soft tabular">
                  {index + 1}
                </span>
              </div>

              <h3 className="mt-5 font-display text-[24px] font-medium leading-tight text-ink">
                {step.title}
              </h3>
              <p className="mt-2.5 max-w-[34ch] text-[13.5px] leading-relaxed text-muted">
                {step.body}
              </p>
            </div>
          </Reveal>
        );
      })}
    </div>
  );
}
