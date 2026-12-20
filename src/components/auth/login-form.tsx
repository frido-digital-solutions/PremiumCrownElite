"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  LifeBuoy,
  Mail,
  MessageCircle,
} from "lucide-react";
import { loginAction, resendVerificationAction } from "@/app/actions/auth";
import {
  ActionFeedback,
  FieldErrorText,
  SubmitButton,
} from "@/components/auth/form-parts";
import { Field, Input } from "@/components/ui/input";

export function LoginForm({
  passwordReset = false,
  supportEmail = "",
}: {
  passwordReset?: boolean;
  supportEmail?: string;
}) {
  const [state, formAction] = useActionState(loginAction, null);

  // The fields are controlled so a failed sign-in never wipes what the
  // customer typed — they can correct one character and try again.
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const errors = state?.success === false ? state.fieldErrors : undefined;
  const mailtoHref = supportEmail
    ? `mailto:${supportEmail}?subject=${encodeURIComponent(
        "Sign-in help — Premium Crown Elite",
      )}`
    : "/contact";

  return (
    <div>
      <div className="mb-7">
        <p className="mb-3 inline-flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-gold-deep">
          <span className="size-1.5 rotate-45 bg-gold" aria-hidden />
          Client access
        </p>
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-body">
          Welcome back
        </h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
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

        <div className="flex items-center justify-end pt-0.5">
          <Link
            href="/forgot-password"
            className="text-[12.5px] font-medium text-gold-deep transition-colors hover:text-gold"
          >
            Forgot password?
          </Link>
        </div>

        <SubmitButton pendingLabel="Signing in…">
          <span className="inline-flex items-center gap-2">
            Sign in
            <ArrowRight className="size-4" aria-hidden />
          </span>
        </SubmitButton>
      </form>

      {/* Invitation-only join prompt */}
      <div className="mt-6 rounded-card border border-line bg-surface-2 p-4">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-ink text-gold-soft">
            <KeyRound className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-body">
              New to Premium Crown Elite?
            </p>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">
              Joining is by referral invitation only. Use the referral code and
              account ID from your invitation email to open your registration.
            </p>
            <Link
              href="/join"
              className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-gold-deep transition-colors hover:text-gold"
            >
              Join with a referral code
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
        </div>
      </div>

      {/* Login help */}
      <div className="mt-5 rounded-card border border-line bg-surface p-4">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
            <LifeBuoy className="size-4" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-body">
              Having trouble logging in?
            </p>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">
              Our client desk can help with access, verification or a forgotten
              password.
            </p>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <a
                href={mailtoHref}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] bg-ink px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#16233a]"
              >
                <Mail className="size-3.5 text-gold-soft" aria-hidden />
                Email our desk
              </a>
              <Link
                href="/contact"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-line bg-surface px-3.5 text-[12.5px] font-medium text-body transition-colors hover:border-brand/50 hover:bg-surface-2"
              >
                <MessageCircle className="size-3.5 text-gold-deep" aria-hidden />
                Contact us
              </Link>
            </div>

            <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
              You can also choose whether to email our desk directly or open
              the contact page and send us a message.
            </p>
          </div>
        </div>

        <div className="mt-4 border-t border-line pt-4">
          <ResendVerification />
        </div>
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
