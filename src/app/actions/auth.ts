"use server";

import { redirect } from "next/navigation";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { env } from "@/lib/env";
import { actionFail, actionOk, runAction, type ActionResult } from "@/lib/api";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  invitationLookupSchema,
  loginSchema,
  parseWith,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validation/schemas";
import { sendTemplatedEmail } from "@/lib/email/send";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateAuthLink, findExistingAccount } from "@/lib/services/auth-links";
import { appUrl, requestOrigin } from "@/lib/services/origin";
import {
  claimInvitation,
  emailHasAccount,
  lookupInvitation,
  sendAccountReadyEmail,
} from "@/lib/services/referral-codes";
import {
  REFERRAL_MESSAGES,
  splitFullName,
  type VerifiedInvitation,
} from "@/lib/referral";

/* -------------------------------------------------------------------------- */
/* Invitation lookup (Join page)                                               */
/* -------------------------------------------------------------------------- */

/**
 * Verifies a referral code and account ID pair before the registration form
 * is shown. Returns the invited name and email, read-only, so the customer
 * never types them again.
 */
export async function validateInvitationAction(
  _prev: ActionResult<VerifiedInvitation> | null,
  formData: FormData,
): Promise<ActionResult<VerifiedInvitation>> {
  return runAction(async () => {
    const parsed = parseWith(invitationLookupSchema, {
      code: formData.get("code"),
      accountId: formData.get("accountId"),
    });

    if (!parsed.success) {
      return actionFail(
        "Enter the referral code and account ID from your invitation email.",
        parsed.errors,
      );
    }

    const lookup = await lookupInvitation(parsed.data.code, parsed.data.accountId);

    if (lookup.status === "invalid") {
      return actionFail(REFERRAL_MESSAGES.invalid, {
        code: [REFERRAL_MESSAGES.invalid],
      });
    }

    if (lookup.status === "used") {
      return actionFail(REFERRAL_MESSAGES.used);
    }

    if (lookup.status === "revoked") {
      return actionFail(REFERRAL_MESSAGES.revoked);
    }

    const invitation = lookup.invitation;

    if (await emailHasAccount(invitation.email)) {
      return actionFail(REFERRAL_MESSAGES.existingAccount);
    }

    const { firstName, lastName } = splitFullName(invitation.fullName);

    return actionOk(
      "Invitation verified. Complete the form below to finish your registration.",
      {
        code: invitation.code,
        accountId: invitation.accountId,
        email: invitation.email.trim().toLowerCase(),
        firstName,
        lastName,
      },
    );
  });
}

/* -------------------------------------------------------------------------- */
/* Register                                                                    */
/* -------------------------------------------------------------------------- */

