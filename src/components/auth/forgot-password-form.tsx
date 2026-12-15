"use client";

import Link from "next/link";
import { useActionState } from "react";
import { forgotPasswordAction } from "@/app/actions/auth";
import {
  ActionFeedback,
  FieldErrorText,
  SubmitButton,
} from "@/components/auth/form-parts";
import { Field, Input } from "@/components/ui/input";

export function ForgotPasswordForm() {
  const [state, formAction] = useActionState(forgotPasswordAction, null);

  return (
    <div>
      <div className="mb-7">
        <h1 className="text-[26px] font-semibold tracking-tight text-body">
          Reset your password
        </h1>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
          Enter the email address on your account and we&apos;ll send you a link
          to choose a new password.
        </p>
      </div>

      <ActionFeedback state={state} />

      <form action={formAction} noValidate className="space-y-4">
        <Field label="Email address" required htmlFor="email">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
          />
          <FieldErrorText
            errors={state?.success === false ? state.fieldErrors : undefined}
            name="email"
          />
        </Field>

        <SubmitButton pendingLabel="Sending the link…">Send reset link</SubmitButton>
      </form>

      <p className="mt-6 text-center text-[13px] text-muted">
        <Link href="/login" className="font-medium text-brand hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
