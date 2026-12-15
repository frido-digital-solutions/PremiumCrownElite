import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import type { AdminUser } from "@/lib/types";

export const ADMIN_COOKIE = "vc_admin_session";
const SESSION_HOURS = 12;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Authenticate an administrator with email + password.
 * Accounts are locked after 5 consecutive failures.
 */
export async function authenticateAdmin(
  email: string,
  password: string,
  ipAddress?: string | null,
): Promise<
  | { ok: true; admin: AdminUser }
  | { ok: false; error: string }
> {
  const supabase = createAdminClient();
  const normalised = email.trim().toLowerCase();

  const { data: admin } = await supabase
    .from("admin_users")
    .select("*")
    .eq("email", normalised)
    .maybeSingle();

  if (!admin) {
    // Run a dummy comparison so timing does not reveal whether the email exists.
    await bcrypt.compare(password, "$2b$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidinv");
    return { ok: false, error: "Those credentials do not match our records." };
  }

  if (admin.locked_until && new Date(admin.locked_until) > new Date()) {
    return {
      ok: false,
      error: "This account is temporarily locked. Try again in a few minutes.",
    };
  }

  if (!admin.is_active) {
    return { ok: false, error: "This administrator account has been deactivated." };
  }

  const valid = await bcrypt.compare(password, admin.password_hash);

  if (!valid) {
    const failures = (admin.failed_logins ?? 0) + 1;
    await supabase
      .from("admin_users")
      .update({
        failed_logins: failures,
        locked_until:
          failures >= 5
            ? new Date(Date.now() + 15 * 60 * 1000).toISOString()
            : null,
      })
      .eq("id", admin.id);

    return {
      ok: false,
      error:
        failures >= 5
          ? "Too many failed attempts. This account is locked for 15 minutes."
          : "Those credentials do not match our records.",
    };
  }

  await supabase
    .from("admin_users")
    .update({
      failed_logins: 0,
      locked_until: null,
      last_login_at: new Date().toISOString(),
      last_login_ip: ipAddress ?? null,
    })
    .eq("id", admin.id);

  return { ok: true, admin: admin as AdminUser };
}

/** Create a session and return the raw token to store in the cookie. */
export async function createAdminSession(
  adminId: string,
  ipAddress?: string | null,
  userAgent?: string | null,
): Promise<string> {
  const supabase = createAdminClient();
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 3600 * 1000).toISOString();

  await supabase.from("admin_sessions").insert({
    admin_user_id: adminId,
    token_hash: hashToken(token),
    expires_at: expiresAt,
    ip_address: ipAddress ?? null,
    user_agent: userAgent ?? null,
  });

  return token;
}

export async function setAdminCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
}

export async function clearAdminCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE);
}

/** Resolve the administrator behind the current session cookie. */
export async function getAdminSession(): Promise<AdminUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE)?.value;
  if (!token) return null;

  const supabase = createAdminClient();

  const { data: session } = await supabase
    .from("admin_sessions")
    .select("id, admin_user_id, expires_at")
    .eq("token_hash", hashToken(token))
    .maybeSingle();

  if (!session) return null;

  if (new Date(session.expires_at) < new Date()) {
    await supabase.from("admin_sessions").delete().eq("id", session.id);
    return null;
  }

  const { data: admin } = await supabase
    .from("admin_users")
    .select("*, role:admin_roles(*)")
    .eq("id", session.admin_user_id)
    .maybeSingle();

  if (!admin || !admin.is_active) return null;

  await supabase
    .from("admin_sessions")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", session.id);

  return admin as AdminUser;
}

export async function destroyAdminSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE)?.value;
  if (token) {
    const supabase = createAdminClient();
    await supabase.from("admin_sessions").delete().eq("token_hash", hashToken(token));
  }
  await clearAdminCookie();
}

export function adminHasPermission(
  admin: AdminUser | null,
  permission: string,
): boolean {
  if (!admin) return false;
  if (admin.is_superadmin) return true;
  return (admin.role?.permissions ?? []).includes(permission);
}

/**
 * Guard for admin pages and admin API routes.
 * Throws a typed error when the caller is not an authorised administrator.
 */
export async function requireAdmin(permission?: string): Promise<AdminUser> {
  const admin = await getAdminSession();

  if (!admin) {
    throw new AdminAuthError("You need to sign in to the admin console.");
  }

  if (permission && !adminHasPermission(admin, permission)) {
    throw new AdminAuthError(
      "Your administrator role does not have permission for this action.",
    );
  }

  return admin;
}

export class AdminAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AdminAuthError";
  }
}

/** Hash a new administrator password. */
export async function hashAdminPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export const adminSessionTtl = () => env.adminSessionTtlHours;
