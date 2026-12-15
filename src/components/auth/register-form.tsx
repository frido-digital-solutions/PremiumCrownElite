"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerAction } from "@/app/actions/auth";
import {
  ActionFeedback,
  FieldErrorText,
  SubmitButton,
} from "@/components/auth/form-parts";
import { Checkbox, Field, Input, Select } from "@/components/ui/input";
import { COUNTRIES } from "@/lib/constants";

export function RegisterForm() {
  const [state, formAction] = useActionState(registerAction, null);
  const errors = state?.success === false ? state.fieldErrors : undefined;

  return (
    <div>
      <div className="mb-7">
        <h1 className="text-[26px] font-semibold tracking-tight text-body">
          Create your account
        </h1>
        <p className="mt-1.5 text-[13.5px] text-muted">
          One account for investments, deposits, exchanges and withdrawals.
        </p>
      </div>

      <ActionFeedback state={state} />

      <form action={formAction} noValidate className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="First name" required htmlFor="firstName">
            <Input id="firstName" name="firstName" autoComplete="given-name" required />
            <FieldErrorText errors={errors} name="firstName" />
          </Field>

          <Field label="Last name" required htmlFor="lastName">
            <Input id="lastName" name="lastName" autoComplete="family-name" required />
            <FieldErrorText errors={errors} name="lastName" />
          </Field>
        </div>

        <Field label="Email address" required htmlFor="email">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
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
              required
            />
            <FieldErrorText errors={errors} name="phone" />
          </Field>

          <Field label="Country" required htmlFor="country">
            <Select
              id="country"
              name="country"
              placeholder="Select country"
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
              required
            />
            <FieldErrorText errors={errors} name="confirmPassword" />
          </Field>
        </div>

        <div className="rounded-card border border-line bg-surface-2 p-3.5">
          <Checkbox
            name="acceptTerms"
            required
            label={
              <>
                I agree to the{" "}
                <Link href="/terms-and-conditions" className="font-medium text-brand hover:underline">
                  Terms and Conditions
                </Link>{" "}
                and{" "}
                <Link href="/risk-disclosure" className="font-medium text-brand hover:underline">
                  Risk Disclosure
                </Link>
              </>
            }
          />
          <FieldErrorText errors={errors} name="acceptTerms" />
        </div>

        <SubmitButton pendingLabel="Creating your account…">
          Create account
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
