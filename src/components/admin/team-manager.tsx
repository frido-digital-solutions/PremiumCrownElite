"use client";

import { useState } from "react";
import { Pencil, Plus, ShieldCheck, Trash2, UserCog } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, ConfirmDialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/input";
import { AdminActionForm } from "@/components/admin/processing-forms";
import {
  deleteAdminUserAction,
  deleteRoleAction,
  saveAdminUserAction,
  saveRoleAction,
} from "@/app/actions/admin-team";
import { ADMIN_PERMISSIONS } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";

export type AdminRow = {
  id: string;
  email: string;
  full_name: string;
  role_id: string;
  is_active: boolean;
  is_superadmin: boolean;
  last_login_at: string | null;
  created_at: string;
};

export type RoleRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  permissions: string[];
  is_system: boolean;
};

export function AdminUserManager({
  admins,
  roles,
}: {
  admins: AdminRow[];
  roles: RoleRow[];
}) {
  const [editing, setEditing] = useState<AdminRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<AdminRow | null>(null);

  const roleName = (roleId: string) =>
    roles.find((role) => role.id === roleId)?.name ?? "Unassigned";

  const close = () => {
    setEditing(null);
    setCreating(false);
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[12.5px] text-muted">
          {admins.length} administrator{admins.length === 1 ? "" : "s"} with access
          to this console.
        </p>
        <Button size="sm" onClick={() => setCreating(true)}>
          <Plus className="size-3.5" aria-hidden />
          Add administrator
        </Button>
      </div>

      <div className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-2">
                {["Administrator", "Role", "Status", "Last sign-in"].map(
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
                <th scope="col" className="w-24 px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {admins.map((admin) => (
                <tr
                  key={admin.id}
                  className="transition-colors hover:bg-surface-2"
                >
                  <td className="px-4 py-3">
                    <p className="text-[13px] font-medium text-body">
                      {admin.full_name}
                    </p>
                    <p className="text-[11.5px] text-muted">{admin.email}</p>
                  </td>
                  <td className="px-4 py-3 text-[12.5px] text-body">
                    {roleName(admin.role_id)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone={admin.is_active ? "positive" : "muted"}>
                        {admin.is_active ? "Active" : "Disabled"}
                      </Badge>
                      {admin.is_superadmin ? (
                        <Badge tone="brand">Super admin</Badge>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[11.5px] text-muted">
                    {admin.last_login_at
                      ? formatDateTime(admin.last_login_at)
                      : "Never"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setEditing(admin)}
                        aria-label={`Edit ${admin.full_name}`}
                        className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-3 hover:text-body"
                      >
                        <Pencil className="size-3.5" aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(admin)}
                        aria-label={`Remove ${admin.full_name}`}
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
      </div>

      <Dialog
        open={creating || Boolean(editing)}
        onClose={close}
        title={editing ? `Edit ${editing.full_name}` : "New administrator"}
        description={
          editing
            ? "Leave the password empty to keep the current one."
            : "The administrator signs in to the console with this email and password."
        }
        size="lg"
      >
        <AdminActionForm
          action={saveAdminUserAction}
          submitLabel={editing ? "Save changes" : "Create administrator"}
          className="space-y-4"
        >
          {editing ? (
            <input type="hidden" name="id" value={editing.id} />
          ) : null}

          <Field label="Full name" htmlFor="adminName" required>
            <Input
              id="adminName"
              name="fullName"
              defaultValue={editing?.full_name ?? ""}
              required
            />
          </Field>

          <Field label="Email address" htmlFor="adminEmail" required>
            <Input
              id="adminEmail"
              name="email"
              type="email"
              defaultValue={editing?.email ?? ""}
              required
            />
          </Field>

          <Field label="Role" htmlFor="adminRole" required>
            <Select
              id="adminRole"
              name="roleId"
              defaultValue={editing?.role_id ?? roles[0]?.id ?? ""}
              options={roles.map((role) => ({ value: role.id, label: role.name }))}
            />
          </Field>

          <Field
            label={editing ? "New password" : "Password"}
            htmlFor="adminPassword"
            hint="At least 8 characters with a number and a capital letter."
            required={!editing}
          >
            <Input
              id="adminPassword"
              name="password"
              type="password"
              autoComplete="new-password"
              required={!editing}
            />
          </Field>

          <label className="flex items-center gap-2.5 text-[13px] text-body">
            <input
              type="checkbox"
              name="isActive"
              defaultChecked={editing ? editing.is_active : true}
              className="size-4 rounded border-line"
            />
            Active — can sign in to the console
          </label>

          <label className="flex items-center gap-2.5 text-[13px] text-body">
            <input
              type="checkbox"
              name="isSuperadmin"
              defaultChecked={editing?.is_superadmin ?? false}
              className="size-4 rounded border-line"
            />
            Super administrator — full access regardless of role
          </label>
        </AdminActionForm>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          const formData = new FormData();
          formData.append("id", deleting.id);
          await deleteAdminUserAction(null, formData);
          setDeleting(null);
        }}
        title="Remove this administrator?"
        description="Their console sessions are ended immediately and the account can no longer sign in."
        confirmLabel="Remove"
        destructive
      />
    </>
  );
}

export function RoleManager({ roles }: { roles: RoleRow[] }) {
  const [editing, setEditing] = useState<RoleRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<RoleRow | null>(null);

  const close = () => {
    setEditing(null);
    setCreating(false);
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[12.5px] text-muted">
          Roles decide what each administrator can see and change. Built-in roles
          cannot be edited.
        </p>
        <Button size="sm" onClick={() => setCreating(true)}>
          <Plus className="size-3.5" aria-hidden />
          Add role
        </Button>
      </div>

      <div className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-2">
                {["Role", "Slug", "Permissions", "Type"].map((header) => (
                  <th
                    key={header}
                    scope="col"
                    className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.06em] text-muted"
                  >
                    {header}
                  </th>
                ))}
                <th scope="col" className="w-24 px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {roles.map((role) => (
                <tr
                  key={role.id}
                  className="transition-colors hover:bg-surface-2"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {role.is_system ? (
                        <ShieldCheck className="size-3.5 text-brand" aria-hidden />
                      ) : (
                        <UserCog className="size-3.5 text-muted" aria-hidden />
                      )}
                      <span className="text-[13px] font-medium text-body">
                        {role.name}
                      </span>
                    </div>
                    {role.description ? (
                      <p className="mt-0.5 text-[11.5px] text-muted">
                        {role.description}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <code className="font-mono text-[11.5px] text-muted">
                      {role.slug}
                    </code>
                  </td>
                  <td className="px-4 py-3 text-[12.5px] text-body tabular">
                    {role.permissions?.length ?? 0}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={role.is_system ? "brand" : "muted"}>
                      {role.is_system ? "Built-in" : "Custom"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setEditing(role)}
                        disabled={role.is_system}
                        aria-label={`Edit ${role.name}`}
                        className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-3 hover:text-body disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Pencil className="size-3.5" aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(role)}
                        disabled={role.is_system}
                        aria-label={`Delete ${role.name}`}
                        className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-rose-50 hover:text-danger disabled:cursor-not-allowed disabled:opacity-40"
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
      </div>

      <Dialog
        open={creating || Boolean(editing)}
        onClose={close}
        title={editing ? `Edit ${editing.name}` : "New role"}
        description="Tick the permissions this role grants. Administrators can hold more than one role's worth of access through a super administrator flag."
        size="lg"
      >
        <AdminActionForm
          action={saveRoleAction}
          submitLabel={editing ? "Save changes" : "Create role"}
          className="space-y-4"
        >
          {editing ? (
            <input type="hidden" name="id" value={editing.id} />
          ) : null}

          <Field label="Role name" htmlFor="roleName" required>
            <Input
              id="roleName"
              name="name"
              defaultValue={editing?.name ?? ""}
              required
            />
          </Field>

          <Field
            label="Slug"
            htmlFor="roleSlug"
            required
            hint="Lowercase letters, numbers and hyphens."
          >
            <Input
              id="roleSlug"
              name="slug"
              defaultValue={editing?.slug ?? ""}
              required
            />
          </Field>

          <Field label="Description" htmlFor="roleDescription">
            <Textarea
              id="roleDescription"
              name="description"
              defaultValue={editing?.description ?? ""}
              rows={2}
            />
          </Field>

          <div className="space-y-4 rounded-xl border border-line bg-surface-2 p-4">
            {ADMIN_PERMISSIONS.map((group) => (
              <div key={group.group}>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                  {group.group}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {group.items.map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center gap-2.5 text-[13px] text-body"
                    >
                      <input
                        type="checkbox"
                        name="permissions"
                        value={item.key}
                        defaultChecked={
                          editing?.permissions?.includes(item.key) ?? false
                        }
                        className="size-4 rounded border-line"
                      />
                      {item.label}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </AdminActionForm>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          const formData = new FormData();
          formData.append("id", deleting.id);
          await deleteRoleAction(null, formData);
          setDeleting(null);
        }}
        title="Delete this role?"
        description="Roles that are still assigned to an administrator cannot be deleted."
        confirmLabel="Delete"
        destructive
      />
    </>
  );
}
