"use client";

import { useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/input";
import type { ActionResult } from "@/lib/api";
import type { FieldErrors } from "@/lib/validation/schemas";

/**
 * Renders server-action feedback above a form.
 *
 * The customer must always see the outcome of what they just did. The message
 * lives at the top of the form, so the page is brought back to the top when it
 * appears — otherwise a customer who scrolled down to read the terms never
 * learns whether their request worked. A successful submission also clears the
 * form it belongs to, so the customer is not left looking at what they already
 * sent.
 */
export function ActionFeedback({ state }: { state: ActionResult | null }) {
  const banner = useRef<HTMLDivElement | null>(null);
  const seen = useRef<ActionResult | null>(null);

  const message = state?.success ? state.message : state?.error;

  useEffect(() => {
    if (!state || !message) return;
    // Only react to a NEW result, never to an ordinary re-render.
    if (seen.current === state) return;
    seen.current = state;

    const element = banner.current;
    const offset = element ? element.getBoundingClientRect().top : 0;

    window.scrollTo({ top: 0, behavior: "smooth" });

    // If the message sits well below the fold it still has to come into view.
    if (element && offset > 140) {
      element.scrollIntoView({ block: "center", behavior: "smooth" });
    }

    if (state.success) {
      const form = element?.closest("form");
      form?.reset();
    }
  }, [state, message]);

  if (!state) return null;

  if (state.success) {
    return (
      <div
        ref={banner}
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
      ref={banner}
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

/**
 * Submit button wired to the pending state of the surrounding form.
 *
 * `form` names the form this button belongs to, for the cases where the button
 * has to live outside the form element (a dialog footer, for instance). A
 * submit button that belongs to no form does nothing at all when it is
 * clicked, so the attribute matters.
 */
export function SubmitButton({
  children,
  pendingLabel = "Please wait…",
  className,
  fullWidth = true,
  variant = "primary",
  form,
  disabled = false,
}: {
  children: React.ReactNode;
  pendingLabel?: string;
  className?: string;
  fullWidth?: boolean;
  variant?: "primary" | "secondary" | "danger";
  /** The id of the form this button submits. */
  form?: string;
  disabled?: boolean;
}) {
  return (
    <FormSubmitInner
      pendingLabel={pendingLabel}
      className={className}
      fullWidth={fullWidth}
      variant={variant}
      form={form}
      disabled={disabled}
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
  form,
  disabled,
}: {
  children: React.ReactNode;
  pendingLabel: string;
  className?: string;
  fullWidth: boolean;
  variant: "primary" | "secondary" | "danger";
  form?: string;
  disabled: boolean;
}) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      form={form}
      variant={variant}
      loading={pending}
      disabled={disabled}
      fullWidth={fullWidth}
      className={className}
    >
      {pending ? pendingLabel : children}
    </Button>
  );
}

export { Field };
