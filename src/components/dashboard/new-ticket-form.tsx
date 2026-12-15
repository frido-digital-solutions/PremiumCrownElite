"use client";

import { useActionState, useState } from "react";
import { LifeBuoy } from "lucide-react";
import {
  ActionFeedback,
  FieldErrorText,
  SubmitButton,
} from "@/components/auth/form-parts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { FileUpload, type UploadedFile } from "@/components/ui/file-upload";
import { createTicketAction } from "@/app/actions/support";
import { SUPPORT_CATEGORIES, TICKET_PRIORITIES } from "@/lib/constants";

export function NewTicketForm() {
  const [state, formAction] = useActionState(createTicketAction, null);
  const [attachments, setAttachments] = useState<UploadedFile[]>([]);
  const errors = state?.success === false ? state.fieldErrors : undefined;

  return (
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
        <form action={formAction} noValidate className="space-y-4">
          <ActionFeedback state={state} />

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

          <Field label="Supporting files" hint="Optional. Screenshots help us resolve things faster.">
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
  );
}
