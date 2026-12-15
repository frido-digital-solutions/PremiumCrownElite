"use client";

import { useState } from "react";
import { AdminActionForm } from "./processing-forms";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import { saveSettingAction } from "@/app/actions/admin";

export interface SettingDefinition {
  key: string;
  label: string;
  type: "string" | "textarea" | "number" | "boolean" | "json";
  hint?: string;
  group?: string;
}

export function SettingsEditor({
  definitions,
  values,
}: {
  definitions: SettingDefinition[];
  values: Record<string, unknown>;
}) {
  const [tab, setTab] = useState(definitions[0]?.group ?? "general");

  const groups = [...new Set(definitions.map((definition) => definition.group ?? "general"))];

  const visible = definitions.filter(
    (definition) => (definition.group ?? "general") === tab,
  );

  return (
    <>
      {groups.length > 1 ? (
        <nav className="mb-5 flex flex-wrap gap-1 border-b border-line" aria-label="Setting groups">
          {groups.map((group) => (
            <button
              key={group}
              type="button"
              onClick={() => setTab(group)}
              className={
                group === tab
                  ? "relative px-3.5 pb-2.5 pt-2 text-[13px] font-medium capitalize text-body after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-brand"
                  : "px-3.5 pb-2.5 pt-2 text-[13px] font-medium capitalize text-muted transition-colors hover:text-body"
              }
            >
              {group.replace(/_/g, " ")}
            </button>
          ))}
        </nav>
      ) : null}

      <div className="space-y-4">
        {visible.map((definition) => (
          <Card key={definition.key}>
            <CardHeader>
              <div>
                <CardTitle>{definition.label}</CardTitle>
                {definition.hint ? (
                  <p className="mt-0.5 text-[12px] text-muted">{definition.hint}</p>
                ) : null}
              </div>
              <code className="rounded bg-surface-2 px-2 py-1 font-mono text-[11px] text-muted">
                {definition.key}
              </code>
            </CardHeader>
            <CardContent>
              <AdminActionForm
                action={saveSettingAction}
                submitLabel="Save"
                className="space-y-3.5"
              >
                <input type="hidden" name="key" value={definition.key} />
                <input
                  type="hidden"
                  name="valueType"
                  value={definition.type}
                />
                <input
                  type="hidden"
                  name="group"
                  value={definition.group ?? "general"}
                />
                <input
                  type="hidden"
                  name="label"
                  value={definition.label}
                />

                {definition.type === "boolean" ? (
                  <label className="flex items-center gap-2.5 text-[13px] text-body">
                    <input
                      type="checkbox"
                      name="value"
                      value="true"
                      defaultChecked={Boolean(values[definition.key])}
                      className="size-4 rounded border-line accent-[color-mix(in_srgb,var(--vc-brand)_70%,black)]"
                    />
                    Enabled
                  </label>
                ) : definition.type === "textarea" ? (
                  <Textarea
                    name="value"
                    defaultValue={String(values[definition.key] ?? "")}
                    rows={4}
                  />
                ) : definition.type === "json" ? (
                  <Textarea
                    name="value"
                    defaultValue={JSON.stringify(
                      values[definition.key] ?? {},
                      null,
                      2,
                    )}
                    rows={6}
                    className="font-mono text-[12px]"
                  />
                ) : definition.type === "number" ? (
                  <Input
                    name="value"
                    type="number"
                    step="any"
                    defaultValue={String(values[definition.key] ?? "")}
                  />
                ) : (
                  <Input
                    name="value"
                    defaultValue={String(values[definition.key] ?? "")}
                  />
                )}
              </AdminActionForm>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
