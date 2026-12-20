"use client";

import { useMemo, useState } from "react";
import { Eye, Pencil, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, ConfirmDialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Input, Textarea, Field } from "@/components/ui/input";
import { AdminActionForm } from "@/components/admin/processing-forms";
import { saveContentAction } from "@/app/actions/admin";
import { EMAIL_TEMPLATES } from "@/lib/email/templates";
import { formatDateTime } from "@/lib/utils";

type TemplateRow = {
  id: string;
  key: string;
  name: string;
  category: string;
  subject: string;
  html_body: string;
  text_body: string | null;
  is_active: boolean;
  is_system: boolean;
  updated_at: string;
};

function placeholdersFor(key: string) {
  const definition = EMAIL_TEMPLATES[key];
  if (!definition) return [] as string[];
  const source = `${definition.subject}\n${definition.html}\n${definition.text}`;
  const found = new Set<string>();
  for (const match of source.matchAll(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g)) {
    const token = match[1];
    // Monetary rows are a single composite token — show them as the two
    // values they resolve from.
    if (token.startsWith("money.")) {
      const [, amount, currency] = token.split(".");
      found.add(`${amount} (formatted with ${currency})`);
      continue;
    }
    found.add(token);
  }
  return [...found].sort();
}

export function EmailTemplateManager({ rows }: { rows: TemplateRow[] }) {
  const [editing, setEditing] = useState<TemplateRow | null>(null);
  const [previewing, setPreviewing] = useState<TemplateRow | null>(null);
  const [resetting, setResetting] = useState<TemplateRow | null>(null);

  const tokens = useMemo(
    () => (editing ? placeholdersFor(editing.key) : []),
    [editing],
  );

  return (
    <>
      <div className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-2">
                  {["Template", "Category", "Subject", "Status", "Updated"].map(
                    (header) => (
                      <th
                        key={header}
                        scope="col"
                        className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.06em] text-muted"
                      >
                        {header}
                      </th>
                    ),
                  )}
                  <th scope="col" className="w-28 px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    className="transition-colors hover:bg-surface-2"
                  >
                    <td className="px-4 py-3">
                      <p className="text-[13px] font-medium text-body">
                        {row.name}
                      </p>
                      <p className="font-mono text-[11px] text-muted">
                        {row.key}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[12.5px] text-muted">
                      {row.category}
                    </td>
                    <td className="max-w-[320px] px-4 py-3 text-[12.5px] text-body">
                      <span className="line-clamp-1">{row.subject}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={row.is_active ? "positive" : "muted"}>
                        {row.is_active ? "Active" : "Disabled"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-[11.5px] text-muted">
                      {formatDateTime(row.updated_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setPreviewing(row)}
                          aria-label="Preview"
                          className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-3 hover:text-body"
                        >
                          <Eye className="size-3.5" aria-hidden />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing(row)}
                          aria-label="Edit"
                          className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-3 hover:text-body"
                        >
                          <Pencil className="size-3.5" aria-hidden />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="px-5 py-10 text-center text-[13px] text-muted">
            No templates are registered. Run the seed migration to load the
            built-in template catalogue.
          </p>
        )}
      </div>

      {/* Editor */}
      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `Edit ${editing.name}` : ""}
        description="The subject and body support {{placeholder}} tokens, which are replaced with the values available for each email."
        size="xl"
      >
        {editing ? (
          <AdminActionForm
            action={saveContentAction}
            submitLabel="Save template"
            className="space-y-4"
          >
            <input type="hidden" name="table" value="email_templates" />
            <input type="hidden" name="mode" value="update" />
            <input type="hidden" name="id" value={editing.id} />

            <Field label="Subject" htmlFor="templateSubject" required>
              <Input
                id="templateSubject"
                name="subject"
                defaultValue={editing.subject}
                required
              />
            </Field>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setResetting(editing)}
              >
                <RotateCcw className="size-3.5" aria-hidden />
                Restore built-in version
              </Button>
              <span className="text-[11.5px] text-muted">
                Discards your edits for this template only.
              </span>
            </div>

            {tokens.length ? (
              <div className="rounded-xl border border-line bg-surface-2 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                  Available tokens
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {tokens.map((token) => (
                    <code
                      key={token}
                      className="rounded-md bg-surface px-1.5 py-0.5 font-mono text-[11px] text-body"
                    >
                      {`{{${token}}}`}
                    </code>
                  ))}
                </div>
              </div>
            ) : null}

            <Field
              label="HTML body"
              htmlFor="templateHtml"
              required
              hint="Full HTML is sent to the email provider. Keep tables inline-styled so the layout survives email clients."
            >
              <Textarea
                id="templateHtml"
                name="html_body"
                defaultValue={editing.html_body}
                rows={12}
                className="font-mono text-[12px]"
                required
              />
            </Field>

            <Field
              label="Plain-text body"
              htmlFor="templateText"
              hint="Optional fallback for clients that cannot render HTML."
            >
              <Textarea
                id="templateText"
                name="text_body"
                defaultValue={editing.text_body ?? ""}
                rows={5}
                className="font-mono text-[12px]"
              />
            </Field>

            <label className="flex items-center gap-2.5 text-[13px] text-body">
              <input
                type="checkbox"
                name="is_active"
                defaultChecked={editing.is_active}
                className="size-4 rounded border-line"
              />
              Send this template when the event occurs
            </label>
          </AdminActionForm>
        ) : null}
      </Dialog>

      {/* Preview */}
      <Dialog
        open={Boolean(previewing)}
        onClose={() => setPreviewing(null)}
        title={previewing?.name ?? ""}
        description="A rendered preview with placeholder tokens left in place."
        size="xl"
      >
        {previewing ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-line bg-surface-2 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                Subject
              </p>
              <p className="mt-1 text-[13px] font-medium text-body">
                {previewing.subject}
              </p>
            </div>
            <div className="overflow-hidden rounded-xl border border-line">
              <iframe
                title={`Preview of ${previewing.name}`}
                srcDoc={previewing.html_body}
                className="h-[420px] w-full bg-white"
              />
            </div>
          </div>
        ) : null}
      </Dialog>

      {/* Reset to built-in */}
      <ConfirmDialog
        open={Boolean(resetting)}
        onClose={() => setResetting(null)}
        onConfirm={async () => {
          if (!resetting) return;
          const builtIn = EMAIL_TEMPLATES[resetting.key];
          const formData = new FormData();
          formData.append("table", "email_templates");
          formData.append("mode", "update");
          formData.append("id", resetting.id);
          formData.append("subject", builtIn?.subject ?? resetting.subject);
          formData.append("html_body", builtIn?.html ?? resetting.html_body);
          formData.append("text_body", builtIn?.text ?? "");
          await saveContentAction(null, formData);
          setResetting(null);
        }}
        title="Restore the built-in template?"
        description="Your edits to this template will be replaced with the original built-in version."
        confirmLabel="Restore"
      />
    </>
  );
}
