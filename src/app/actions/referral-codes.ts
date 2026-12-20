"use server";

import { revalidatePath } from "next/cache";
import { actionFail, actionOk, runAction, type ActionResult } from "@/lib/api";
import { requireAdmin } from "@/lib/services/admin-session";
import { fn_logActivity } from "@/lib/services/admin-audit";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  parseWith,
  referralInvitationSchema,
  uuidSchema,
} from "@/lib/validation/schemas";
import { requestOrigin } from "@/lib/services/origin";
import {
  buildInvitationLink,
  emailHasAccount,
  generateAccountId,
  generateReferralCode,
  getActiveInvitationForEmail,
  getReferralInvitationById,
  sendReferralInvitationEmail,
} from "@/lib/services/referral-codes";
import type { GeneratedInvitation } from "@/lib/referral";

/* -------------------------------------------------------------------------- */
/* Generate a new invitation                                                   */
/* -------------------------------------------------------------------------- */

export async function generateReferralInvitationAction(
  _prev: ActionResult<GeneratedInvitation> | null,
  formData: FormData,
): Promise<ActionResult<GeneratedInvitation>> {
  return runAction(async () => {
    const admin = await requireAdmin("users.write");

    const parsed = parseWith(referralInvitationSchema, {
      fullName: formData.get("fullName"),
      email: formData.get("email"),
      note: formData.get("note"),
    });

    if (!parsed.success) {
      return actionFail("Please correct the highlighted fields.", parsed.errors);
    }

    const { fullName, email, note } = parsed.data;
    const normalisedEmail = email.trim().toLowerCase();

    if (await emailHasAccount(normalisedEmail)) {
      return actionFail("An account already exists for this email address.", {
        email: ["An account already exists for this email address"],
      });
    }

    // Only one live invitation per email keeps the record clean: the admin
    // can revoke the old one before issuing a replacement.
    const active = await getActiveInvitationForEmail(normalisedEmail);
    if (active) {
      return actionFail(
        "This email already has an unused invitation. Revoke it first if you need to issue a new one.",
        { email: ["An unused invitation already exists for this email"] },
      );
    }

    const supabase = createAdminClient();

    // Collisions on a random code are extremely unlikely, but the insert is
    // retried a few times so a duplicate never reaches the admin as an error.
    let createdId: string | null = null;
    for (let attempt = 0; attempt < 4 && !createdId; attempt += 1) {
      const { data, error } = await supabase
        .from("referral_codes")
        .insert({
          code: generateReferralCode(),
          account_id: generateAccountId(),
          full_name: fullName,
          email: normalisedEmail,
          note: note && note.trim() ? note.trim() : null,
          created_by: admin.id,
        })
        .select("id")
        .single();

      if (data?.id) {
        createdId = data.id;
        break;
      }
      console.error("[referrals] insert attempt failed:", error?.message);
    }

    if (!createdId) {
      return actionFail(
        "We could not generate the invitation just now. Please try again.",
      );
    }

    const invitation = await getReferralInvitationById(createdId);
    if (!invitation) {
      return actionFail(
        "The invitation was created but could not be loaded. Refresh the page to see it.",
      );
    }

    const origin = await requestOrigin();
    const emailResult = await sendReferralInvitationEmail(
      invitation,
      buildInvitationLink(invitation, origin),
    );

    await fn_logActivity({
      adminId: admin.id,
      action: "referral.generate",
      entityType: "referral_codes",
      entityId: invitation.id,
      description: `Invitation ${invitation.code} generated for ${invitation.fullName} (${invitation.email})`,
      meta: { accountId: invitation.accountId, emailSent: emailResult.sent },
    });

    revalidatePath("/admin/referral-codes");
    revalidatePath("/admin");

    const data: GeneratedInvitation = {
      id: invitation.id,
      code: invitation.code,
      accountId: invitation.accountId,
      fullName: invitation.fullName,
      email: invitation.email,
      emailSent: emailResult.sent,
      emailError: emailResult.error,
    };

    return actionOk(
      emailResult.sent
        ? `Invitation generated and emailed to ${normalisedEmail}.`
        : `Invitation generated for ${normalisedEmail}, but the email could not be sent. Use “Resend email” to try again.`,
      data,
    );
  });
}

/* -------------------------------------------------------------------------- */
/* Resend the invitation email                                                 */
/* -------------------------------------------------------------------------- */

export async function resendReferralInvitationAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const admin = await requireAdmin("users.write");

    const parsed = parseWith(uuidSchema, formData.get("id"));
    if (!parsed.success) {
      return actionFail("That invitation could not be found.");
    }

    const invitation = await getReferralInvitationById(parsed.data);
    if (!invitation) return actionFail("That invitation could not be found.");
    if (invitation.usedAt) {
      return actionFail("This invitation has already been used.");
    }
    if (invitation.revokedAt) {
      return actionFail("This invitation has been revoked and cannot be sent.");
    }

    const origin = await requestOrigin();
    const emailResult = await sendReferralInvitationEmail(
      invitation,
      buildInvitationLink(invitation, origin),
    );

    await fn_logActivity({
      adminId: admin.id,
      action: "referral.resend",
      entityType: "referral_codes",
      entityId: invitation.id,
      description: `Invitation ${invitation.code} resent to ${invitation.email}`,
      meta: { emailSent: emailResult.sent },
    });

    revalidatePath("/admin/referral-codes");

    if (!emailResult.sent) {
      return actionFail(
        "The email could not be sent just now. Please try again in a moment.",
      );
    }

    return actionOk(`The invitation email has been resent to ${invitation.email}.`);
  });
}

/* -------------------------------------------------------------------------- */
/* Revoke an unused invitation                                                 */
/* -------------------------------------------------------------------------- */

export async function revokeReferralInvitationAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const admin = await requireAdmin("users.write");

    const parsed = parseWith(uuidSchema, formData.get("id"));
    if (!parsed.success) {
      return actionFail("That invitation could not be found.");
    }

    const supabase = createAdminClient();
    const { data: updated, error } = await supabase
      .from("referral_codes")
      .update({
        revoked_at: new Date().toISOString(),
        revoked_by: admin.id,
      })
      .eq("id", parsed.data)
      .is("used_at", null)
      .is("revoked_at", null)
      .select("id, code, email");

    if (error) {
      console.error("[referrals] revoke failed:", error.message);
      return actionFail("The invitation could not be revoked. Please try again.");
    }

    const row = updated?.[0];
    if (!row) {
      return actionFail(
        "This invitation has already been used or revoked, so it cannot be revoked again.",
      );
    }

    await fn_logActivity({
      adminId: admin.id,
      action: "referral.revoke",
      entityType: "referral_codes",
      entityId: String(row.id),
      description: `Invitation ${row.code} revoked (${row.email})`,
    });

    revalidatePath("/admin/referral-codes");
    revalidatePath("/admin");

    return actionOk(
      "The invitation has been revoked. Its referral code and account ID can no longer be used.",
    );
  });
}
