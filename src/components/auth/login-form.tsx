"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { loginAction, resendVerificationAction } from "@/app/actions/auth";
import { ActionFeedback, FieldErrorText, SubmitButton } from "@/components/auth/form-parts";
import { Field, Input } from "@/components/ui/input";

export function LoginForm({ passwordReset = false }: { passwordReset?: boolean }) {
  const [state, formAction] = useActionState(loginAction, null);

  // The fields are controlled so a failed sign-in never wipes what the
  // customer typed — they can correct one character and try again.
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const errors = state?.success === false ? state.fieldErrors : undefined;

  return (
    <div>
      <div className="mb-7">
        <h1 className="text-[26px] font-semibold tracking-tight text-body">
          Welcome back
        </h1>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
          Sign in to manage your balances, investments and requests.
        </p>
      </div>

      {passwordReset ? (
        <p
          role="status"
          className="mb-5 flex items-start gap-2.5 rounded-card border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-900"
        >
          <CheckCircle2
            className="mt-0.5 size-4 shrink-0 text-accent-strong"
            aria-hidden
          />
          <span>
            Your password has been updated. Sign in with your new password.
          </span>
        </p>
      ) : null}

      <ActionFeedback state={state} />

      <form action={formAction} noValidate className="space-y-4">
        <Field label="Email address" required htmlFor="email">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            invalid={Boolean(errors?.email?.[0])}
            required
          />
          <FieldErrorText errors={errors} name="email" />
        </Field>

        <Field label="Password" required htmlFor="password">
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            invalid={Boolean(errors?.password?.[0])}
            required
          />
          <FieldErrorText errors={errors} name="password" />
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
