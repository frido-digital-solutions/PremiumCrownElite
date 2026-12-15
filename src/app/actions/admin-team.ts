"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { actionFail, actionOk, requireAdmin, runAction } from "@/lib/api";
import type { ActionResult } from "@/lib/api";
import { parseWith, adminUserSchema, roleSchema } from "@/lib/validation/schemas";
import { hashAdminPassword } from "@/lib/services/admin-session";
import { fn_logActivity } from "@/lib/services/admin-audit";

/* -------------------------------------------------------------------------- */
/* Administrator accounts                                                      */
/* -------------------------------------------------------------------------- */

export async function saveAdminUserAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const admin = await requireAdmin("admin.manage");
    const id = String(formData.get("id") ?? "").trim();

    const parsed = parseWith(adminUserSchema, {
      email: formData.get("email"),
      full_name: formData.get("fullName"),
      role_id: formData.get("roleId"),
      password: formData.get("password") ?? "",
      is_active: formData.get("isActive") === "on" || formData.get("isActive") === "true",
      is_superadmin:
        formData.get("isSuperadmin") === "on" ||
        formData.get("isSuperadmin") === "true",
    });

    if (!parsed.success) {
      return actionFail("Check the highlighted fields and try again.", parsed.errors);
    }

    const supabase = createAdminClient();
    const email = parsed.data.email.trim().toLowerCase();

    if (!id) {
      if (!parsed.data.password) {
        return actionFail("Choose a password for the new administrator.", {
          password: ["A password is required."],
        });
      }

      const { data: existing } = await supabase
        .from("admin_users")
        .select("id")
        .eq("email", email)
        .maybeSingle();

      if (existing) {
        return actionFail("An administrator with that email already exists.", {
          email: ["Already in use."],
        });
      }

      const { error } = await supabase.from("admin_users").insert({
        email,
        full_name: parsed.data.full_name,
        role_id: parsed.data.role_id,
        password_hash: await hashAdminPassword(parsed.data.password),
        is_active: parsed.data.is_active,
        is_superadmin: parsed.data.is_superadmin,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

      if (error) return actionFail(error.message.replace(/^.*:\s*/, ""));

      await fn_logActivity({
        adminId: admin.id,
        action: "admin_user.create",
        entityType: "admin_users",
        description: `Created administrator ${email}`,
        meta: { email, role_id: parsed.data.role_id },
      });

      revalidatePath("/admin/admins");
      return actionOk("The administrator has been created.");
    }

    const { data: target } = await supabase
      .from("admin_users")
      .select("id, email, is_superadmin")
      .eq("id", id)
      .maybeSingle();

    if (!target) return actionFail("That administrator no longer exists.");

    const patch: Record<string, unknown> = {
      email,
      full_name: parsed.data.full_name,
      role_id: parsed.data.role_id,
      is_active: parsed.data.is_active,
      is_superadmin: parsed.data.is_superadmin,
      updated_at: new Date().toISOString(),
    };

    if (parsed.data.password) {
      patch.password_hash = await hashAdminPassword(parsed.data.password);
      patch.failed_logins = 0;
      patch.locked_until = null;
    }

    const { error } = await supabase
      .from("admin_users")
      .update(patch)
      .eq("id", id);

    if (error) return actionFail(error.message.replace(/^.*:\s*/, ""));

    if (!parsed.data.is_active) {
      await supabase.from("admin_sessions").delete().eq("admin_user_id", id);
    }

    await fn_logActivity({
      adminId: admin.id,
      action: "admin_user.update",
      entityType: "admin_users",
      entityId: id,
      description: `Updated administrator ${email}`,
      meta: { email, password_changed: Boolean(parsed.data.password) },
    });

    revalidatePath("/admin/admins");
    return actionOk("The administrator has been updated.");
  });
}

