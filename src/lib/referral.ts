/**
 * Shared constants and helpers for the invitation-only registration flow.
 *
 * Kept free of server imports so both server actions and client components
 * can use the same wording and types.
 */

export const REFERRAL_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const REFERRAL_CODE_PREFIX = "PCE";
export const ACCOUNT_ID_PREFIX = "PCE-AC";

/** Plain-language messages for every way an invitation check can fail. */
export const REFERRAL_MESSAGES = {
  invalid:
    "We could not match those details to an invitation. Check the referral code and account ID in your invitation email, then try again.",
  used: "This invitation has already been used to create an account. Please sign in instead. If you need help, contact our client desk.",
  revoked:
    "This invitation has been withdrawn. Please contact our client desk for help.",
  emailMismatch:
    "This invitation belongs to a different email address. Use the email address that received the invitation.",
  existingAccount:
    "An account already exists for the email address on this invitation. Please sign in instead.",
  unavailable:
    "We could not verify this invitation right now. Please try again in a moment.",
} as const;

/** The verified invitation handed to the registration form. */
export interface VerifiedInvitation {
  code: string;
  accountId: string;
  email: string;
  firstName: string;
  lastName: string;
}

/** An invitation as shown in the admin console. */
export interface AdminReferralInvitation {
  id: string;
  code: string;
  accountId: string;
  fullName: string;
  email: string;
  note: string | null;
  createdAt: string;
  usedAt: string | null;
  usedBy: string | null;
  usedByEmail: string | null;
  revokedAt: string | null;
  emailSentAt: string | null;
  emailLastSentAt: string | null;
}

/** Result of generating an invitation in the admin console. */
export interface GeneratedInvitation {
  id: string;
  code: string;
  accountId: string;
  fullName: string;
  email: string;
  emailSent: boolean;
  emailError: string | null;
}

/** Splits a full name into a first name and a last name. */
export function splitFullName(fullName: string): {
  firstName: string;
  lastName: string;
} {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return { firstName: "", lastName: "" };
  if (parts.length === 1) return { firstName: parts[0]!, lastName: "" };
  return {
    firstName: parts[0]!,
    lastName: parts.slice(1).join(" "),
  };
}

/** Normalises a referral code or account ID for comparison. */
export function normalizeReferralValue(value: string): string {
  return value.trim().toUpperCase();
}
