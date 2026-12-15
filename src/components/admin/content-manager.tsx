"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, ConfirmDialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { AdminActionForm } from "./processing-forms";
import { saveContentAction } from "@/app/actions/admin";
import { formatCurrency, formatDate } from "@/lib/utils";

export type ContentFieldType =
  | "text"
  | "textarea"
  | "number"
  | "boolean"
  | "select"
  | "json"
  | "date";

export interface ContentField {
  name: string;
  label: string;
  type: ContentFieldType;
  options?: { value: string; label: string }[];
  required?: boolean;
  hint?: string;
  full?: boolean;
}

export interface ContentColumn {
  name: string;
  label: string;
  format?: "text" | "number" | "currency" | "boolean" | "percent" | "date";
  badge?: boolean;
}

export interface ContentTableConfig {
  table: string;
  title: string;
  description?: string;
  columns: ContentColumn[];
  fields: ContentField[];
  newLabel?: string;
}

type Row = Record<string, unknown>;

function formatValue(value: unknown, format: ContentColumn["format"]) {
  if (value === null || value === undefined || value === "") return "—";
  switch (format) {
    case "number":
      return Number(value).toLocaleString("en-US");
    case "currency":
      return formatCurrency(Number(value));
    case "percent":
      return `${Number(value).toFixed(2)}%`;
    case "boolean":
      return value ? "Yes" : "No";
    case "date":
      return formatDate(String(value));
    default:
      return String(value);
  }
}

export function ContentManager({
  config,
  rows,
}: {
  config: ContentTableConfig;
  rows: Row[];
}) {
  const [editing, setEditing] = useState<Row | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Row | null>(null);

  const close = () => {
    setEditing(null);
    setCreating(false);
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[16px] font-semibold tracking-tight text-body">
            {config.title}
          </h2>
          {config.description ? (
            <p className="mt-0.5 text-[12.5px] text-muted">
              {config.description}
            </p>
          ) : null}
        </div>
        <Button size="sm" onClick={() => setCreating(true)}>
          <Plus className="size-3.5" aria-hidden />
          {config.newLabel ?? "Add new"}
        </Button>
      </div>

      <div className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-2">
                  {config.columns.map((column) => (
                    <th
                      key={column.name}
                      scope="col"
                      className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.06em] text-muted"
                    >
                      {column.label}
                    </th>
                  ))}
                  <th scope="col" className="w-24 px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((row) => (
                  <tr
                    key={String(row.id)}
                    className="transition-colors hover:bg-surface-2"
                  >
                    {config.columns.map((column) => {
                      const value = row[column.name];
                      return (
                        <td
                          key={column.name}
                          className="max-w-[260px] px-4 py-3 text-[12.5px] text-body"
                        >
                          {column.format === "boolean" && value !== null ? (
                            <Badge tone={value ? "positive" : "muted"}>
                              {value ? "Enabled" : "Disabled"}
                            </Badge>
                          ) : (
                            <span className="line-clamp-2">
                              {formatValue(value, column.format)}
                            </span>
                          )}
                        </td>
                      );
                    })}
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setEditing(row)}
                          aria-label="Edit"
                          className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-3 hover:text-body"
                        >
                          <Pencil className="size-3.5" aria-hidden />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(row)}
                          aria-label="Delete"
                          className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-rose-50 hover:text-danger"
                        >
                          <Trash2 className="size-3.5" aria-hidden />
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
            Nothing here yet. Use “{config.newLabel ?? "Add new"}” to create the
            first record.
          </p>
        )}
      </div>

      {/* Editor */}
      <Dialog
        open={creating || Boolean(editing)}
        onClose={close}
        title={editing ? "Edit record" : `New ${config.title.toLowerCase()}`}
        description={
          editing
            ? "Changes are saved immediately."
            : "The record is created and published straight away."
        }
        size="lg"
      >
        <AdminActionForm
          action={saveContentAction}
          submitLabel={editing ? "Save changes" : "Create record"}
          className="space-y-4"
        >
          <input type="hidden" name="table" value={config.table} />
          <input
            type="hidden"
            name="mode"
            value={editing ? "update" : "create"}
          />
          {editing ? (
            <input type="hidden" name="id" value={String(editing.id)} />
          ) : null}

          {config.fields.map((field) => (
            <div
              key={field.name}
              className={field.full ? "sm:col-span-2" : undefined}
            >
              {field.type === "boolean" ? (
                <label className="flex items-center gap-2.5 text-[13px] text-body">
                  <input
                    type="checkbox"
                    name={field.name}
                    defaultChecked={Boolean(editing?.[field.name])}
                    className="size-4 rounded border-line accent-[color-mix(in_srgb,var(--vc-brand)_70%,black)]"
                  />
                  {field.label}
                </label>
              ) : field.type === "textarea" ? (
                <>
                  <label className="mb-1.5 block text-[12.5px] font-medium text-body">
                    {field.label}
                  </label>
                  <Textarea
                    name={field.name}
                    defaultValue={
                      editing?.[field.name] === null
                        ? ""
                        : String(editing?.[field.name] ?? "")
                    }
                    rows={5}
                  />
                </>
              ) : field.type === "select" ? (
                <>
                  <label className="mb-1.5 block text-[12.5px] font-medium text-body">
                    {field.label}
                  </label>
                  <Select
                    name={field.name}
                    defaultValue={String(editing?.[field.name] ?? "")}
                    options={field.options ?? []}
                  />
                </>
              ) : field.type === "json" ? (
                <>
                  <label className="mb-1.5 block text-[12.5px] font-medium text-body">
                    {field.label}
                  </label>
                  <Textarea
                    name={`${field.name}__json`}
                    defaultValue={JSON.stringify(editing?.[field.name] ?? {}, null, 2)}
                    rows={5}
                    className="font-mono text-[12px]"
                  />
                </>
              ) : (
                <>
                  <label className="mb-1.5 block text-[12.5px] font-medium text-body">
                    {field.label}
                  </label>
                  <Input
                    name={field.name}
                    type={
                      field.type === "number"
                        ? "number"
                        : field.type === "date"
                          ? "date"
                          : "text"
                    }
                    step={field.type === "number" ? "0.01" : undefined}
                    defaultValue={
                      editing?.[field.name] === null
                        ? ""
                        : String(editing?.[field.name] ?? "")
                    }
                  />
                </>
              )}
              {field.hint ? (
                <p className="mt-1 text-[11.5px] text-muted">{field.hint}</p>
              ) : null}
            </div>
          ))}
        </AdminActionForm>
      </Dialog>

      {/* Delete */}
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          const formData = new FormData();
          formData.append("table", config.table);
          formData.append("mode", "delete");
          formData.append("id", String(deleting.id));
          await saveContentAction(null, formData);
          setDeleting(null);
        }}
        title="Delete this record?"
        description="This cannot be undone. Records that are referenced elsewhere should be deactivated instead of deleted."
        confirmLabel="Delete"
        destructive
      />
    </>
  );
}
