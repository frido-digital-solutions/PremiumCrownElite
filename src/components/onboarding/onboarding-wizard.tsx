"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useActionState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import {
  completeOnboardingAction,
  saveOnboardingProgressAction,
} from "@/app/actions/onboarding";
import { BrandLoader } from "@/components/brand/brand-loader";
import { BrandLockup } from "@/components/brand/brand-lockup";
import { Field, Input, Select, Checkbox } from "@/components/ui/input";
import { PinKeypad } from "@/components/dashboard/transaction-pin";
import { cn } from "@/lib/utils";
import {
  ANNUAL_INCOME_BANDS,
  COUNTRIES,
  EMPLOYMENT_STATUS,
  INDUSTRIES,
  INTENDED_INVESTMENT_BANDS,
  INVESTING_EXPERIENCE,
  INVESTMENT_HORIZON,
  INVESTMENT_OBJECTIVES,
  LIQUID_NET_WORTH_BANDS,
  NET_WORTH_BANDS,
  REFERRAL_SOURCES,
  RISK_TOLERANCE,
  SOURCE_OF_FUNDS,
  STEP_META,
  type Option,
} from "@/lib/onboarding/steps";

export interface OnboardingAnswers {
  phone: string;
  dateOfBirth: string;
  country: string;
  employmentStatus: string;
  employerName: string;
  occupation: string;
  industry: string;
  annualIncomeBand: string;
  netWorthBand: string;
  liquidNetWorthBand: string;
  sourceOfFunds: string[];
  investmentObjective: string;
  riskTolerance: string;
  investmentHorizon: string;
  investingExperience: string;
  intendedInvestmentBand: string;
  referralSource: string;
  referralDetail: string;
  marketingOptIn: boolean;
  acceptTerms: boolean;
}

const EMPTY: OnboardingAnswers = {
  phone: "",
  dateOfBirth: "",
  country: "",
  employmentStatus: "",
  employerName: "",
  occupation: "",
  industry: "",
  annualIncomeBand: "",
  netWorthBand: "",
  liquidNetWorthBand: "",
  sourceOfFunds: [],
  investmentObjective: "",
  riskTolerance: "",
  investmentHorizon: "",
  investingExperience: "",
  intendedInvestmentBand: "",
  referralSource: "",
  referralDetail: "",
  marketingOptIn: false,
  acceptTerms: false,
};

const STEP_FIELDS: Record<number, (keyof OnboardingAnswers)[]> = {
  0: ["phone", "dateOfBirth", "country"],
  1: ["employmentStatus"],
  2: [
    "annualIncomeBand",
    "netWorthBand",
    "liquidNetWorthBand",
    "sourceOfFunds",
  ],
  3: [
    "investmentObjective",
    "riskTolerance",
    "investmentHorizon",
    "investingExperience",
  ],
  4: ["intendedInvestmentBand", "referralSource", "referralDetail"],
  5: ["acceptTerms"],
};

function labelFor(options: Option[], value: string) {
  return options.find((option) => option.value === value)?.label ?? value;
}

/**
 * Human labels for the questionnaire, used by the summary shown when an
 * answer is missing. Without it a mistake on a field that is not currently on
 * screen would leave the customer with a button that appears to do nothing.
 */
const ERROR_LABELS: Record<string, string> = {
  phone: "Mobile number",
  dateOfBirth: "Date of birth",
  country: "Country of residence",
  employmentStatus: "Employment status",
  employerName: "Employer",
  industry: "Industry",
  annualIncomeBand: "Annual income",
  netWorthBand: "Net worth",
  liquidNetWorthBand: "Liquid net worth",
  sourceOfFunds: "Source of funds",
  investmentObjective: "Primary investment objective",
  riskTolerance: "Risk tolerance",
  investmentHorizon: "Investment horizon",
  investingExperience: "Investing experience",
  intendedInvestmentBand: "Intended investment amount",
  referralSource: "How you found us",
  acceptTerms: "Terms of service and privacy policy",
};

