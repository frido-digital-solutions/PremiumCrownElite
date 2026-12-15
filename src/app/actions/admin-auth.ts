"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import {
  authenticateAdmin,
  createAdminSession,
  destroyAdminSession,
  setAdminCookie,
} from "@/lib/services/admin-session";
import { actionFail, actionOk, runAction, type ActionResult } from "@/lib/api";
import { parseWith, adminLoginSchema } from "@/lib/validation/schemas";
import { fn_logActivity } from "@/lib/services/admin-audit";

async function requestIp() {
  const headerList = await headers();
  return (
    headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headerList.get("x-real-ip") ??
    null
  );
}

export async function adminLoginAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const parsed = parseWith(adminLoginSchema, {
      email: formData.get("email"),
      password: formData.get("password"),
    });

    if (!parsed.success) {
      return actionFail("Enter a valid email address and password.", parsed.errors);
    }

    const ip = await requestIp();
    const result = await authenticateAdmin(
      parsed.data.email,
      parsed.data.password,
      ip,
    );

    if (!result.ok) {
      return actionFail(result.error);
    }

    const token = await createAdminSession(
      result.admin.id,
      ip,
      (await headers()).get("user-agent") ?? null,
    );
    await setAdminCookie(token);

    await fn_logActivity({
      adminId: result.admin.id,
      action: "auth.login",
      entityType: "admin_users",
      entityId: result.admin.id,
      description: `${result.admin.email} signed in`,
    });

    redirect("/admin");
  });
}

export async function adminLogoutAction() {
  await destroyAdminSession();
  redirect("/admin/login");
}
