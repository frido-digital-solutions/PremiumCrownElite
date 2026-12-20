import "server-only";

import { randomInt } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendTemplatedEmail } from "@/lib/email/send";
import {
  ACCOUNT_ID_PREFIX,
  REFERRAL_ALPHABET,
  REFERRAL_CODE_PREFIX,
  normalizeReferralValue,
  splitFullName,
  type AdminReferralInvitation,
} from "@/lib/referral";

/* -------------------------------------------------------------------------- */
/* Identifier generation                                                       */
/* -------------------------------------------------------------------------- */

function randomBlock(length: number): string {
  let block = "";
  for (let i = 0; i < length; i += 1) {
    block += REFERRAL_ALPHABET[randomInt(REFERRAL_ALPHABET.length)];
  }
  return block;
}

/** `PCE-XXXX-XXXX` — 8 random characters, no ambiguous letters or digits. */
export function generateReferralCode(): string {
  return `${REFERRAL_CODE_PREFIX}-${randomBlock(4)}-${randomBlock(4)}`;
}

/** `PCE-AC-XXXX-XXXX` — the account ID paired with the referral code. */
export function generateAccountId(): string {
  return `${ACCOUNT_ID_PREFIX}-${randomBlock(4)}-${randomBlock(4)}`;
}

/* -------------------------------------------------------------------------- */
/* Row mapping                                                                 */
/* -------------------------------------------------------------------------- */

type ReferralRow = {
  id: string;
  code: string;
  account_id: string;
  full_name: string;
  email: string;
  note: string | null;
  created_at: string;
  used_at: string | null;
  used_by: string | null;
  used_by_email: string | null;
  revoked_at: string | null;
  email_sent_at: string | null;
  email_last_sent_at: string | null;
};

function mapRow(row: ReferralRow): AdminReferralInvitation {
  return {
    id: row.id,
    code: row.code,
    accountId: row.account_id,
    fullName: row.full_name,
    email: row.email,
    note: row.note,
    createdAt: row.created_at,
    usedAt: row.used_at,
    usedBy: row.used_by,
    usedByEmail: row.used_by_email,
    revokedAt: row.revoked_at,
    emailSentAt: row.email_sent_at,
    emailLastSentAt: row.email_last_sent_at,
  };
}

const SELECT_COLUMNS =
  "id, code, account_id, full_name, email, note, created_at, used_at, used_by, used_by_email, revoked_at, email_sent_at, email_last_sent_at";

/* -------------------------------------------------------------------------- */
/* Admin queries                                                               */
/* -------------------------------------------------------------------------- */

export async function listReferralInvitations(
  limit = 200,
): Promise<AdminReferralInvitation[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("referral_codes")
    .select(SELECT_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("[referrals] list failed:", error.message);
    return [];
  }

  return ((data ?? []) as ReferralRow[]).map(mapRow);
}

/** The unused, unrevoked invitation for an email address, if one exists. */
export async function getActiveInvitationForEmail(
  email: string,
): Promise<AdminReferralInvitation | null> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("referral_codes")
    .select(SELECT_COLUMNS)
    .eq("email", email.trim().toLowerCase())
    .is("used_at", null)
    .is("revoked_at", null)
    .order("created_at", { ascending: false })
    .limit(1);
  const row = data?.[0];
  return row ? mapRow(row as ReferralRow) : null;
}

export async function getReferralInvitationById(
  id: string,
): Promise<AdminReferralInvitation | null> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("referral_codes")
    .select(SELECT_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  return data ? mapRow(data as ReferralRow) : null;
}

/* -------------------------------------------------------------------------- */
/* Invitation lookup (used by the join page and registration)                  */
/* -------------------------------------------------------------------------- */

export type InvitationLookup =
  | { status: "available"; invitation: AdminReferralInvitation }
  | { status: "used"; invitation: AdminReferralInvitation }
  | { status: "revoked"; invitation: AdminReferralInvitation }
  | { status: "invalid" };

