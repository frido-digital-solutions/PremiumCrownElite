"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, LifeBuoy } from "lucide-react";
import {
  ActionFeedback,
  FieldErrorText,
  SubmitButton,
} from "@/components/auth/form-parts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { FileUpload, type UploadedFile } from "@/components/ui/file-upload";
import { createTicketAction } from "@/app/actions/support";
import { SUPPORT_CATEGORIES, TICKET_PRIORITIES } from "@/lib/constants";
import type { ActionResult } from "@/lib/api";

export function NewTicketForm() {
  const [state, formAction] = useActionState(createTicketAction, null);
  const [attachments, setAttachments] = useState<UploadedFile[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const errors = state?.success === false ? state.fieldErrors : undefined;

  const ticketId = state?.success ? state.data : undefined;

  // A successful submission empties the form and opens the confirmation, so
  // the customer is never left looking at a form that has already been sent.
  // The state is adjusted as the result changes, not in an effect.
  const [seenState, setSeenState] = useState<ActionResult | null>(null);
  if (state !== seenState) {
    setSeenState(state);
    if (state?.success) {
      setAttachments([]);
      setConfirmed(true);
    }
  }

  // The form itself is emptied once the request has been accepted.
  useEffect(() => {
    if (!state?.success) return;
    formRef.current?.reset();
  }, [state]);

  const reference = state?.success
    ? (/Ticket\s+([A-Za-z0-9-]+)/.exec(state.message)?.[1] ?? state.message)
    : "";

  const handleViewTicket = () => {
    setConfirmed(false);
    if (ticketId) router.push(`/dashboard/support/${ticketId}`);
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <LifeBuoy className="size-4 text-brand-strong" aria-hidden />
              Open a new ticket
            </CardTitle>
            <p className="mt-0.5 text-[12.5px] text-muted">
              Tell us what happened and we will pick it up from here.
            </p>
          </div>
        </CardHeader>
        <CardContent>
          <form
            ref={formRef}
            action={formAction}
            noValidate
            className="space-y-4"
          >
            {confirmed ? null : <ActionFeedback state={state} />}

            <Field label="Subject" required htmlFor="subject">
              <Input
                id="subject"
                name="subject"
                placeholder="A short summary of the issue"
                required
              />
              <FieldErrorText errors={errors} name="subject" />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Category" required htmlFor="category">
                <Select
                  id="category"
                  name="category"
                  placeholder="Choose a category"
                  options={SUPPORT_CATEGORIES.map((category) => ({
                    value: category.value,
                    label: category.label,
                  }))}
                  required
                />
                <FieldErrorText errors={errors} name="category" />
              </Field>

              <Field label="Priority" required htmlFor="priority">
                <Select
                  id="priority"
                  name="priority"
                  placeholder="Choose a priority"
                  options={TICKET_PRIORITIES.map((priority) => ({
                    value: priority.value,
                    label: priority.label,
                  }))}
                  required
                />
                <FieldErrorText errors={errors} name="priority" />
              </Field>
            </div>

            <Field label="Describe the issue" required htmlFor="description">
              <Textarea
                id="description"
                name="description"
                rows={6}
                placeholder="Include any references, amounts or dates that will help us investigate."
                required
              />
              <FieldErrorText errors={errors} name="description" />
            </Field>

            <Field
              label="Supporting files"
              hint="Optional. Screenshots help us resolve things faster."
            >
              <FileUpload
                folder="support"
                name="attachments"
                files={attachments}
                onChange={setAttachments}
                max={5}
                accept="image/*,.pdf,.txt,.csv"
                label="Attach files"
              />
            </Field>

            <SubmitButton pendingLabel="Opening your ticket…">
              Open ticket
            </SubmitButton>
          </form>
        </CardContent>
      </Card>

      <Dialog
        open={confirmed}
        onClose={() => setConfirmed(false)}
        title="Your ticket is open"
        description="Our private client desk has it now and will reply in this thread and by email."
        footer={
          <Button onClick={handleViewTicket}>
            View my ticket
          </Button>
        }
      >
        <div className="space-y-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-2.5 py-1 text-[11.5px] font-medium text-accent-strong ring-1 ring-inset ring-emerald-200">
            <CheckCircle2 className="size-3.5" aria-hidden />
            Ticket opened
          </span>

          <p className="text-[13.5px] leading-relaxed text-body">
            {state?.success ? state.message : "Your ticket has been opened."}
          </p>

          {reference ? (
            <p className="text-[12.5px] text-muted">
              Ticket reference{" "}
              <span className="font-medium text-body tabular">{reference}</span>
            </p>
          ) : null}
        </div>
      </Dialog>
    </>
  );
}
