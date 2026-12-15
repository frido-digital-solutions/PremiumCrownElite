"use client";

import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/input";
import type { ActionResult } from "@/lib/api";
import type { FieldErrors } from "@/lib/validation/schemas";

/** Renders server-action feedback above a form. */
export function ActionFeedback({ state }: { state: ActionResult | null }) {
  if (!state) return null;

  if (state.success) {
    return (
      <div
        role="status"
        className="mb-5 flex items-start gap-2.5 rounded-card border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-900"
      >
        <CheckCircle2
          className="mt-0.5 size-4 shrink-0 text-accent-strong"
          aria-hidden
        />
        <span>{state.message}</span>
      </div>
    );
  }

  return (
    <div
      role="alert"
      className="mb-5 flex items-start gap-2.5 rounded-card border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-900"
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
      <span>{state.error}</span>
    </div>
  );
}

/** Inline field error text driven by the server action's field error map. */
export function FieldErrorText({
  errors,
  name,
}: {
  errors: FieldErrors | undefined;
  name: string;
}) {
  const message = errors?.[name]?.[0];
  if (!message) return null;
  return (
    <p className="mt-1.5 text-[12.5px] font-medium text-danger">{message}</p>
  );
}

/** Submit button wired to the pending state of the surrounding form. */
export function SubmitButton({
  children,
  pendingLabel = "Please wait…",
  className,
  fullWidth = true,
  variant = "primary",
}: {
  children: React.ReactNode;
  pendingLabel?: string;
  className?: string;
  fullWidth?: boolean;
  variant?: "primary" | "secondary" | "danger";
}) {
  return (
    <FormSubmitInner
      pendingLabel={pendingLabel}
      className={className}
      fullWidth={fullWidth}
      variant={variant}
    >
      {children}
    </FormSubmitInner>
  );
}

function FormSubmitInner({
  children,
  pendingLabel,
  className,
  fullWidth,
  variant,
}: {
  children: React.ReactNode;
  pendingLabel: string;
  className?: string;
  fullWidth: boolean;
  variant: "primary" | "secondary" | "danger";
}) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      variant={variant}
      loading={pending}
      fullWidth={fullWidth}
      className={className}
    >
      {pending ? pendingLabel : children}
    </Button>
  );
}

export { Field };