/**
 * Finds the invitation that matches BOTH identifiers. A code without the
 * matching account ID (or the other way round) is treated as invalid, so a
 * leaked code alone is never enough to open the registration form.
 */
export async function lookupInvitation(
  code: string,
  accountId: string,
): Promise<InvitationLookup> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("referral_codes")
    .select(SELECT_COLUMNS)
    .eq("code", normalizeReferralValue(code))
    .maybeSingle();

  if (error) {
    console.error("[referrals] lookup failed:", error.message);
    throw new Error("Invitation lookup failed");
  }

  if (!data) return { status: "invalid" };

  const invitation = mapRow(data as ReferralRow);

  if (normalizeReferralValue(invitation.accountId) !== normalizeReferralValue(accountId)) {
    return { status: "invalid" };
  }

  if (invitation.revokedAt) return { status: "revoked", invitation };
  if (invitation.usedAt) return { status: "used", invitation };
  return { status: "available", invitation };
}

/** True when a customer account already exists for this email address. */
export async function emailHasAccount(email: string): Promise<boolean> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("profiles")
    .select("id")
    .eq("email", email.trim().toLowerCase())
    .limit(1);
  return Boolean(data && data.length);
}

/**
 * Atomically redeems an invitation for a newly created account.
 * Returns true only when this call consumed the invitation.
 */
export async function claimInvitation(input: {
  code: string;
  accountId: string;
  userId: string;
  email: string;
}): Promise<boolean> {
  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc("fn_claim_referral_code", {
    p_code: normalizeReferralValue(input.code),
    p_account_id: normalizeReferralValue(input.accountId),
    p_user_id: input.userId,
    p_email: input.email.trim().toLowerCase(),
  });

  if (error) {
    console.error("[referrals] claim failed:", error.message);
    return false;
  }

  return data === true;
}

/* -------------------------------------------------------------------------- */
/* Invitation email                                                            */
/* -------------------------------------------------------------------------- */

export function buildInvitationLink(invitation: {
  code: string;
  accountId: string;
}, origin: string): string {
  const params = new URLSearchParams({
    code: invitation.code,
    account: invitation.accountId,
  });
  return `${origin}/join?${params.toString()}`;
}

/** Sends (or resends) the professional invitation email for an invitation. */
export async function sendReferralInvitationEmail(
  invitation: AdminReferralInvitation,
  registerLink: string,
): Promise<{ sent: boolean; error: string | null }> {
  const { firstName } = splitFullName(invitation.fullName);
  const result = await sendTemplatedEmail({
    key: "referral_invitation",
    to: invitation.email,
    name: firstName,
    vars: {
      full_name: invitation.fullName,
      invited_email: invitation.email,
      referral_code: invitation.code,
      account_id: invitation.accountId,
      register_link: registerLink,
      date: new Date().toLocaleString("en-US"),
    },
    meta: { referral_code_id: invitation.id, referral_code: invitation.code },
  });

  const supabase = createAdminClient();
  const now = new Date().toISOString();

  if (result.sent) {
    await supabase
      .from("referral_codes")
      .update({
        email_sent_at: invitation.emailSentAt ?? now,
        email_last_sent_at: now,
      })
      .eq("id", invitation.id);
  }

  return {
    sent: result.sent,
    error: result.sent ? null : (result.error ?? "The email could not be sent."),
  };
}

/** Records that the account-ready email was sent with the sign-in link. */
export async function sendAccountReadyEmail(input: {
  email: string;
  firstName: string;
  fullName: string;
  accountId: string;
  signInLink: string;
}): Promise<boolean> {
  const attempt = () =>
    sendTemplatedEmail({
      key: "account_ready",
      to: input.email,
      name: input.firstName,
      vars: {
        full_name: input.fullName,
        account_email: input.email,
        account_id: input.accountId,
        signin_link: input.signInLink,
        date: new Date().toLocaleString("en-US"),
      },
    });

  // One retry covers a transient provider error. A failure is still recorded
  // in email_logs with the provider response.
  let result = await attempt();
  if (!result.sent) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    result = await attempt();
  }
  return result.sent;
}
