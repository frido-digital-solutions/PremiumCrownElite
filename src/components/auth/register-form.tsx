"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  MailCheck,
} from "lucide-react";
import { registerAction } from "@/app/actions/auth";
import {
  ActionFeedback,
  FieldErrorText,
  SubmitButton,
} from "@/components/auth/form-parts";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox, Field, Input, Select } from "@/components/ui/input";
import { COUNTRIES } from "@/lib/constants";
import type { VerifiedInvitation } from "@/lib/referral";

export function RegisterForm({
  invitation,
  onChangeInvitation,
}: {
  invitation: VerifiedInvitation;
  onChangeInvitation?: () => void;
}) {
  const [state, formAction] = useActionState(registerAction, null);
  const errors = state?.success === false ? state.fieldErrors : undefined;
  const [accepted, setAccepted] = useState(false);

  // After a successful registration the customer gets a clear confirmation
  // screen instead of an emptied form.
  if (state?.success) {
    return (
      <div className="animate-fade-up">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-soft text-brand-strong">
          <CheckCircle2 className="size-7" aria-hidden />
        </span>
        <p className="mt-5 inline-flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-gold-deep">
          <span className="size-1.5 rotate-45 bg-gold" aria-hidden />
          Account created
        </p>
        <h1 className="mt-3 text-[28px] font-semibold leading-tight tracking-tight text-body">
          Your account has been created
        </h1>
        <p className="mt-2.5 text-[13.5px] leading-relaxed text-muted">
          {state.message}
        </p>

        <Card className="mt-6 border-emerald-200 bg-emerald-50/60">
          <CardContent className="space-y-3">
            {state.data?.emailSent ? (
              <p className="flex items-start gap-2.5 text-[13px] leading-relaxed text-emerald-900">
                <MailCheck
                  className="mt-0.5 size-4 shrink-0 text-accent-strong"
                  aria-hidden
                />
                <span>
                  A confirmation email has been sent to{" "}
                  <strong className="font-semibold">{invitation.email}</strong>.
                  It includes your account details for your records.
                </span>
              </p>
            ) : null}
            <ul className="space-y-1.5 pl-1 text-[12.5px] leading-relaxed text-emerald-900/80">
              <li>Sign in with your email address and the password you chose.</li>
              <li>
                Complete the short account setup questionnaire to finish your
                profile.
              </li>
            </ul>
          </CardContent>
        </Card>

        <div className="mt-7 space-y-2.5">
          <Link
            href="/login"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-ink text-sm font-medium text-white transition-colors hover:bg-[#16233a]"
          >
            Sign in and continue setup
            <ArrowRight className="size-4" aria-hidden />
          </Link>
          <Link
            href="/"
            className="flex h-10 w-full items-center justify-center text-[13px] font-medium text-muted transition-colors hover:text-body"
          >
            Back to the homepage
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-accent-strong ring-1 ring-inset ring-emerald-200">
          <CheckCircle2 className="size-3.5" aria-hidden />
          Invitation verified
        </span>
        <h1 className="mt-3 text-[28px] font-semibold leading-tight tracking-tight text-body">
          Complete your registration
        </h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
          Your invitation is confirmed. Check your details and choose a
          password. Your referral code and account ID stay locked to you.
        </p>
      </div>

      {/* Verified invitation card */}
      <div className="mb-5 rounded-card border border-line bg-surface-2 p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-ink text-gold-soft">
              <KeyRound className="size-4" aria-hidden />
            </span>
            <span className="text-[12.5px] font-semibold text-body">
              Private invitation
            </span>
          </span>
          <Badge tone="positive" dot>
            Verified
          </Badge>
        </div>

        <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="rounded-lg border border-line bg-surface px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">
              Referral code
              <Lock className="size-3" aria-hidden />
            </p>
            <p className="mt-1 break-all font-mono text-[12.5px] font-semibold tracking-[0.05em] text-body">
              {invitation.code}
            </p>
          </div>
          <div className="rounded-lg border border-line bg-surface px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">
              Account ID
              <Lock className="size-3" aria-hidden />
            </p>
            <p className="mt-1 break-all font-mono text-[12.5px] font-semibold tracking-[0.05em] text-body">
              {invitation.accountId}
            </p>
          </div>
        </div>

        {onChangeInvitation ? (
          <button
            type="button"
            onClick={onChangeInvitation}
            className="mt-3 text-[12px] font-medium text-muted underline-offset-2 transition-colors hover:text-body hover:underline"
          >
            Use a different invitation
          </button>
        ) : null}
      </div>

      <ActionFeedback state={state} />

      <form action={formAction} noValidate className="space-y-4">
        <input type="hidden" name="referralCode" value={invitation.code} />
        <input type="hidden" name="accountId" value={invitation.accountId} />

        <div className="grid grid-cols-2 gap-3">
          <Field label="First name" required htmlFor="firstName">
            <Input
              id="firstName"
              name="firstName"
              autoComplete="given-name"
              defaultValue={invitation.firstName}
              placeholder="First name"
              invalid={Boolean(errors?.firstName?.[0])}
              required
            />
            <FieldErrorText errors={errors} name="firstName" />
          </Field>

          <Field label="Last name" required htmlFor="lastName">
            <Input
              id="lastName"
              name="lastName"
              autoComplete="family-name"
              defaultValue={invitation.lastName}
              placeholder="Last name"
              invalid={Boolean(errors?.lastName?.[0])}
              required
            />
            <FieldErrorText errors={errors} name="lastName" />
          </Field>
        </div>

        <Field
          label={
            <span className="inline-flex items-center gap-2">
              Email address
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-3 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-muted">
                <Lock className="size-3" aria-hidden />
                Locked
              </span>
            </span>
          }
          required
          htmlFor="email"
          hint="Your email address is tied to your invitation and cannot be changed."
        >
          <Input
            id="email"
            name="email"
            type="email"
            value={invitation.email}
            readOnly
            aria-readonly="true"
            autoComplete="email"
            className="cursor-not-allowed border-line bg-surface-2 pr-10 text-muted focus:border-line focus:ring-0"
            trailing={<Lock className="size-4" aria-hidden />}
            invalid={Boolean(errors?.email?.[0])}
          />
          <FieldErrorText errors={errors} name="email" />
        </Field>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Phone number" required htmlFor="phone">
            <Input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="+1 555 000 0000"
              invalid={Boolean(errors?.phone?.[0])}
              required
            />
            <FieldErrorText errors={errors} name="phone" />
          </Field>

          <Field label="Country" required htmlFor="country">
            <Select
              id="country"
              name="country"
              placeholder="Select country"
              invalid={Boolean(errors?.country?.[0])}
              required
              options={COUNTRIES.map((country) => ({ value: country, label: country }))}
            />
            <FieldErrorText errors={errors} name="country" />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Password" required htmlFor="password">
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              invalid={Boolean(errors?.password?.[0])}
              required
            />
            <FieldErrorText errors={errors} name="password" />
          </Field>

          <Field label="Confirm password" required htmlFor="confirmPassword">
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              invalid={Boolean(errors?.confirmPassword?.[0])}
              required
            />
            <FieldErrorText errors={errors} name="confirmPassword" />
          </Field>
        </div>

        <div
          className={
            accepted
              ? "rounded-card border border-line bg-surface-2 p-3.5"
              : "rounded-card border border-danger/40 bg-rose-50 p-3.5"
          }
        >
          <Checkbox
            name="acceptTerms"
            checked={accepted}
            onChange={(event) => setAccepted(event.target.checked)}
            label={
              <>
                I agree to the{" "}
                <Link
                  href="/terms-and-conditions"
                  className="font-medium text-brand hover:underline"
                >
                  Terms and Conditions
                </Link>
              </>
            }
          />
          {!accepted ? (
            <p className="mt-1 pl-[30px] text-[12.5px] font-medium text-danger">
              Please accept the Terms and Conditions to continue.
            </p>
          ) : null}
          <FieldErrorText errors={errors} name="acceptTerms" />
        </div>

        <SubmitButton
          pendingLabel="Creating your account…"
          disabled={!accepted}
        >
          Complete registration
        </SubmitButton>
      </form>

      <p className="mt-6 text-center text-[13px] text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-brand hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
