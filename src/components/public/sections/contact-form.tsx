"use client";

import { useActionState } from "react";
import { contactAction } from "@/app/actions/contact";
import {
  ActionFeedback,
  FieldErrorText,
  SubmitButton,
} from "@/components/auth/form-parts";
import { Field, Input, Textarea } from "@/components/ui/input";

export function ContactForm() {
  const [state, formAction] = useActionState(contactAction, null);
  const errors = state?.success === false ? state.fieldErrors : undefined;

  return (
    <form
      action={formAction}
      noValidate
      className="space-y-4 rounded-card border border-line bg-surface p-6 shadow-card"
    >
      <ActionFeedback state={state} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Your name" required htmlFor="name">
          <Input id="name" name="name" autoComplete="name" required />
          <FieldErrorText errors={errors} name="name" />
        </Field>

        <Field label="Email address" required htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" required />
          <FieldErrorText errors={errors} name="email" />
        </Field>
      </div>

      <Field label="Subject" required htmlFor="subject">
        <Input id="subject" name="subject" required />
        <FieldErrorText errors={errors} name="subject" />
      </Field>

      <Field label="How can we help?" required htmlFor="message">
        <Textarea id="message" name="message" rows={6} required />
        <FieldErrorText errors={errors} name="message" />
      </Field>

      <SubmitButton pendingLabel="Sending your message…">Send message</SubmitButton>

      <p className="text-[11.5px] leading-relaxed text-muted">
        Messages are delivered to our support desk and answered by a member of
        the team. We use your details only to respond to this enquiry.
      </p>
    </form>
  );
}
