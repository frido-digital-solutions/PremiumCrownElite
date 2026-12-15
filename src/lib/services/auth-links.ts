import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

export type AuthLinkKind = "signup" | "magiclink" | "recovery";

export interface GeneratedAuthLink {
  /** Opaque token hash used with `verifyOtp`. */
  tokenHash: string;
  /** Relative URL the customer should follow. */
  path: string;
}

/**
 * Looks up an account that already exists for an address.
 *
 * The lookup goes through `profiles`, which the signup trigger populates from
 * `auth.users`, so it never creates anything as a side effect. That matters:
 * minting a magic link for an unknown address would silently create the
 * account, letting anyone register an unwanted account in someone else's name.
 */
export async function findExistingAccount(
  email: string,
): Promise<{ id: string; isEmailVerified: boolean } | null> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("profiles")
    .select("id, is_email_verified")
    .eq("email", email.trim().toLowerCase())
    .maybeSingle();

  if (error || !data) {
    if (error) console.error("[auth] account lookup failed:", error.message);
    return null;
  }

  return { id: data.id, isEmailVerified: data.is_email_verified };
}

/**
 * The token types the platform mints.
 *
 * `signup` carries a password and is only ever issued for an account the
 * platform has just created. `magiclink` is the correct type for an address
 * that already has an account — a signup link for one is rejected by Supabase
 * as a duplicate. `recovery` is the password reset token.
 */
type LinkParams =
  | { type: "signup"; email: string; password: string }
  | { type: "magiclink"; email: string }
  | { type: "recovery"; email: string };

/**
 * Generates a first-party verification or recovery link.
 *
 * Supabase's built-in email templates are deliberately not used: the platform
 * sends every account email through Brevo so the customer only ever receives
 * Premium Crown Elite correspondence. `generateLink` produces the same
 * single-use token that Supabase would have emailed, without emailing it.
 */
export async function generateAuthLink(
  kind: AuthLinkKind,
  email: string,
  options: { next?: string; password?: string } = {},
): Promise<GeneratedAuthLink | null> {
  if (kind === "signup" && !options.password) {
    console.error("[auth] generateLink(signup) called without a password");
    return null;
  }

  const params: LinkParams =
    kind === "signup"
      ? { type: "signup", email, password: options.password as string }
      : kind === "magiclink"
        ? { type: "magiclink", email }
        : { type: "recovery", email };

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.generateLink(params);

  if (error || !data?.properties?.hashed_token) {
    console.error(`[auth] generateLink(${kind}) failed:`, error?.message);
    return null;
  }

  const tokenHash = data.properties.hashed_token;

  if (kind === "recovery") {
    return {
      tokenHash,
      path: `/reset-password?token_hash=${encodeURIComponent(tokenHash)}`,
    };
  }

  const next = options.next?.startsWith("/") ? options.next : "/onboarding";
  return {
    tokenHash,
    path: `/auth/confirm?token_hash=${encodeURIComponent(tokenHash)}&type=${kind}&next=${encodeURIComponent(next)}`,
  };
}