/** A selectable card used for single-choice questions. */
function ChoiceGroup({
  name,
  options,
  value,
  onChange,
  columns = 2,
}: {
  name: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  columns?: 1 | 2;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={name}
      className={cn(
        "grid gap-2.5",
        columns === 2 ? "sm:grid-cols-2" : "grid-cols-1",
      )}
    >
      {/* The choice itself is a button, so the selected value is carried by a
          hidden field. Without it the answer never reaches the server. */}
      <input type="hidden" name={name} value={value} />
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              "group flex items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition-all duration-150",
              selected
                ? "border-gold bg-gold-soft/25 shadow-[0_0_0_1px_var(--vc-gold)]"
                : "border-line bg-surface hover:border-brand/40 hover:bg-surface-2",
            )}
          >
            <span
              className={cn(
                "mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full border transition-colors",
                selected
                  ? "border-gold bg-gold text-ink"
                  : "border-line bg-surface group-hover:border-brand/50",
              )}
            >
              {selected ? <Check className="size-3" strokeWidth={3} aria-hidden /> : null}
            </span>
            <span className="min-w-0">
              <span className="block text-[13.5px] font-medium text-body">
                {option.label}
              </span>
              {option.description ? (
                <span className="mt-0.5 block text-[12px] leading-relaxed text-muted">
                  {option.description}
                </span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function OnboardingWizard({
  initial,
  initialStep = 0,
  firstName,
}: {
  initial: Partial<OnboardingAnswers>;
  initialStep?: number;
  firstName: string;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState(Math.min(Math.max(initialStep, 0), 5));
  const [answers, setAnswers] = useState<OnboardingAnswers>({ ...EMPTY, ...initial });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const [state, formAction, isSubmitting] = useActionState(
    completeOnboardingAction,
    null,
  );
  const [progressState, saveProgress, isSavingProgress] = useActionState(
    saveOnboardingProgressAction,
    null,
  );

  // The transaction PIN is the last thing the customer does before the
  // account is activated: it is what authorises a withdrawal, an investment
  // or a deposit later on.
  const [pin, setPin] = useState("");
  const [pinFirstEntry, setPinFirstEntry] = useState<string | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinShaking, setPinShaking] = useState(false);

  const pinReady = pin.length === 4 && pinFirstEntry !== null && pin === pinFirstEntry;

  const progress = useMemo(() => ((step + 1) / STEP_META.length) * 100, [step]);

  const set = <K extends keyof OnboardingAnswers>(
    key: K,
    value: OnboardingAnswers[K],
  ) => {
    setAnswers((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  function validateStep(target: number): boolean {
    const next: Record<string, string> = {};

    for (const field of STEP_FIELDS[target] ?? []) {
      if (field === "acceptTerms") {
        if (!answers.acceptTerms) next.acceptTerms = "Please accept the terms to continue";
        continue;
      }
      if (field === "referralDetail") continue;

      if (field === "sourceOfFunds") {
        if (answers.sourceOfFunds.length === 0) {
          next.sourceOfFunds = "Select at least one source of funds";
        }
        continue;
      }

      const value = answers[field];
      if (typeof value === "string" && value.trim() === "") {
        next[field] = "This answer is required";
      }
    }

    // The employer, role and industry only appear for someone who works for
    // an organisation or runs a company, so they are only asked for there.
    if (
      target === 1 &&
      (answers.employmentStatus === "employed" ||
        answers.employmentStatus === "business_owner")
    ) {
      if (
        answers.employmentStatus === "employed" &&
        !answers.employerName.trim()
      ) {
        next.employerName = "Tell us who you work for";
      }
      if (!answers.industry.trim()) {
        next.industry = "Tell us which industry you work in";
      }
    }

    if (target === 0 && answers.dateOfBirth) {
      const birth = new Date(`${answers.dateOfBirth}T00:00:00Z`);
      const eighteen = new Date();
      eighteen.setUTCFullYear(eighteen.getUTCFullYear() - 18);
      if (Number.isNaN(birth.getTime()) || birth.getTime() > eighteen.getTime()) {
        next.dateOfBirth = "You must be at least 18 years old to open an account";
      }
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function goNext() {
    if (!validateStep(step)) return;

    // Every step stays in the document, so a single form submission carries
    // the whole questionnaire. Saving on each Continue means an interrupted
    // setup is never lost.
    const form = formRef.current;
    if (form) {
      const data = new FormData(form);
      data.set("step", String(step));
      saveProgress(data);
    }

    setStep((current) => Math.min(current + 1, STEP_META.length - 1));
  }

  function goBack() {
    setErrors({});
    setStep((current) => Math.max(current - 1, 0));
  }

  function advancePin() {
    if (pin.length !== 4) return;

    if (pinFirstEntry === null) {
      setPinFirstEntry(pin);
      setPin("");
      setPinError(null);
      return;
    }

    if (pinFirstEntry !== pin) {
      setPinError("Those PINs do not match. Enter them again.");
      setPin("");
      setPinFirstEntry(null);
      setPinShaking(true);
      window.setTimeout(() => setPinShaking(false), 500);
      return;
    }

    setPinError(null);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    if (step !== STEP_META.length - 1) {
      event.preventDefault();
      return;
    }

    if (!validateStep(STEP_META.length - 1)) {
      event.preventDefault();
      return;
    }

    // The account is not activated without a transaction PIN: it is what
    // authorises a withdrawal, an investment or a deposit later on.
    if (!pinReady) {
      event.preventDefault();
      setPinError(
        pinFirstEntry === null
          ? "Choose your 4-digit transaction PIN to finish your setup."
          : "Confirm your transaction PIN to finish your setup.",
      );
      return;
    }

    // The form action that follows is what actually activates the account.
    // The frosted curtain rises on its own while the action is running.
  }

  // The account is activated by the server action. While it runs, and for a
  // short beat afterwards, the frosted curtain holds the screen. A failure
  // drops the curtain and the reason is shown on the form instead.
  useEffect(() => {
    if (state?.success !== true) return;

    const timer = setTimeout(() => {
      router.replace("/dashboard");
      router.refresh();
    }, 4200);

    return () => clearTimeout(timer);
  }, [state, router]);

  const serverErrors =
    state?.success === false ? (state.fieldErrors ?? {}) : undefined;
  const serverError = state?.success === false ? state.error : undefined;
  const progressError =
    progressState?.success === false ? progressState.error : undefined;
  const busy = isPending || isSubmitting || isSavingProgress;
  const curtainVisible = isSubmitting || state?.success === true;
  const missing = Object.keys(errors);

  return (
    <>
      <div className="min-h-screen bg-canvas">
        {/* Masthead */}
        <header className="border-b border-line bg-surface/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
            <BrandLockup tone="dark" size={30} />
            <div className="flex items-center gap-2 text-[12px] font-medium text-muted">
              <ShieldCheck className="size-4 text-accent" aria-hidden />
              Secure account setup
            </div>
          </div>
        </header>

        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[260px_1fr] lg:py-12">
          {/* Progress rail */}
          <aside className="lg:sticky lg:top-8 lg:self-start">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-muted uppercase">
              Account setup
            </p>
            <h1 className="mt-2 font-display text-[26px] leading-tight font-medium text-body">
              Welcome{firstName ? `, ${firstName}` : ""}.
            </h1>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              Six short steps. It takes about three minutes and keeps your
              account compliant from day one.
            </p>

            <ol className="mt-6 flex gap-2 lg:mt-8 lg:flex-col lg:gap-0">
              {STEP_META.map((meta, index) => {
                const done = index < step;
                const active = index === step;
                return (
                  <li key={meta.key} className="flex flex-1 items-center gap-3">
                    <span
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-full border text-[11.5px] font-semibold transition-colors",
                        done && "border-accent bg-accent text-white",
                        active && "border-gold bg-gold text-ink",
                        !done && !active && "border-line bg-surface text-muted",
                      )}
                    >
                      {done ? <Check className="size-3.5" strokeWidth={3} aria-hidden /> : index + 1}
                    </span>
                    <span
                      className={cn(
                        "hidden text-[12.5px] font-medium lg:block",
                        active ? "text-body" : done ? "text-muted" : "text-muted/70",
                      )}
                    >
                      {meta.title}
                    </span>
                  </li>
                );
              })}
            </ol>

            <div className="mt-6 hidden lg:block">
              <div className="h-[3px] w-full overflow-hidden rounded-full bg-line">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-gold-soft to-gold transition-[width] duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-2 text-[11.5px] text-muted">
                Step {step + 1} of {STEP_META.length}
              </p>
            </div>
          </aside>

          {/* Card */}
          <div className="min-w-0">
            <div className="rounded-panel border border-line bg-surface shadow-panel">
              <div className="border-b border-line px-5 py-5 sm:px-7 sm:py-6">
                <p className="text-[11px] font-semibold tracking-[0.16em] text-gold uppercase">
                  {STEP_META[step].eyebrow}
                </p>
                <h2 className="mt-1.5 text-[21px] font-semibold tracking-tight text-body sm:text-[23px]">
                  {STEP_META[step].title}
                </h2>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
                  {STEP_META[step].description}
                </p>
              </div>

              <form
                ref={formRef}
                action={formAction}
                onSubmit={handleSubmit}
                noValidate
              >
                <div className="px-5 py-6 sm:px-7">
                  {serverError ? (
                    <p className="mb-5 rounded-xl border border-danger/25 bg-rose-50 px-3.5 py-2.5 text-[13px] font-medium text-danger">
                      {serverError}
                    </p>
                  ) : null}

                  {missing.length > 0 ? (
                    <div
                      role="alert"
                      className="mb-5 rounded-xl border border-danger/25 bg-rose-50 px-3.5 py-3"
                    >
                      <p className="text-[13px] font-semibold text-danger">
                        Please complete{" "}
                        {missing.length === 1 ? "this answer" : "these answers"} to
                        continue.
                      </p>
                      <ul className="mt-1.5 list-inside list-disc text-[12.5px] text-danger/90">
                        {missing.map((key) => (
                          <li key={key}>{ERROR_LABELS[key] ?? key}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {/* Step 1 — about you */}
                  <section hidden={step !== 0} className="space-y-5">
                    <Field
                      label="Mobile number"
                      required
                      htmlFor="phone"
                      error={errors.phone ?? serverErrors?.phone?.[0]}
                      hint="We use this for account security alerts only."
                    >
                      <Input
                        id="phone"
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        placeholder="+234 801 234 5678"
                        value={answers.phone}
                        onChange={(event) => set("phone", event.target.value)}
                      />
                    </Field>

                    <Field
                      label="Date of birth"
                      required
                      htmlFor="dateOfBirth"
                      error={errors.dateOfBirth ?? serverErrors?.dateOfBirth?.[0]}
                    >
                      <Input
                        id="dateOfBirth"
                        name="dateOfBirth"
                        type="date"
                        autoComplete="bday"
                        value={answers.dateOfBirth}
                        onChange={(event) => set("dateOfBirth", event.target.value)}
                      />
                    </Field>

                    <Field
                      label="Country of residence"
                      required
                      htmlFor="country"
                      error={errors.country ?? serverErrors?.country?.[0]}
                    >
                      <Select
                        id="country"
                        name="country"
                        placeholder="Select your country"
                        value={answers.country}
                        onChange={(event) => set("country", event.target.value)}
                        options={COUNTRIES.map((option) => ({
                          value: option.value,
                          label: option.label,
                        }))}
                      />
                    </Field>
                  </section>

                  {/* Step 2 — employment */}
                  <section hidden={step !== 1} className="space-y-5">
                    <Field
                      label="Current employment status"
                      required
                      error={errors.employmentStatus ?? serverErrors?.employmentStatus?.[0]}
                    >
                      <ChoiceGroup
                        name="employmentStatus"
                        options={EMPLOYMENT_STATUS}
                        value={answers.employmentStatus}
                        onChange={(value) => set("employmentStatus", value)}
                      />
                    </Field>

                    {answers.employmentStatus === "employed" ||
                    answers.employmentStatus === "business_owner" ? (
                      <div className="space-y-5 rounded-xl border border-line bg-surface-2 p-4">
                        <Field
                          label={
                            answers.employmentStatus === "employed"
                              ? "Employer"
                              : "Business name"
                          }
                          required={answers.employmentStatus === "employed"}
                          htmlFor="employerName"
                          error={errors.employerName ?? serverErrors?.employerName?.[0]}
                        >
                          <Input
                            id="employerName"
                            name="employerName"
                            value={answers.employerName}
                            onChange={(event) =>
                              set("employerName", event.target.value)
                            }
                            placeholder={
                              answers.employmentStatus === "employed"
                                ? "Where do you work?"
                                : "What is your business called?"
                            }
                          />
                        </Field>

                        <Field
                          label="Your role"
                          htmlFor="occupation"
                          error={errors.occupation ?? serverErrors?.occupation?.[0]}
                        >
                          <Input
                            id="occupation"
                            name="occupation"
                            value={answers.occupation}
                            onChange={(event) =>
                              set("occupation", event.target.value)
                            }
                            placeholder="e.g. Financial analyst"
                          />
                        </Field>

                        <Field
                          label="Industry"
                          required
                          htmlFor="industry"
                          error={errors.industry ?? serverErrors?.industry?.[0]}
                        >
                          <Select
                            id="industry"
                            name="industry"
                            placeholder="Select an industry"
                            value={answers.industry}
                            onChange={(event) => set("industry", event.target.value)}
                            options={INDUSTRIES.map((option) => ({
                              value: option.value,
                              label: option.label,
                            }))}
                          />
                        </Field>
                      </div>
                    ) : null}
                  </section>

                  {/* Step 3 — financial profile */}
                  <section hidden={step !== 2} className="space-y-5">
                    <Field
                      label="Annual income (all sources)"
                      required
                      error={errors.annualIncomeBand ?? serverErrors?.annualIncomeBand?.[0]}
                    >
                      <Select
                        id="annualIncomeBand"
                        name="annualIncomeBand"
                        placeholder="Select a range"
                        value={answers.annualIncomeBand}
                        onChange={(event) =>
                          set("annualIncomeBand", event.target.value)
                        }
                        options={ANNUAL_INCOME_BANDS.map((option) => ({
                          value: option.value,
                          label: option.label,
                        }))}
                      />
                    </Field>

                    <Field
                      label="Total net worth"
                      required
                      error={errors.netWorthBand ?? serverErrors?.netWorthBand?.[0]}
                    >
                      <Select
                        id="netWorthBand"
                        name="netWorthBand"
                        placeholder="Select a range"
                        value={answers.netWorthBand}
                        onChange={(event) => set("netWorthBand", event.target.value)}
                        options={NET_WORTH_BANDS.map((option) => ({
                          value: option.value,
                          label: option.label,
                        }))}
                      />
                    </Field>

                    <Field
                      label="Liquid net worth"
                      required
                      hint="Assets you could convert to cash quickly, excluding your home."
                      error={
                        errors.liquidNetWorthBand ?? serverErrors?.liquidNetWorthBand?.[0]
                      }
                    >
                      <Select
                        id="liquidNetWorthBand"
                        name="liquidNetWorthBand"
                        placeholder="Select a range"
                        value={answers.liquidNetWorthBand}
                        onChange={(event) =>
                          set("liquidNetWorthBand", event.target.value)
                        }
                        options={LIQUID_NET_WORTH_BANDS.map((option) => ({
                          value: option.value,
                          label: option.label,
                        }))}
                      />
                    </Field>

                    <Field
                      label="Source of funds"
                      required
                      error={errors.sourceOfFunds ?? serverErrors?.sourceOfFunds?.[0]}
                    >
                      <div className="grid gap-2 sm:grid-cols-2">
                        {SOURCE_OF_FUNDS.map((option) => {
                          const checked = answers.sourceOfFunds.includes(option.value);
                          return (
                            <label
                              key={option.value}
                              className={cn(
                                "flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-[13px] transition-colors",
                                checked
                                  ? "border-gold bg-gold-soft/25"
                                  : "border-line bg-surface hover:bg-surface-2",
                              )}
                            >
                              <input
                                type="checkbox"
                                name="sourceOfFunds"
                                value={option.value}
                                checked={checked}
                                onChange={(event) =>
                                  set(
                                    "sourceOfFunds",
                                    event.target.checked
                                      ? [...answers.sourceOfFunds, option.value]
                                      : answers.sourceOfFunds.filter(
                                          (value) => value !== option.value,
                                        ),
                                  )
                                }
                                className="size-4 rounded border-line accent-[color-mix(in_srgb,var(--vc-gold)_70%,black)]"
                              />
                              <span className="text-body">{option.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </Field>
                  </section>

                  {/* Step 4 — investment profile */}
                  <section hidden={step !== 3} className="space-y-5">
                    <Field
                      label="Primary investment objective"
                      required
                      error={
                        errors.investmentObjective ?? serverErrors?.investmentObjective?.[0]
                      }
                    >
                      <ChoiceGroup
                        name="investmentObjective"
                        options={INVESTMENT_OBJECTIVES}
                        value={answers.investmentObjective}
                        onChange={(value) => set("investmentObjective", value)}
                      />
                    </Field>

                    <Field
                      label="Risk tolerance"
                      required
                      error={errors.riskTolerance ?? serverErrors?.riskTolerance?.[0]}
                    >
                      <ChoiceGroup
                        name="riskTolerance"
                        options={RISK_TOLERANCE}
                        value={answers.riskTolerance}
                        onChange={(value) => set("riskTolerance", value)}
                      />
                    </Field>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field
                        label="Time horizon"
                        required
                        error={
                          errors.investmentHorizon ?? serverErrors?.investmentHorizon?.[0]
                        }
                      >
                        <Select
                          id="investmentHorizon"
                          name="investmentHorizon"
                          placeholder="Select a horizon"
                          value={answers.investmentHorizon}
                          onChange={(event) =>
                            set("investmentHorizon", event.target.value)
                          }
                          options={INVESTMENT_HORIZON.map((option) => ({
                            value: option.value,
                            label: option.label,
                          }))}
                        />
                      </Field>

                      <Field
                        label="Investing experience"
                        required
                        error={
                          errors.investingExperience ?? serverErrors?.investingExperience?.[0]
                        }
                      >
                        <Select
                          id="investingExperience"
                          name="investingExperience"
                          placeholder="Select a level"
                          value={answers.investingExperience}
                          onChange={(event) =>
                            set("investingExperience", event.target.value)
                          }
                          options={INVESTING_EXPERIENCE.map((option) => ({
                            value: option.value,
                            label: option.label,
                          }))}
                        />
                      </Field>
                    </div>

                    <Field
                      label="How much do you plan to invest in the next 6 months?"
                      required
                      error={
                        errors.intendedInvestmentBand ??
                        serverErrors?.intendedInvestmentBand?.[0]
                      }
                    >
                      <ChoiceGroup
                        name="intendedInvestmentBand"
                        options={INTENDED_INVESTMENT_BANDS}
                        value={answers.intendedInvestmentBand}
                        onChange={(value) => set("intendedInvestmentBand", value)}
                      />
                    </Field>
                  </section>

                  {/* Step 5 — referral */}
                  <section hidden={step !== 4} className="space-y-5">
                    <Field
                      label="How did you hear about us?"
                      required
                      error={errors.referralSource ?? serverErrors?.referralSource?.[0]}
                    >
                      <ChoiceGroup
                        name="referralSource"
                        options={REFERRAL_SOURCES}
                        value={answers.referralSource}
                        onChange={(value) => set("referralSource", value)}
                      />
                    </Field>

                    <Field
                      label="Anything else you would like us to know?"
                      htmlFor="referralDetail"
                      hint="Optional — a partner name, or what brought you to us."
                      error={errors.referralDetail ?? serverErrors?.referralDetail?.[0]}
                    >
                      <Input
                        id="referralDetail"
                        name="referralDetail"
                        value={answers.referralDetail}
                        onChange={(event) => set("referralDetail", event.target.value)}
                        placeholder="e.g. Referred by the Okonkwo family"
                      />
                    </Field>
                  </section>

                  {/* Step 6 — review */}
                  <section hidden={step !== 5} className="space-y-5">
                    <div className="rounded-xl border border-line bg-surface-2">
                      {[
                        {
                          label: "Personal",
                          value: [
                            answers.phone,
                            answers.dateOfBirth,
                            answers.country,
                          ]
                            .filter(Boolean)
                            .join(" · "),
                        },
                        {
                          label: "Employment",
                          value: [
                            labelFor(EMPLOYMENT_STATUS, answers.employmentStatus),
                            answers.employerName,
                            answers.occupation,
                          ]
                            .filter(Boolean)
                            .join(" · "),
                        },
                        {
                          label: "Financial profile",
                          value: [
                            labelFor(ANNUAL_INCOME_BANDS, answers.annualIncomeBand),
                            labelFor(NET_WORTH_BANDS, answers.netWorthBand),
                          ]
                            .filter(Boolean)
                            .join(" · "),
                        },
                        {
                          label: "Investment profile",
                          value: [
                            labelFor(INVESTMENT_OBJECTIVES, answers.investmentObjective),
                            labelFor(RISK_TOLERANCE, answers.riskTolerance),
                            labelFor(
                              INTENDED_INVESTMENT_BANDS,
                              answers.intendedInvestmentBand,
                            ),
                          ]
                            .filter(Boolean)
                            .join(" · "),
                        },
                        {
                          label: "Source of funds",
                          value: answers.sourceOfFunds
                            .map((value) => labelFor(SOURCE_OF_FUNDS, value))
                            .join(", "),
                        },
                        {
                          label: "Found us via",
                          value: [
                            labelFor(REFERRAL_SOURCES, answers.referralSource),
                            answers.referralDetail,
                          ]
                            .filter(Boolean)
                            .join(" · "),
                        },
                      ].map((row) => (
                        <div
                          key={row.label}
                          className="flex flex-col gap-1 border-b border-line px-4 py-3 last:border-b-0 sm:flex-row sm:items-baseline sm:gap-4"
                        >
                          <span className="w-40 shrink-0 text-[11px] font-semibold tracking-[0.12em] text-muted uppercase">
                            {row.label}
                          </span>
                          <span className="text-[13.5px] text-body">
                            {row.value || "—"}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-xl border border-line bg-surface p-4">
                      <Checkbox
                        name="acceptTerms"
                        checked={answers.acceptTerms}
                        onChange={(event) => set("acceptTerms", event.target.checked)}
                        label="I accept the terms of service and privacy policy"
                        description={
                          <>
                            You can read the{" "}
                            <Link
                              href="/terms-and-conditions"
                              target="_blank"
                              className="font-medium text-brand hover:underline"
                            >
                              terms
                            </Link>{" "}
                            and the{" "}
                            <Link
                              href="/privacy-policy"
                              target="_blank"
                              className="font-medium text-brand hover:underline"
                            >
                              privacy policy
                            </Link>
                            .
                          </>
                        }
                      />
                      {errors.acceptTerms ?? serverErrors?.acceptTerms?.[0] ? (
                        <p className="mt-1.5 text-[12.5px] font-medium text-danger">
                          {errors.acceptTerms ?? serverErrors?.acceptTerms?.[0]}
                        </p>
                      ) : null}
                    </div>

                    <div className="rounded-xl border border-line bg-surface p-4">
                      <Checkbox
                        name="marketingOptIn"
                        checked={answers.marketingOptIn}
                        onChange={(event) =>
                          set("marketingOptIn", event.target.checked)
                        }
                        label="Send me occasional investment insights"
                        description="Market commentary and product updates. You can turn this off at any time."
                      />
                    </div>

                    {/* The transaction PIN — the last step of the setup */}
                    <div className="rounded-xl border border-line bg-surface p-4">
                      <input type="hidden" name="pin" value={pinReady ? pin : ""} />
                      <input
                        type="hidden"
                        name="confirmPin"
                        value={pinReady ? pin : ""}
                      />

                      <div className="flex items-start gap-2.5">
                        <ShieldCheck className="mt-0.5 size-4.5 shrink-0 text-accent" aria-hidden />
                        <div>
                          <p className="text-[14px] font-semibold text-body">
                            Your transaction PIN
                          </p>
                          <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                            {pinFirstEntry === null
                              ? "Choose four digits. You will enter them to authorise a withdrawal, an investment or a deposit — we never show it again."
                              : "Enter the same four digits once more to confirm."}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4">
                        <PinKeypad
                          value={pin}
                          onChange={(next) => {
                            setPin(next);
                            setPinError(null);
                          }}
                          disabled={busy}
                          shaking={pinShaking}
                        />
                      </div>

                      {pinError ? (
                        <p
                          role="alert"
                          className="mt-3 text-[12.5px] font-medium text-danger"
                        >
                          {pinError}
                        </p>
                      ) : null}

                      {pinReady ? (
                        <p className="mt-3 flex items-center gap-2 text-[12.5px] font-medium text-accent-strong">
                          <CheckCircle2 className="size-4" aria-hidden />
                          Your transaction PIN is set.
                        </p>
                      ) : (
                        <button
                          type="button"
                          onClick={advancePin}
                          disabled={pin.length !== 4 || busy}
                          className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 px-5 text-[13.5px] font-semibold text-body transition-colors hover:border-brand/40 disabled:opacity-50"
                        >
                          {pinFirstEntry === null ? "Continue" : "Confirm my PIN"}
                        </button>
                      )}
                    </div>

                    <p className="flex items-start gap-2.5 rounded-xl bg-surface-2 px-3.5 py-3 text-[12.5px] leading-relaxed text-muted">
                      <Sparkles className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
                      Your account is activated as soon as this form is submitted. A
                      member of our verification team reviews new accounts, and you
                      can fund your balance while that happens.
                    </p>
                  </section>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between gap-3 border-t border-line bg-surface-2/60 px-5 py-4 sm:px-7">
                  <button
                    type="button"
                    onClick={goBack}
                    disabled={step === 0 || busy}
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-[13.5px] font-medium text-body transition-colors hover:bg-surface-3 disabled:opacity-40"
                  >
                    <ArrowLeft className="size-4" aria-hidden />
                    Back
                  </button>

                  {step < STEP_META.length - 1 ? (
                    <button
                      type="button"
                      onClick={goNext}
                      className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-[13.5px] font-semibold text-ink transition-opacity hover:opacity-90"
                    >
                      Continue
                      <ArrowRight className="size-4" aria-hidden />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex h-11 items-center gap-2 rounded-xl bg-gold px-5 text-[13.5px] font-semibold text-ink transition-opacity hover:opacity-90 disabled:opacity-60"
                    >
                      <CheckCircle2 className="size-4" aria-hidden />
                      Complete my setup
                    </button>
                  )}
                </div>
              </form>
            </div>

            <p className="mt-4 text-center text-[12px] text-muted">
              {progressError ? (
                <span className="font-medium text-danger">
                  We could not save your progress just now — you can still finish
                  your setup.
                </span>
              ) : (
                "Your progress is saved automatically."
              )}{" "}
              Need help?{" "}
              <Link href="/dashboard/support" className="font-medium text-brand hover:underline">
                Contact support
              </Link>
            </p>
          </div>
        </div>
      </div>

      {curtainVisible ? (
        <BrandLoader
          title="Completing your account setup"
          message="We are activating your profile, applying your suitability profile and preparing your first statement."
          steps={[
            "Activating your profile…",
            "Applying your investment mandate…",
            "Preparing your account statement…",
            "Almost there…",
          ]}
        />
      ) : null}
    </>
  );
}