export async function deleteAdminUserAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const admin = await requireAdmin("admin.manage");
    const id = String(formData.get("id") ?? "").trim();

    if (!id) return actionFail("The administrator could not be identified.");
    if (id === admin.id) {
      return actionFail("You cannot remove your own administrator account.");
    }

    const supabase = createAdminClient();

    const { data: target } = await supabase
      .from("admin_users")
      .select("id, email, is_superadmin")
      .eq("id", id)
      .maybeSingle();

    if (!target) return actionFail("That administrator no longer exists.");

    const { count } = await supabase
      .from("admin_users")
      .select("id", { count: "exact", head: true })
      .eq("is_superadmin", true);

    if (target.is_superadmin && (count ?? 0) <= 1) {
      return actionFail(
        "This is the last super administrator. Grant super administrator rights to another account first.",
      );
    }

    const { error } = await supabase.from("admin_users").delete().eq("id", id);
    if (error) return actionFail(error.message.replace(/^.*:\s*/, ""));

    await fn_logActivity({
      adminId: admin.id,
      action: "admin_user.delete",
      entityType: "admin_users",
      entityId: id,
      description: `Removed administrator ${target.email}`,
    });

    revalidatePath("/admin/admins");
    return actionOk("The administrator has been removed.");
  });
}

/* -------------------------------------------------------------------------- */
/* Roles and permissions                                                       */
/* -------------------------------------------------------------------------- */

export async function saveRoleAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const admin = await requireAdmin("admin.manage");
    const id = String(formData.get("id") ?? "").trim();

    const permissions = formData
      .getAll("permissions")
      .map((value) => String(value))
      .filter((value) => value.length > 0);

    const parsed = parseWith(roleSchema, {
      name: formData.get("name"),
      slug: formData.get("slug"),
      description: formData.get("description") ?? "",
      permissions,
    });

    if (!parsed.success) {
      return actionFail("Check the highlighted fields and try again.", parsed.errors);
    }

    const supabase = createAdminClient();
    const slug = parsed.data.slug.trim().toLowerCase();

    const { data: clash } = await supabase
      .from("admin_roles")
      .select("id")
      .eq("slug", slug)
      .neq("id", id || "00000000-0000-0000-0000-000000000000")
      .maybeSingle();

    if (clash) {
      return actionFail("Another role already uses that slug.", {
        slug: ["Already in use."],
      });
    }

    const payload = {
      name: parsed.data.name,
      slug,
      description: parsed.data.description || null,
      permissions: parsed.data.permissions,
      updated_at: new Date().toISOString(),
    };

    if (id) {
      const { data: existing } = await supabase
        .from("admin_roles")
        .select("is_system")
        .eq("id", id)
        .maybeSingle();

      if (existing?.is_system) {
        return actionFail(
          "Built-in roles cannot be edited. Create a new role with the permissions you need.",
        );
      }

      const { error } = await supabase.from("admin_roles").update(payload).eq("id", id);
      if (error) return actionFail(error.message.replace(/^.*:\s*/, ""));

      await fn_logActivity({
        adminId: admin.id,
        action: "admin_role.update",
        entityType: "admin_roles",
        entityId: id,
        description: `Updated role ${payload.name}`,
        meta: { permissions: payload.permissions },
      });

      revalidatePath("/admin/admins");
      return actionOk("The role has been updated.");
    }

    const { error } = await supabase.from("admin_roles").insert(payload);
    if (error) return actionFail(error.message.replace(/^.*:\s*/, ""));

    await fn_logActivity({
      adminId: admin.id,
      action: "admin_role.create",
      entityType: "admin_roles",
      description: `Created role ${payload.name}`,
      meta: { permissions: payload.permissions },
    });

    revalidatePath("/admin/admins");
    return actionOk("The role has been created.");
  });
}

export async function deleteRoleAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const admin = await requireAdmin("admin.manage");
    const id = String(formData.get("id") ?? "").trim();

    if (!id) return actionFail("The role could not be identified.");

    const supabase = createAdminClient();

    const { data: role } = await supabase
      .from("admin_roles")
      .select("id, name, is_system")
      .eq("id", id)
      .maybeSingle();

    if (!role) return actionFail("That role no longer exists.");
    if (role.is_system) return actionFail("Built-in roles cannot be deleted.");

    const { count } = await supabase
      .from("admin_users")
      .select("id", { count: "exact", head: true })
      .eq("role_id", id);

    if ((count ?? 0) > 0) {
      return actionFail(
        `${count} administrator${count === 1 ? " still uses" : "s still use"} this role. Move them to another role first.`,
      );
    }

    const { error } = await supabase.from("admin_roles").delete().eq("id", id);
    if (error) return actionFail(error.message.replace(/^.*:\s*/, ""));

    await fn_logActivity({
      adminId: admin.id,
      action: "admin_role.delete",
      entityType: "admin_roles",
      entityId: id,
      description: `Deleted role ${role.name}`,
    });

    revalidatePath("/admin/admins");
    return actionOk("The role has been deleted.");
  });
}
