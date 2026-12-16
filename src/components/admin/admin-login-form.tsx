"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Lock, ShieldCheck, TrendingUp } from "lucide-react";
import { adminLoginAction } from "@/app/actions/admin-auth";
import {
  ActionFeedback,
  FieldErrorText,
  SubmitButton,
} from "@/components/auth/form-parts";
import { Field, Input } from "@/components/ui/input";

export function AdminLoginForm() {
  const [state, formAction] = useActionState(adminLoginAction, null);
  const errors = state?.success === false ? state.fieldErrors : undefined;

  return (
    <div className="w-full max-w-[400px]">
      <div className="mb-8 text-center">
        <span className="mx-auto mb-5 flex size-12 items-center justify-center rounded-xl bg-ink text-brand">
          <TrendingUp className="size-6" aria-hidden />
        </span>
        <h1 className="text-[24px] font-semibold tracking-tight text-body">
          Premium Crown Elite
        </h1>
        <p className="mt-1.5 text-[13.5px] text-muted">
          Sign in to the administration console.
        </p>
      </div>

      <ActionFeedback state={state} />

      <form
        action={formAction}
        noValidate
        className="space-y-4 rounded-card border border-line bg-surface p-6 shadow-card"
      >
        <Field label="Administrator email" required htmlFor="email">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            placeholder="admin@premiumcrownelite.com"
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
            required
          />
          <FieldErrorText errors={errors} name="password" />
        </Field>

        <SubmitButton pendingLabel="Signing in…">
          <Lock className="size-3.5" aria-hidden />
          Sign in
        </SubmitButton>
      </form>

      <div className="mt-5 flex items-start gap-2.5 rounded-card border border-line bg-surface-2 p-4">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-strong" aria-hidden />
        <p className="text-[12px] leading-relaxed text-muted">
          Administrator accounts are separate from customer accounts and are
          protected by role-based permissions. Five failed attempts lock the
          account for fifteen minutes.
        </p>
      </div>

      <p className="mt-6 text-center text-[12.5px] text-muted">
        <Link href="/" className="font-medium text-brand hover:underline">
          Back to the public site
        </Link>
      </p>
    </div>
  );
}
