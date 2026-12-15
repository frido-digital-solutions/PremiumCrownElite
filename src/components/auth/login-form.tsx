"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { loginAction, resendVerificationAction } from "@/app/actions/auth";
import { ActionFeedback, FieldErrorText, SubmitButton } from "@/components/auth/form-parts";
import { Field, Input } from "@/components/ui/input";

export function LoginForm() {
  const [state, formAction] = useActionState(loginAction, null);

  return (
    <div>
      <div className="mb-7">
        <h1 className="text-[26px] font-semibold tracking-tight text-body">
          Welcome back
        </h1>
        <p className="mt-1.5 text-[13.5px] text-muted">
          Sign in to manage your balances, investments and requests.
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
          <FieldErrorText errors={state?.success === false ? state.fieldErrors : undefined} name="email" />
        </Field>

        <Field label="Password" required htmlFor="password">
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            required
          />
          <FieldErrorText errors={state?.success === false ? state.fieldErrors : undefined} name="password" />
        </Field>

        <div className="flex items-center justify-between pt-0.5">
          <Link
            href="/forgot-password"
            className="text-[13px] font-medium text-brand hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <SubmitButton pendingLabel="Signing in…">Sign in</SubmitButton>
      </form>

      <p className="mt-6 text-center text-[13px] text-muted">
        Don&apos;t have an account?{" "}
        <Link
          href="/register"
          className="font-medium text-brand hover:underline"
        >
          Create one
        </Link>
      </p>

      <div className="mt-8 border-t border-line pt-6">
        <ResendVerification />
      </div>
    </div>
  );
}

function ResendVerification() {
  const [state, formAction] = useActionState(resendVerificationAction, null);
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="text-[12.5px] font-medium text-muted transition-colors hover:text-body"
      >
        Didn&apos;t receive your verification email?
      </button>

      {open ? (
        <form action={formAction} className="mt-3 space-y-3" noValidate>
          {state ? (
            <p
              role="status"
              className={
                state.success
                  ? "text-[12.5px] font-medium text-accent-strong"
                  : "text-[12.5px] font-medium text-danger"
              }
            >
              {state.success ? state.message : state.error}
            </p>
          ) : null}
          <div className="flex gap-2">
            <Input
              name="email"
              type="email"
              placeholder="you@example.com"
              className="h-10"
              required
            />
            <SubmitButton
              pendingLabel="Sending…"
              variant="secondary"
              fullWidth={false}
              className="h-10 shrink-0"
            >
              Resend
            </SubmitButton>
          </div>
        </form>
      ) : null}
    </div>
  );
}