export async function registerAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult<{ emailSent: boolean }>> {
  return runAction(async () => {
    const parsed = parseWith(registerSchema, {
      firstName: formData.get("firstName"),
      lastName: formData.get("lastName"),
      email: formData.get("email"),
      phone: formData.get("phone"),
      country: formData.get("country"),
      password: formData.get("password"),
      confirmPassword: formData.get("confirmPassword"),
      referralCode: formData.get("referralCode"),
      accountId: formData.get("accountId"),
      acceptTerms: formData.get("acceptTerms") === "on",
    });

    if (!parsed.success) {
      return actionFail("Please correct the highlighted fields.", parsed.errors);
    }

    const {
      firstName,
      lastName,
      email,
      phone,
      country,
      password,
      referralCode,
      accountId,
    } = parsed.data;
    const origin = await requestOrigin();

    // The invitation is re-checked here even though the join page already
    // verified it. Nothing the browser sends is trusted on its own.
    const lookup = await lookupInvitation(referralCode, accountId);

    if (lookup.status === "invalid") {
      return actionFail(REFERRAL_MESSAGES.invalid, {
        referralCode: [REFERRAL_MESSAGES.invalid],
      });
    }
    if (lookup.status === "used") {
      return actionFail(REFERRAL_MESSAGES.used, {
        referralCode: [REFERRAL_MESSAGES.used],
      });
    }
    if (lookup.status === "revoked") {
      return actionFail(REFERRAL_MESSAGES.revoked, {
        referralCode: [REFERRAL_MESSAGES.revoked],
      });
    }

    const invitation = lookup.invitation;

    // The registration email is locked to the invitation. Even if someone
    // edits the submitted form, it has to match the invited address.
    if (invitation.email.trim().toLowerCase() !== email.trim().toLowerCase()) {
      return actionFail(REFERRAL_MESSAGES.emailMismatch, {
        email: [REFERRAL_MESSAGES.emailMismatch],
      });
    }

    if (await emailHasAccount(invitation.email)) {
      return actionFail(REFERRAL_MESSAGES.existingAccount, {
        email: [REFERRAL_MESSAGES.existingAccount],
      });
    }

    const admin = createAdminClient();

    // The invited person already proved control of this address by opening
    // the invitation email and the secret code pair it contains, so the
    // address is confirmed at creation. No second verification step is needed.
    const { data: created, error } = await admin.auth.admin.createUser({
      email: invitation.email.trim().toLowerCase(),
      password,
      email_confirm: true,
      user_metadata: {
        first_name: firstName,
        last_name: lastName,
        phone,
        country,
        referral_code: invitation.code,
      },
    });

    if (error || !created?.user) {
      const message = (error?.message ?? "").toLowerCase();
      if (
        message.includes("already registered") ||
        message.includes("already been registered") ||
        message.includes("duplicate")
      ) {
        return actionFail(REFERRAL_MESSAGES.existingAccount, {
          email: [REFERRAL_MESSAGES.existingAccount],
        });
      }
      console.error("[auth] user creation failed:", error?.message);
      return actionFail(
        "We could not create your account just now. Please try again in a moment.",
      );
    }

    const userId = created.user.id;

    // Atomically redeem the invitation. Only one registration can ever win.
    const claimed = await claimInvitation({
      code: invitation.code,
      accountId: invitation.accountId,
      userId,
      email: invitation.email,
    });

    if (!claimed) {
      // Roll back the account so the invited person is not left with an
      // unusable login and an invitation that no longer works.
      await admin.auth.admin.deleteUser(userId).catch(() => undefined);

      const after = await lookupInvitation(referralCode, accountId);
      if (after.status === "used") {
        return actionFail(REFERRAL_MESSAGES.used, {
          referralCode: [REFERRAL_MESSAGES.used],
        });
      }
      return actionFail(REFERRAL_MESSAGES.unavailable, {
        referralCode: [REFERRAL_MESSAGES.unavailable],
      });
    }

    // The trigger created the profile as pending verification; the email is
    // confirmed, so the account can be active straight away.
    await admin
      .from("profiles")
      .update({ status: "active", updated_at: new Date().toISOString() })
      .eq("id", userId)
      .eq("status", "pending_verification");

    const fullName = `${firstName} ${lastName}`.trim();
    const signInLink = await appUrl("/login");

    const sent = await sendAccountReadyEmail({
      email: invitation.email.trim().toLowerCase(),
      firstName,
      fullName,
      accountId: invitation.accountId,
      signInLink,
    });

    if (!sent) {
      console.error("[auth] account-ready email failed for", invitation.email);
    }

    const customerEmail = invitation.email.trim().toLowerCase();

    return actionOk(
      sent
        ? `Your account has been created. A confirmation email has been sent to ${customerEmail}. Sign in with your email address and the password you chose to complete your account setup.`
        : `Your account has been created. Sign in with your email address and the password you chose to complete your account setup.`,
      { emailSent: sent },
    );
  });
}

/* -------------------------------------------------------------------------- */
/* Login                                                                       */
/* -------------------------------------------------------------------------- */

export async function loginAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const parsed = parseWith(loginSchema, {
      email: formData.get("email"),
      password: formData.get("password"),
    });

    if (!parsed.success) {
      return actionFail("Please correct the highlighted fields.", parsed.errors);
    }

    const supabase = await createClient();
    const { data: signIn, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error) {
      const message = error.message.toLowerCase();
      if (message.includes("invalid login")) {
        return actionFail("That email and password combination is not correct.");
      }
      if (message.includes("email not confirmed")) {
        return actionFail(
          "Please verify your email address before signing in.",
        );
      }
      if (message.includes("banned")) {
        return actionFail(
          "This account has been deactivated. Please contact our client desk if you believe this is a mistake.",
        );
      }
      return actionFail(error.message);
    }

    // A deactivated or closed account must not reach the dashboard even when
    // the authentication layer still accepts the password.
    const signedInUser = signIn.user;
    if (signedInUser) {
      const admin = createAdminClient();
      const { data: profile } = await admin
        .from("profiles")
        .select("status")
        .eq("id", signedInUser.id)
        .maybeSingle();

      if (profile?.status === "suspended" || profile?.status === "closed") {
        await supabase.auth.signOut();
        return actionFail(
          profile.status === "suspended"
            ? "This account has been deactivated. Please contact our client desk if you believe this is a mistake."
            : "This account has been closed. Please contact our client desk if you need help with it.",
        );
      }
    }

    redirect("/dashboard");
  });
}

/* -------------------------------------------------------------------------- */
/* Logout                                                                      */
/* -------------------------------------------------------------------------- */

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

/* -------------------------------------------------------------------------- */
/* Email verification                                                          */
/* -------------------------------------------------------------------------- */

