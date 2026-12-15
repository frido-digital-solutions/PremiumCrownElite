"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ShieldAlert } from "lucide-react";
import { resetPasswordAction } from "@/app/actions/auth";
import {
  ActionFeedback,
  FieldErrorText,
  SubmitButton,
} from "@/components/auth/form-parts";
import { Checkbox, Field, Input } from "@/components/ui/input";

export function ResetPasswordForm({ tokenHash }: { tokenHash?: string }) {
  const [state, formAction] = useActionState(resetPasswordAction, null);
  const errors = state?.success === false ? state.fieldErrors : undefined;

  if (!tokenHash) {
    return (
      <div>
        <div className="mb-6 flex size-11 items-center justify-center rounded-xl bg-rose-50 text-danger">
          <ShieldAlert className="size-5" aria-hidden />
        </div>
        <h1 className="text-[26px] font-semibold tracking-tight text-body">
          This reset link is not valid
        </h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
          The link is missing its security token. Reset links are single use and
          expire after a short period — please request a fresh one.
        </p>
        <Link
          href="/forgot-password"
          className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-xl bg-brand text-[14px] font-semibold text-ink transition-opacity hover:opacity-90"
        >
          Request a new reset link
        </Link>
        <p className="mt-6 text-center text-[13px] text-muted">
          <Link href="/login" className="font-medium text-brand hover:underline">
            Back to sign in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-7">
        <h1 className="text-[26px] font-semibold tracking-tight text-body">
          Choose a new password
        </h1>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
          Use at least 8 characters with an uppercase letter, a lowercase letter
          and a number.
        </p>
      </div>

      <ActionFeedback state={state} />

      <form action={formAction} noValidate className="space-y-4">
        <input type="hidden" name="token_hash" value={tokenHash} />

        <Field label="New password" required htmlFor="password">
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
          />
          <FieldErrorText errors={errors} name="password" />
        </Field>

        <Field label="Confirm new password" required htmlFor="confirmPassword">
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
          />
          <FieldErrorText errors={errors} name="confirmPassword" />
        </Field>

        <div className="rounded-xl border border-line bg-surface-2 p-3.5">
          <Checkbox
            name="confirmChange"
            label="I confirm this password change"
            description="You will be signed out on other devices and will need the new password everywhere you sign in."
            required
          />
          <FieldErrorText errors={errors} name="confirmChange" />
        </div>

        <SubmitButton pendingLabel="Updating your password…">
          Confirm password change
        </SubmitButton>
      </form>

      <p className="mt-6 text-center text-[13px] text-muted">
        <Link href="/login" className="font-medium text-brand hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
