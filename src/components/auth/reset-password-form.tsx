"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { resetPasswordAction } from "@/app/actions/auth";
import {
  ActionFeedback,
  FieldErrorText,
  SubmitButton,
} from "@/components/auth/form-parts";
import { Checkbox, Field, Input } from "@/components/ui/input";

const REDIRECT_SECONDS = 4;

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

  if (state?.success) {
    return <PasswordResetSuccess />;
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

/**
 * The screen shown once the password has actually been changed.
 *
 * It says plainly what happened and sends the customer to the sign-in page
 * on its own, so nobody is left wondering whether the reset worked.
 */
function PasswordResetSuccess() {
  const router = useRouter();
  const [seconds, setSeconds] = useState(REDIRECT_SECONDS);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSeconds((current) => Math.max(0, current - 1));
    }, 1000);

    const redirect = window.setTimeout(() => {
      router.replace("/login?reset=success");
    }, REDIRECT_SECONDS * 1000);

    return () => {
      window.clearInterval(timer);
      window.clearTimeout(redirect);
    };
  }, [router]);

  return (
    <div className="text-center">
      <div className="mx-auto flex size-14 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-accent-strong">
        <CheckCircle2 className="size-7" aria-hidden />
      </div>

      <h1 className="mt-6 text-[26px] font-semibold tracking-tight text-body">
        Your password has been updated
      </h1>
      <p className="mx-auto mt-2 max-w-sm text-[13.5px] leading-relaxed text-muted">
        You can now sign in with your new password. For your security you were
        signed out on every other device.
      </p>

      <p
        role="status"
        aria-live="polite"
        className="mt-6 text-[13px] font-medium text-muted"
      >
        Redirecting you to the sign-in page
        {seconds > 0 ? ` in ${seconds} second${seconds === 1 ? "" : "s"}…` : "…"}
      </p>

      <div className="mt-5 h-[3px] w-full overflow-hidden rounded-full bg-surface-2">
        <div
          className="h-full rounded-full bg-brand transition-[width] duration-1000 ease-linear"
          style={{
            width: `${((REDIRECT_SECONDS - seconds) / REDIRECT_SECONDS) * 100}%`,
          }}
        />
      </div>

      <button
        type="button"
        onClick={() => router.replace("/login?reset=success")}
        className="mt-7 inline-flex h-11 w-full items-center justify-center rounded-xl bg-brand text-[14px] font-semibold text-ink transition-opacity hover:opacity-90"
      >
        Go to sign in
      </button>

      <p className="mt-5 text-[12.5px] text-muted">
        Trouble signing in?{" "}
        <Link
          href="/forgot-password"
          className="font-medium text-brand hover:underline"
        >
          Request another reset link
        </Link>
      </p>
    </div>
  );
}
