import {
  BadgeCheck,
  Banknote,
  Landmark,
  Search,
  Send,
  ShieldCheck,
  UserCheck,
} from "lucide-react";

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

export function HowItWorks() {
  return (
    <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {STEPS.map((step, index) => {
        const Icon = step.icon;
        return (
          <div
            key={step.title}
            className="relative rounded-card border border-line bg-surface p-5 shadow-card"
          >
            <div className="flex items-center justify-between">
              <span className="flex size-10 items-center justify-center rounded-xl bg-surface-2 text-brand-strong">
                <Icon className="size-[18px]" aria-hidden />
              </span>
              <span className="text-[26px] font-semibold leading-none text-line tabular">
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
  );
}