export async function resendVerificationAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const email = String(formData.get("email") ?? "").trim();
    if (!email) return actionFail("Enter your email address.");

    const origin = await requestOrigin();

    // Only an address that already has an account gets a link. The lookup
    // happens first because minting a magic link for an unknown address would
    // silently create the account.
    const account = await findExistingAccount(email);

    if (account && !account.isEmailVerified) {
      // The address already has an account, so the token must be a magic link —
      // a signup link for an existing address is rejected as a duplicate.
      const link = await generateAuthLink("magiclink", email, {
        next: "/onboarding",
      });

      if (link) {
        await sendTemplatedEmail({
          key: "email_verification",
          to: email,
          vars: {
            verify_link: `${origin}${link.path}`,
            date: new Date().toLocaleString("en-US"),
          },
        });
      } else {
        console.error("[auth] verification email could not be prepared");
      }
    }

    // The response is identical whether or not an account exists, so the form
    // cannot be used to discover registered addresses.
    return actionOk("If that address needs verification, a new link is on its way.");
  });
}

/* -------------------------------------------------------------------------- */
/* Password recovery                                                           */
/* -------------------------------------------------------------------------- */

export async function forgotPasswordAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const parsed = parseWith(forgotPasswordSchema, {
      email: formData.get("email"),
    });

    if (!parsed.success) {
      return actionFail("Please enter a valid email address.", parsed.errors);
    }

    const email = parsed.data.email;
    const account = await findExistingAccount(email);

    // The customer is told plainly whether the address is on file. A vague
    // "if an account exists" message leaves someone who is genuinely waiting
    // for a link with no idea what went wrong, and it is not a message this
    // platform should be sending.
    if (!account) {
      return actionFail(
        "We could not find an account with that address. Please check the spelling. Joining is by referral invitation only — if you have an invitation, use the Join page. If you need help, contact our client desk.",
      );
    }

    const origin = await requestOrigin();
    const link = await generateAuthLink("recovery", email);

    if (!link) {
      console.error("[auth] recovery link could not be generated");
      return actionFail(
        "We could not prepare a reset link just now. Please try again in a few minutes.",
      );
    }

    const result = await sendTemplatedEmail({
      key: "password_reset",
      to: email,
      userId: account.id,
      vars: {
        reset_link: `${origin}${link.path}`,
        date: new Date().toLocaleString("en-US"),
      },
    });

    if (!result.sent) {
      console.error("[auth] password reset email failed:", result.error);
      return actionFail(
        "We could not send the reset email just now. Please try again in a few minutes.",
      );
    }

    return actionOk(
      `A reset link is on its way to ${email}. It can be used once and expires shortly.`,
    );
  });
}

export async function resetPasswordAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const parsed = parseWith(resetPasswordSchema, {
      password: formData.get("password"),
      confirmPassword: formData.get("confirmPassword"),
      confirmChange: formData.get("confirmChange") === "on",
    });

    if (!parsed.success) {
      return actionFail("Please correct the highlighted fields.", parsed.errors);
    }

    const tokenHash = String(formData.get("token_hash") ?? "").trim();
    if (!tokenHash) {
      return actionFail(
        "This reset link is missing its security token. Please request a new one.",
      );
    }

    // The recovery token is exchanged for a short-lived session with the
    // anonymous client, then the password is written through the service
    // role. No session cookie is issued, so the customer must sign in with
    // their new password.
    const anon = createSupabaseClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data, error: verifyError } = await anon.auth.verifyOtp({
      type: "recovery",
      token_hash: tokenHash,
    });

    if (verifyError || !data.user) {
      return actionFail(
        "That reset link is invalid or has expired. Please request a new one.",
      );
    }

    const admin = createAdminClient();
    const { error } = await admin.auth.admin.updateUserById(data.user.id, {
      password: parsed.data.password,
    });

    if (error) return actionFail(error.message);

    await sendTemplatedEmail({
      key: "password_changed",
      to: data.user.email ?? "",
      userId: data.user.id,
      vars: {
        settings_link: await appUrl("/dashboard/settings"),
        date: new Date().toLocaleString("en-US"),
      },
    });

    return actionOk("Your password has been updated. You can sign in now.");
  });
}

/* -------------------------------------------------------------------------- */
/* Change password (signed in)                                                 */
/* -------------------------------------------------------------------------- */

export async function changePasswordAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const parsed = parseWith(changePasswordSchema, {
      currentPassword: formData.get("currentPassword"),
      password: formData.get("password"),
      confirmPassword: formData.get("confirmPassword"),
    });

    if (!parsed.success) {
      return actionFail("Please correct the highlighted fields.", parsed.errors);
    }

    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return actionFail("You need to sign in to continue.");

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user.email ?? "",
      password: parsed.data.currentPassword,
    });

    if (signInError) {
      return actionFail("Your current password is not correct.", {
        currentPassword: ["Your current password is not correct"],
      });
    }

    const { error } = await supabase.auth.updateUser({
      password: parsed.data.password,
    });

    if (error) return actionFail(error.message);

    await sendTemplatedEmail({
      key: "password_changed",
      to: user.email ?? "",
      userId: user.id,
      vars: {
        settings_link: await appUrl("/dashboard/settings"),
        date: new Date().toLocaleString("en-US"),
      },
    });

    return actionOk("Your password has been changed.");
  });
}
