"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/api";
import { actionFail, actionOk, runAction } from "@/lib/api";
import { parseWith } from "@/lib/validation/schemas";
import { fn_logActivity } from "@/lib/services/admin-audit";
import { sendTemplatedEmail } from "@/lib/email/send";
import { decryptSecret } from "@/lib/services/crypto";
import { env } from "@/lib/env";
import type { ActionResult } from "@/lib/api";
import { appUrl } from "@/lib/services/origin";
import { withSignedAttachments } from "@/lib/services/support-attachments";
import type { SupportMessage } from "@/lib/types";

/* -------------------------------------------------------------------------- */
/* Deposits                                                                    */
/* -------------------------------------------------------------------------- */

export async function processDepositAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const admin = await requireAdmin("deposits.process");
    const requestId = String(formData.get("requestId") ?? "");
    const decision = String(formData.get("decision") ?? "");
    const amount = Number(formData.get("amount") ?? 0);
    const note = String(formData.get("note") ?? "").trim() || null;

    if (!requestId || !decision) {
      return actionFail("The deposit request could not be identified.");
    }

    const supabase = createAdminClient();

    const { data: request } = await supabase
      .from("deposit_requests")
      .select("*")
      .eq("id", requestId)
      .maybeSingle();

    if (!request) return actionFail("That deposit request no longer exists.");

    const { data: profile } = await supabase
      .from("profiles")
      .select("email, first_name")
      .eq("id", request.user_id)
      .maybeSingle();

    const customerEmail = profile?.email ?? "";
    const firstName = profile?.first_name ?? "there";

    if (decision === "approve") {
      if (!amount || amount <= 0) {
        return actionFail("Enter the amount that was actually received.");
      }

      // A cryptocurrency session is created before the customer has paid. It
      // must never be credited until the transaction hash has been submitted.
      if (
        request.method_type === "crypto" &&
        !String(request.payment_reference ?? "").trim()
      ) {
        return actionFail(
          "This deposit session has no transaction hash yet, so the payment has not been made. Ask the customer to submit the hash first.",
        );
      }

      const { error } = await supabase.rpc("fn_process_deposit_approval", {
        p_request_id: requestId,
        p_approved_amount: amount,
        p_admin_id: admin.id,
        p_note: note,
      });

      if (error) {
        console.error("[admin] deposit approval failed:", error.message);
        return actionFail(
          error.message.replace(/^.*:\s*/, "") || "The deposit could not be approved.",
        );
      }

      await sendTemplatedEmail({
        key: "deposit_approved",
        to: customerEmail,
        userId: request.user_id,
        vars: {
          reference: request.reference,
          amount: amount.toLocaleString("en-US"),
          currency: request.currency,
          date: new Date().toLocaleString("en-US"),
          note: note ?? "",
          dashboard_link: await appUrl("/dashboard"),
          first_name: firstName,
        },
      });

      await fn_logActivity({
        adminId: admin.id,
        action: "deposit.approve",
        entityType: "deposit_requests",
        entityId: requestId,
        description: `Deposit ${request.reference} approved for ${amount}`,
        meta: { amount, note },
      });
    } else if (decision === "decline") {
      if (!note) return actionFail("Give the customer a reason for declining.");
      const { error } = await supabase.rpc("fn_process_deposit_decline", {
        p_request_id: requestId,
        p_admin_id: admin.id,
        p_note: note,
      });

      if (error) return actionFail(error.message.replace(/^.*:\s*/, ""));

      await sendTemplatedEmail({
        key: "deposit_declined",
        to: customerEmail,
        userId: request.user_id,
        vars: {
          reference: request.reference,
          amount: Number(request.amount).toLocaleString("en-US"),
          currency: request.currency,
          date: new Date().toLocaleString("en-US"),
          note: note ?? "",
          support_link: await appUrl("/dashboard/support"),
          first_name: firstName,
        },
      });

      await fn_logActivity({
        adminId: admin.id,
        action: "deposit.decline",
        entityType: "deposit_requests",
        entityId: requestId,
        description: `Deposit ${request.reference} declined`,
        meta: { note },
      });
    } else if (decision === "info") {
      const { error } = await supabase.rpc("fn_request_deposit_info", {
        p_request_id: requestId,
        p_admin_id: admin.id,
        p_note: note,
      });

      if (error) return actionFail(error.message.replace(/^.*:\s*/, ""));

      await sendTemplatedEmail({
        key: "deposit_info_requested",
        to: customerEmail,
        userId: request.user_id,
        vars: {
          reference: request.reference,
          note: note ?? "",
          deposit_link: await appUrl("/dashboard/deposit"),
          first_name: firstName,
        },
      });

      await fn_logActivity({
        adminId: admin.id,
        action: "deposit.info_requested",
        entityType: "deposit_requests",
        entityId: requestId,
        description: `More information requested for deposit ${request.reference}`,
      });
    } else {
      return actionFail("Unknown deposit decision.");
    }

    revalidatePath("/admin/deposits");
    revalidatePath("/admin");
    revalidatePath("/admin/users");

    return actionOk(
      decision === "approve"
        ? "Deposit approved and credited to the customer's available balance."
        : decision === "decline"
          ? "Deposit declined."
          : "The customer has been asked for more information.",
    );
  });
}

/* -------------------------------------------------------------------------- */
/* Gift card exchanges                                                         */
/* -------------------------------------------------------------------------- */

export async function processGiftCardAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const admin = await requireAdmin("giftcards.process");
    const requestId = String(formData.get("requestId") ?? "");
    const decision = String(formData.get("decision") ?? "");
    const approvedValue = Number(formData.get("approvedValue") ?? 0);
    const note = String(formData.get("note") ?? "").trim() || null;

    if (!requestId || !decision) {
      return actionFail("The exchange request could not be identified.");
    }

    const supabase = createAdminClient();

    const { data: request } = await supabase
      .from("gift_card_exchange_requests")
      .select("*")
      .eq("id", requestId)
      .maybeSingle();

    if (!request) return actionFail("That exchange request no longer exists.");

    const { data: profile } = await supabase
      .from("profiles")
      .select("email, first_name")
      .eq("id", request.user_id)
      .maybeSingle();

    const customerEmail = profile?.email ?? "";
    const firstName = profile?.first_name ?? "there";

    if (decision === "approve") {
      if (!approvedValue || approvedValue <= 0) {
        return actionFail("Enter the value you are approving.");
      }

      const { error } = await supabase.rpc("fn_process_giftcard_approval", {
        p_request_id: requestId,
        p_approved_value: approvedValue,
        p_admin_id: admin.id,
        p_note: note,
      });

      if (error) {
        console.error("[admin] gift card approval failed:", error.message);
        return actionFail(
          error.message.replace(/^.*:\s*/, "") ||
            "The exchange could not be approved.",
        );
      }

      await sendTemplatedEmail({
        key: "giftcard_approved",
        to: customerEmail,
        userId: request.user_id,
        vars: {
          reference: request.reference,
          amount: approvedValue.toLocaleString("en-US"),
          currency: request.currency,
          date: new Date().toLocaleString("en-US"),
          note: note ?? "",
          dashboard_link: await appUrl("/dashboard"),
          first_name: firstName,
        },
      });

      await fn_logActivity({
        adminId: admin.id,
        action: "giftcard.approve",
        entityType: "gift_card_exchange_requests",
        entityId: requestId,
        description: `Gift card exchange ${request.reference} approved for ${approvedValue}`,
        meta: { approvedValue, note },
      });
    } else if (decision === "decline") {
      if (!note) return actionFail("Give the customer a reason for declining.");
      const { error } = await supabase.rpc("fn_process_giftcard_decline", {
        p_request_id: requestId,
        p_admin_id: admin.id,
        p_note: note,
      });

      if (error) return actionFail(error.message.replace(/^.*:\s*/, ""));

      await sendTemplatedEmail({
        key: "giftcard_declined",
        to: customerEmail,
        userId: request.user_id,
        vars: {
          reference: request.reference,
          note: note ?? "",
          support_link: await appUrl("/dashboard/support"),
          first_name: firstName,
        },
      });

      await fn_logActivity({
        adminId: admin.id,
        action: "giftcard.decline",
        entityType: "gift_card_exchange_requests",
        entityId: requestId,
        description: `Gift card exchange ${request.reference} declined`,
      });
    } else if (decision === "info") {
      const { error } = await supabase.rpc("fn_request_giftcard_info", {
        p_request_id: requestId,
        p_admin_id: admin.id,
        p_note: note,
      });

      if (error) return actionFail(error.message.replace(/^.*:\s*/, ""));

      await sendTemplatedEmail({
        key: "giftcard_info_requested",
        to: customerEmail,
        userId: request.user_id,
        vars: {
          reference: request.reference,
          note: note ?? "",
          giftcard_link: await appUrl("/dashboard/gift-cards"),
          first_name: firstName,
        },
      });

      await fn_logActivity({
        adminId: admin.id,
        action: "giftcard.info_requested",
        entityType: "gift_card_exchange_requests",
        entityId: requestId,
        description: `More information requested for exchange ${request.reference}`,
      });
    } else {
      return actionFail("Unknown exchange decision.");
    }

    revalidatePath("/admin/gift-cards");
    revalidatePath("/admin");

    return actionOk(
      decision === "approve"
        ? "Exchange approved and credited to the customer's available balance."
        : decision === "decline"
          ? "Exchange declined."
          : "The customer has been asked for more information.",
    );
  });
}

/* -------------------------------------------------------------------------- */
/* Withdrawals                                                                 */
/* -------------------------------------------------------------------------- */

export async function processWithdrawalAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const admin = await requireAdmin("withdrawals.process");
    const requestId = String(formData.get("requestId") ?? "");
    const decision = String(formData.get("decision") ?? "");
    const paymentReference = String(formData.get("paymentReference") ?? "").trim() || null;
    const note = String(formData.get("note") ?? "").trim() || null;

    if (!requestId || !decision) {
      return actionFail("The withdrawal request could not be identified.");
    }

    const supabase = createAdminClient();

    const { data: request } = await supabase
      .from("withdrawal_requests")
      .select("*")
      .eq("id", requestId)
      .maybeSingle();

    if (!request) return actionFail("That withdrawal request no longer exists.");

    const { data: profile } = await supabase
      .from("profiles")
      .select("email, first_name")
      .eq("id", request.user_id)
      .maybeSingle();

    const customerEmail = profile?.email ?? "";
    const firstName = profile?.first_name ?? "there";
    const { data: method } = await supabase
      .from("withdrawal_methods")
      .select("name")
      .eq("id", request.withdrawal_method_id)
      .maybeSingle();

    const methodName = method?.name ?? "Withdrawal";

    if (decision === "approve") {
      const { error } = await supabase.rpc("fn_process_withdrawal_approval", {
        p_request_id: requestId,
        p_admin_id: admin.id,
        p_note: note,
      });

      if (error) return actionFail(error.message.replace(/^.*:\s*/, ""));

      await sendTemplatedEmail({
        key: "withdrawal_approved",
        to: customerEmail,
        userId: request.user_id,
        vars: {
          reference: request.reference,
          amount: Number(request.net_amount).toLocaleString("en-US"),
          currency: request.currency,
          method: methodName,
          date: new Date().toLocaleString("en-US"),
          withdrawal_link: await appUrl("/dashboard/withdraw"),
          first_name: firstName,
        },
      });

      await fn_logActivity({
        adminId: admin.id,
        action: "withdrawal.approve",
        entityType: "withdrawal_requests",
        entityId: requestId,
        description: `Withdrawal ${request.reference} approved`,
        meta: { note },
      });
    } else if (decision === "processing") {
      await supabase
        .from("withdrawal_requests")
        .update({
          status: "processing",
          admin_notes: note,
          processed_by: admin.id,
          processed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", requestId);

      await sendTemplatedEmail({
        key: "withdrawal_processing",
        to: customerEmail,
        userId: request.user_id,
        vars: {
          reference: request.reference,
          amount: Number(request.net_amount).toLocaleString("en-US"),
          currency: request.currency,
          method: methodName,
          withdrawal_link: await appUrl("/dashboard/withdraw"),
          first_name: firstName,
        },
      });

      await fn_logActivity({
        adminId: admin.id,
        action: "withdrawal.processing",
        entityType: "withdrawal_requests",
        entityId: requestId,
        description: `Withdrawal ${request.reference} marked as processing`,
      });
    } else if (decision === "paid") {
      if (!paymentReference) {
        return actionFail(
          "Record the payment reference before marking this withdrawal as paid.",
        );
      }

      const { error } = await supabase.rpc("fn_mark_withdrawal_paid", {
        p_request_id: requestId,
        p_payment_reference: paymentReference,
        p_admin_id: admin.id,
        p_note: note,
      });

      if (error) {
        console.error("[admin] withdrawal paid failed:", error.message);
        return actionFail(
          error.message.replace(/^.*:\s*/, "") ||
            "The withdrawal could not be marked as paid.",
        );
      }

      await sendTemplatedEmail({
        key: "withdrawal_paid",
        to: customerEmail,
        userId: request.user_id,
        vars: {
          reference: request.reference,
          amount: Number(request.net_amount).toLocaleString("en-US"),
          currency: request.currency,
          method: methodName,
          payment_reference: paymentReference,
          date: new Date().toLocaleString("en-US"),
          transactions_link: await appUrl("/dashboard/transactions"),
          first_name: firstName,
        },
      });

      await fn_logActivity({
        adminId: admin.id,
        action: "withdrawal.paid",
        entityType: "withdrawal_requests",
        entityId: requestId,
        description: `Withdrawal ${request.reference} marked as paid`,
        meta: { paymentReference },
      });
    } else if (decision === "info") {
      if (!note) {
        return actionFail("Tell the customer what information you need.");
      }

      const { error } = await supabase
        .from("withdrawal_requests")
        .update({
          status: "info_requested",
          admin_notes: note,
          processed_by: admin.id,
          processed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", requestId);

      if (error) return actionFail(error.message.replace(/^.*:\s*/, ""));

      await sendTemplatedEmail({
        key: "withdrawal_info_requested",
        to: customerEmail,
        userId: request.user_id,
        vars: {
          reference: request.reference,
          note,
          withdrawal_link: await appUrl("/dashboard/withdraw"),
          first_name: firstName,
        },
      });

      await fn_logActivity({
        adminId: admin.id,
        action: "withdrawal.info_requested",
        entityType: "withdrawal_requests",
        entityId: requestId,
        description: `More information requested for withdrawal ${request.reference}`,
      });
    } else if (decision === "decline") {
      if (!note) return actionFail("Give the customer a reason for declining.");
      const { error } = await supabase.rpc("fn_process_withdrawal_decline", {
        p_request_id: requestId,
        p_admin_id: admin.id,
        p_note: note,
      });

      if (error) return actionFail(error.message.replace(/^.*:\s*/, ""));

      await sendTemplatedEmail({
        key: "withdrawal_declined",
        to: customerEmail,
        userId: request.user_id,
        vars: {
          reference: request.reference,
          note: note ?? "",
          support_link: await appUrl("/dashboard/support"),
          first_name: firstName,
        },
      });

      await fn_logActivity({
        adminId: admin.id,
        action: "withdrawal.decline",
        entityType: "withdrawal_requests",
        entityId: requestId,
        description: `Withdrawal ${request.reference} declined and funds released`,
      });
    } else {
      return actionFail("Unknown withdrawal decision.");
    }

    revalidatePath("/admin/withdrawals");
    revalidatePath("/admin");

    return actionOk(
      decision === "approve"
        ? "Withdrawal approved."
        : decision === "processing"
          ? "Withdrawal marked as processing."
          : decision === "paid"
            ? "Withdrawal marked as paid and settled from the reserved balance."
            : decision === "info"
              ? "The customer has been asked for more information."
              : "Withdrawal declined and the reserved amount returned to the customer.",
    );
  });
}

/* -------------------------------------------------------------------------- */
/* Investments                                                                 */
/* -------------------------------------------------------------------------- */

export async function processInvestmentAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const admin = await requireAdmin("investments.process");
    const investmentId = String(formData.get("investmentId") ?? "");
    const decision = String(formData.get("decision") ?? "");
    const note = String(formData.get("note") ?? "").trim() || null;

    if (!investmentId || !decision) {
      return actionFail("The investment could not be identified.");
    }

    const supabase = createAdminClient();

    const { data: investment } = await supabase
      .from("investments")
      .select("*")
      .eq("id", investmentId)
      .maybeSingle();

    if (!investment) return actionFail("That investment no longer exists.");

    const { data: profile } = await supabase
      .from("profiles")
      .select("email, first_name")
      .eq("id", investment.user_id)
      .maybeSingle();

    const customerEmail = profile?.email ?? "";
    const firstName = profile?.first_name ?? "there";
    const { data: plan } = await supabase
      .from("investment_plans")
      .select("name")
      .eq("id", investment.plan_id)
      .maybeSingle();
    const planName = plan?.name ?? "your plan";

    const reference = investment.reference;

    if (decision === "activate") {
      const { error } = await supabase.rpc("fn_activate_investment", {
        p_investment_id: investmentId,
        p_admin_id: admin.id,
      });

      if (error) return actionFail(error.message.replace(/^.*:\s*/, ""));

      await sendTemplatedEmail({
        key: "investment_activated",
        to: customerEmail,
        userId: investment.user_id,
        vars: {
          reference,
          plan_name: planName,
          amount: Number(investment.amount).toLocaleString("en-US"),
          currency: investment.currency,
          maturity: new Date(
            investment.expected_maturity_date,
          ).toLocaleDateString("en-US"),
          investment_link: await appUrl(`/dashboard/investments/${investmentId}`),
          first_name: firstName,
        },
      });
    } else if (decision === "mature") {
      const { error } = await supabase.rpc("fn_mature_investment", {
        p_investment_id: investmentId,
        p_admin_id: admin.id,
      });

      if (error) return actionFail(error.message.replace(/^.*:\s*/, ""));

      const { data: fresh } = await supabase
        .from("investments")
        .select("realized_return_amount")
        .eq("id", investmentId)
        .maybeSingle();

      await sendTemplatedEmail({
        key: "investment_matured",
        to: customerEmail,
        userId: investment.user_id,
        vars: {
          reference,
          amount: Number(investment.amount).toLocaleString("en-US"),
          return: Number(fresh?.realized_return_amount ?? 0).toLocaleString("en-US"),
          currency: investment.currency,
          date: new Date().toLocaleString("en-US"),
          investment_link: await appUrl(`/dashboard/investments/${investmentId}`),
          first_name: firstName,
        },
      });
    } else if (decision === "settle") {
      const { error } = await supabase.rpc("fn_settle_investment", {
        p_investment_id: investmentId,
        p_admin_id: admin.id,
      });

      if (error) {
        console.error("[admin] settlement failed:", error.message);
        return actionFail(
          error.message.replace(/^.*:\s*/, "") ||
            "The investment could not be settled.",
        );
      }

      const { data: fresh } = await supabase
        .from("investments")
        .select("realized_return_amount")
        .eq("id", investmentId)
        .maybeSingle();

      await sendTemplatedEmail({
        key: "investment_completed",
        to: customerEmail,
        userId: investment.user_id,
        vars: {
          reference,
          amount: Number(investment.amount).toLocaleString("en-US"),
          return: Number(fresh?.realized_return_amount ?? 0).toLocaleString("en-US"),
          currency: investment.currency,
          date: new Date().toLocaleString("en-US"),
          transactions_link: await appUrl("/dashboard/transactions"),
          first_name: firstName,
        },
      });
    } else if (decision === "cancel") {
      const { error } = await supabase.rpc("fn_cancel_investment", {
        p_investment_id: investmentId,
        p_admin_id: admin.id,
        p_reason: note,
      });

      if (error) return actionFail(error.message.replace(/^.*:\s*/, ""));

      await sendTemplatedEmail({
        key: "investment_updated",
        to: customerEmail,
        userId: investment.user_id,
        vars: {
          reference,
          note: note ?? "This investment was cancelled.",
          investment_link: await appUrl(`/dashboard/investments/${investmentId}`),
          first_name: firstName,
        },
      });
    } else {
      return actionFail("Unknown investment decision.");
    }

    await fn_logActivity({
      adminId: admin.id,
      action: `investment.${decision}`,
      entityType: "investments",
      entityId: investmentId,
      description: `Investment ${reference} — ${decision}`,
      meta: { note },
    });

    revalidatePath("/admin/investments");
    revalidatePath("/admin");

    return actionOk(
      decision === "activate"
        ? "Investment activated."
        : decision === "mature"
          ? "Investment marked as matured and is ready for settlement."
          : decision === "settle"
            ? "Investment settled — principal and return credited to the customer."
            : "Investment cancelled and the principal returned.",
    );
  });
}

/* -------------------------------------------------------------------------- */
/* Balance adjustment                                                          */
/* -------------------------------------------------------------------------- */

export async function adjustBalanceAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const admin = await requireAdmin("users.write");

    const userId = String(formData.get("userId") ?? "");
    const direction = String(formData.get("direction") ?? "");
    const amount = Number(formData.get("amount") ?? 0);
    const type = String(formData.get("type") ?? "adjustment");
    const reason = String(formData.get("reason") ?? "").trim();
    const reference = String(formData.get("reference") ?? "").trim() || null;

    if (!userId || !direction || !amount || !reason) {
      return actionFail("A user, direction, amount and reason are all required.");
    }

    const supabase = createAdminClient();

    const { error } = await supabase.rpc("fn_admin_adjust_balance", {
      p_user_id: userId,
      p_direction: direction,
      p_amount: amount,
      p_type: type,
      p_reason: reason,
      p_reference: reference,
      p_admin_id: admin.id,
    });

    if (error) {
      console.error("[admin] adjustment failed:", error.message);
      return actionFail(
        error.message.replace(/^.*:\s*/, "") ||
          "The adjustment could not be applied.",
      );
    }

    revalidatePath(`/admin/users/${userId}`);
    revalidatePath("/admin/users");

    return actionOk(
      "The adjustment has been applied and recorded in the transaction ledger.",
    );
  });
}

/* -------------------------------------------------------------------------- */
/* User status                                                                 */
/* -------------------------------------------------------------------------- */

export async function updateUserStatusAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const admin = await requireAdmin("users.suspend");
    const userId = String(formData.get("userId") ?? "");
    const status = String(formData.get("status") ?? "");
    const reason = String(formData.get("reason") ?? "").trim() || null;

    if (!userId || !status) {
      return actionFail("The user and status are required.");
    }
    if (!["active", "suspended", "closed"].includes(status)) {
      return actionFail("Choose a valid account status.");
    }

    const supabase = createAdminClient();

    const { error } = await supabase
      .from("profiles")
      .update({
        status,
        suspended_reason: status === "suspended" ? reason : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId);

    if (error) return actionFail("The account status could not be updated.");

    // Blocked accounts are also banned at the authentication layer, so a new
    // password sign-in cannot be used to get back in.
    const blocked = status === "suspended" || status === "closed";
    const { error: authError } = await supabase.auth.admin.updateUserById(
      userId,
      { ban_duration: blocked ? "876000h" : "none" },
    );
    if (authError) {
      // The sign-in form also refuses suspended and closed profiles, so access
      // stays closed even if the authentication ban could not be written.
      console.error("[admin] sign-in block update failed:", authError.message);
    }

    await fn_logActivity({
      adminId: admin.id,
      action: `user.status.${status}`,
      entityType: "profiles",
      entityId: userId,
      description: `Account status set to ${status}`,
      meta: { reason },
    });

    revalidatePath(`/admin/users/${userId}`);
    revalidatePath("/admin/users");

    return actionOk(
      status === "suspended"
        ? "The account has been deactivated. The user can no longer sign in."
        : status === "closed"
          ? "The account has been closed. The user can no longer sign in."
          : "The account has been reactivated. The user can sign in again.",
    );
  });
}

/* -------------------------------------------------------------------------- */
/* Deactivate or permanently delete a user account                            */
/* -------------------------------------------------------------------------- */

export async function deactivateUserAccountAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const admin = await requireAdmin("users.suspend");
    const userId = String(formData.get("userId") ?? "").trim();
    const reason =
      String(formData.get("reason") ?? "").trim() ||
      "Deactivated by an administrator.";

    if (!userId) return actionFail("The account could not be identified.");

    const supabase = createAdminClient();
    const { data: profile } = await supabase
      .from("profiles")
      .select("id, email")
      .eq("id", userId)
      .maybeSingle();

    if (!profile) return actionFail("That account no longer exists.");

    const { error } = await supabase
      .from("profiles")
      .update({
        status: "suspended",
        suspended_reason: reason,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId);

    if (error) {
      console.error("[admin] deactivation failed:", error.message);
      return actionFail("The account could not be deactivated. Please try again.");
    }

    const { error: authError } = await supabase.auth.admin.updateUserById(
      userId,
      { ban_duration: "876000h" },
    );
    if (authError) {
      console.error("[admin] sign-in block update failed:", authError.message);
    }

    await fn_logActivity({
      adminId: admin.id,
      action: "user.deactivate",
      entityType: "profiles",
      entityId: userId,
      description: `Account deactivated (${profile.email})`,
      meta: { reason },
    });

    revalidatePath(`/admin/users/${userId}`);
    revalidatePath("/admin/users");

    return actionOk(
      "The account has been deactivated. The user can no longer sign in until the account is reactivated.",
    );
  });
}

export async function deleteUserAccountAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const admin = await requireAdmin("users.write");
    const userId = String(formData.get("userId") ?? "").trim();
    const confirmEmail = String(formData.get("confirmEmail") ?? "")
      .trim()
      .toLowerCase();

    if (!userId) return actionFail("The account could not be identified.");

    const supabase = createAdminClient();
    const { data: profile } = await supabase
      .from("profiles")
      .select("id, email")
      .eq("id", userId)
      .maybeSingle();

    if (!profile) return actionFail("That account no longer exists.");

    const accountEmail = String(profile.email ?? "").trim().toLowerCase();
    if (!accountEmail || confirmEmail !== accountEmail) {
      return actionFail(
        "Enter the account email address exactly to confirm the deletion.",
        { confirmEmail: ["The email address does not match this account"] },
      );
    }

    // Removing the auth record cascades to the profile and to every table
    // that belongs to the customer, so no partial record is left behind.
    const { error: authError } = await supabase.auth.admin.deleteUser(userId);

    if (authError) {
      const message = (authError.message ?? "").toLowerCase();
      if (!message.includes("not found")) {
        console.error("[admin] user deletion failed:", authError.message);
        return actionFail(
          "The account could not be deleted just now. Please try again in a moment.",
        );
      }
    }

    // The profile normally disappears with the auth record. Deleting it
    // explicitly covers the case where the auth record was already missing.
    const { error: profileError } = await supabase
      .from("profiles")
      .delete()
      .eq("id", userId);

    if (profileError) {
      console.error("[admin] profile deletion failed:", profileError.message);
      return actionFail(
        "The sign-in record was removed, but the profile could not be deleted. Please try again.",
      );
    }

    await fn_logActivity({
      adminId: admin.id,
      action: "user.delete",
      entityType: "profiles",
      entityId: userId,
      description: `Account permanently deleted (${accountEmail})`,
      meta: { email: accountEmail },
    });

    revalidatePath("/admin/users");
    revalidatePath("/admin");

    return actionOk(
      `The account ${accountEmail} has been permanently deleted. The address can now receive a new invitation.`,
    );
  });
}

/* -------------------------------------------------------------------------- */
/* Support                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * Tickets that are waiting for an administrator: the customer has sent a
 * message the desk has not read yet, and the ticket has not been resolved or
 * closed.
 *
 * The sidebar badge and the dashboard tile both call this helper, so the two
 * numbers can never disagree.
 */
export async function countSupportTicketsAwaitingAdmin(): Promise<number> {
  await requireAdmin();

  const supabase = createAdminClient();

  const { count } = await supabase
    .from("support_tickets")
    .select("id", { count: "exact", head: true })
    .gt("unread_admin", 0)
    .not("status", "in", "(\"resolved\",\"closed\")");

  return count ?? 0;
}

/**
 * Record that the support desk has read the customer's messages.
 *
 * This runs from the ticket page (not while it renders), because it writes to
 * the database and the page itself must stay a pure read.
 */
export async function adminMarkTicketReadAction(
  ticketId: string,
): Promise<ActionResult> {
  return runAction(async () => {
    await requireAdmin();

    if (!ticketId) return actionFail("That ticket could not be identified.");

    const supabase = createAdminClient();
    const now = new Date().toISOString();

    const { data: updated, error } = await supabase
      .from("support_messages")
      .update({ read_by_admin_at: now })
      .eq("ticket_id", ticketId)
      .eq("sender_type", "user")
      .is("read_by_admin_at", null)
      .select("id");

    if (error) {
      console.error("[admin] mark read failed:", error.message);
      return actionFail("The conversation could not be marked as read.");
    }

    await supabase
      .from("support_tickets")
      .update({ unread_admin: 0, updated_at: now })
      .eq("id", ticketId);

    revalidatePath(`/admin/support/${ticketId}`);
    revalidatePath("/admin/support");

    return actionOk("Conversation marked as read.", updated?.length ?? 0);
  });
}

/** Load the full conversation for polling in the admin ticket view. */
export async function adminFetchTicketMessagesAction(
  ticketId: string,
): Promise<ActionResult<SupportMessage[]>> {
  return runAction(async () => {
    await requireAdmin();
    const supabase = createAdminClient();

    const { data } = await supabase
      .from("support_messages")
      .select("*")
      .eq("ticket_id", ticketId)
      .order("created_at", { ascending: true });

    const messages = await withSignedAttachments(
      (data ?? []) as SupportMessage[],
    );

    return actionOk("Messages loaded.", messages);
  });
}

export async function adminReplyAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const admin = await requireAdmin("support.reply");
    const ticketId = String(formData.get("ticketId") ?? "");
    const body = String(formData.get("body") ?? "").trim();
    const internal = formData.get("internal") === "on";

    if (!ticketId || !body) {
      return actionFail("Write a message before sending.");
    }

    const supabase = createAdminClient();

    const { data: ticket } = await supabase
      .from("support_tickets")
      .select("*")
      .eq("id", ticketId)
      .maybeSingle();

    if (!ticket) return actionFail("That ticket no longer exists.");

    const { error } = await supabase.from("support_messages").insert({
      ticket_id: ticketId,
      sender_id: admin.id,
      sender_type: "admin",
      sender_name: admin.full_name,
      body,
      is_internal_note: internal,
      read_by_admin_at: new Date().toISOString(),
    });

    if (error) {
      console.error("[admin] reply failed:", error.message);
      return actionFail("Your reply could not be sent.");
    }

    await supabase
      .from("support_tickets")
      .update({
        status: internal ? ticket.status : "awaiting_user",
        last_reply_at: new Date().toISOString(),
        last_reply_by: "admin",
        unread_user: internal ? ticket.unread_user : (ticket.unread_user ?? 0) + 1,
        assigned_to: ticket.assigned_to ?? admin.id,
        updated_at: new Date().toISOString(),
      })
      .eq("id", ticketId);

    if (!internal && ticket.user_id) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("email, first_name")
        .eq("id", ticket.user_id)
        .maybeSingle();

      // The customer is notified inside the platform straight away. The email
      // is only sent by the scheduled reminder job if the reply has still not
      // been read one hour later — see /api/cron/support-reminders.
      if (profile?.email) {
        await supabase.from("notifications").insert({
          user_id: ticket.user_id,
          type: "support",
          title: `New reply on ticket ${ticket.reference}`,
          body: body.slice(0, 240),
          link: `/dashboard/support/${ticketId}`,
          meta: { ticket_id: ticketId, reference: ticket.reference },
        });
      }
    }

    await fn_logActivity({
      adminId: admin.id,
      action: internal ? "support.internal_note" : "support.reply",
      entityType: "support_tickets",
      entityId: ticketId,
      description: `${internal ? "Internal note on" : "Reply to"} ticket ${ticket.reference}`,
    });

    revalidatePath(`/admin/support/${ticketId}`);
    revalidatePath("/admin/support");

    return actionOk(
      internal
        ? "Internal note saved. It is not visible to the customer."
        : "Your reply has been sent and the customer has been notified.",
    );
  });
}

export async function updateTicketStatusAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const admin = await requireAdmin("support.reply");
    const ticketId = String(formData.get("ticketId") ?? "");
    const status = String(formData.get("status") ?? "");
    const priority = String(formData.get("priority") ?? "");

    if (!ticketId) return actionFail("That ticket could not be identified.");

    const supabase = createAdminClient();

    const { data: ticket } = await supabase
      .from("support_tickets")
      .select("*")
      .eq("id", ticketId)
      .maybeSingle();

    if (!ticket) return actionFail("That ticket no longer exists.");

    const update: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
      assigned_to: ticket.assigned_to ?? admin.id,
    };

    if (status) {
      update.status = status;
      if (status === "resolved") update.resolved_at = new Date().toISOString();
      if (status === "closed") update.closed_at = new Date().toISOString();
      if (status === "open") {
        update.resolved_at = null;
        update.closed_at = null;
      }
    }
    if (priority) update.priority = priority;

    const { error } = await supabase
      .from("support_tickets")
      .update(update)
      .eq("id", ticketId);

    if (error) return actionFail("The ticket could not be updated.");

    if (status === "resolved" && ticket.user_id) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("email")
        .eq("id", ticket.user_id)
        .maybeSingle();

      if (profile?.email) {
        await sendTemplatedEmail({
          key: "support_resolved",
          to: profile.email,
          userId: ticket.user_id,
          ticketId,
          vars: {
            reference: ticket.reference,
            ticket_link: await appUrl(`/dashboard/support/${ticketId}`),
          },
        });
      }
    }

    await fn_logActivity({
      adminId: admin.id,
      action: "support.status",
      entityType: "support_tickets",
      entityId: ticketId,
      description: `Ticket ${ticket.reference} updated`,
      meta: { status, priority },
    });

    revalidatePath(`/admin/support/${ticketId}`);
    revalidatePath("/admin/support");

    return actionOk("The ticket has been updated.");
  });
}

/* -------------------------------------------------------------------------- */
/* Generic content CRUD                                                        */
/* -------------------------------------------------------------------------- */

const WRITABLE_TABLES = [
  "services",
  "testimonials",
  "faqs",
  "legal_pages",
  "announcements",
  "investment_plans",
  "market_assets",
  "gift_card_brands",
  "withdrawal_methods",
  "deposit_methods",
  "fee_settings",
  "currencies",
  "email_templates",
  "website_content",
] as const;

export async function saveContentAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const admin = await requireAdmin("content.write");
    const table = String(formData.get("table") ?? "");
    const id = String(formData.get("id") ?? "");
    const mode = String(formData.get("mode") ?? "create");

    if (!WRITABLE_TABLES.includes(table as (typeof WRITABLE_TABLES)[number])) {
      return actionFail("That record type cannot be edited here.");
    }

    const supabase = createAdminClient();

    const payload: Record<string, unknown> = {};
    for (const [key, value] of formData.entries()) {
      if (["table", "id", "mode"].includes(key)) continue;
      if (key.endsWith("__json")) {
        const jsonKey = key.slice(0, -6);
        try {
          payload[jsonKey] = JSON.parse(String(value));
        } catch {
          payload[jsonKey] = value;
        }
        continue;
      }
      if (key.endsWith("__bool")) {
        payload[key.slice(0, -6)] = value === "on" || value === "true";
        continue;
      }
      if (value === "") continue;
      payload[key] = value;
    }

    if (mode === "delete") {
      if (!id) return actionFail("The record could not be identified.");
      const { error } = await supabase.from(table).delete().eq("id", id);
      if (error) return actionFail(error.message.replace(/^.*:\s*/, ""));

      await fn_logActivity({
        adminId: admin.id,
        action: `${table}.delete`,
        entityType: table,
        entityId: id,
        description: `Deleted a record from ${table}`,
      });

      revalidatePath("/admin/content");
      revalidatePath("/admin/settings");
      revalidatePath("/admin/plans");

      return actionOk("The record has been deleted.");
    }

    if (mode === "update") {
      if (!id) return actionFail("The record could not be identified.");
      const { error } = await supabase.from(table).update(payload).eq("id", id);
      if (error) return actionFail(error.message.replace(/^.*:\s*/, ""));

      await fn_logActivity({
        adminId: admin.id,
        action: `${table}.update`,
        entityType: table,
        entityId: id,
        description: `Updated a record in ${table}`,
        meta: payload,
      });
    } else {
      const { error } = await supabase.from(table).insert(payload);
      if (error) return actionFail(error.message.replace(/^.*:\s*/, ""));

      await fn_logActivity({
        adminId: admin.id,
        action: `${table}.create`,
        entityType: table,
        description: `Created a record in ${table}`,
        meta: payload,
      });
    }

    revalidatePath("/admin/content");
    revalidatePath("/admin/settings");
    revalidatePath("/admin/plans");

    return actionOk("Saved successfully.");
  });
}

/* -------------------------------------------------------------------------- */
/* Payment rails                                                               */
/* -------------------------------------------------------------------------- */

/**
 * Saves the single receiving bank account.
 *
 * The platform publishes one set of receiving details, so this is an edit of
 * one record rather than a list. The deposit method is resolved from its slug
 * internally — an administrator never has to type a foreign key.
 */
export async function saveBankDetailsAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const admin = await requireAdmin("content.write");

    const bankName = String(formData.get("bankName") ?? "").trim();
    const accountName = String(formData.get("accountName") ?? "").trim();
    const accountNumber = String(formData.get("accountNumber") ?? "").trim();
    const routingNumber = String(formData.get("routingNumber") ?? "").trim();
    const swiftCode = String(formData.get("swiftCode") ?? "").trim();
    const iban = String(formData.get("iban") ?? "").trim();
    const currency = String(formData.get("currency") ?? "").trim().toUpperCase();
    const instructions = String(formData.get("instructions") ?? "").trim();
    const isActive =
      formData.get("isActive") === "on" ||
      formData.get("isActive") === "true";

    if (!bankName) return actionFail("Enter the name of the receiving bank.");
    if (!accountName) return actionFail("Enter the name on the account.");
    if (!currency) return actionFail("Choose the currency you receive in.");
    if (isActive && !accountNumber) {
      return actionFail(
        "Enter the account number before publishing these details to customers.",
      );
    }

    const supabase = createAdminClient();

    const { data: method, error: methodError } = await supabase
      .from("deposit_methods")
      .select("id")
      .eq("slug", "bank-transfer")
      .maybeSingle();

    if (methodError) {
      return actionFail(
        methodError.message.replace(/^.*:\s*/, "") ||
          "The bank transfer method could not be read.",
      );
    }
    if (!method) {
      return actionFail(
        "The bank transfer deposit method is missing from the platform. Restore it in Deposit methods before saving.",
      );
    }

    const payload = {
      bank_name: bankName,
      account_name: accountName,
      account_number: accountNumber,
      routing_number: routingNumber || null,
      swift_code: swiftCode || null,
      iban: iban || null,
      currency,
      instructions: instructions || null,
      is_active: isActive,
      updated_at: new Date().toISOString(),
    };

    const { data: existing } = await supabase
      .from("bank_accounts")
      .select("id")
      .eq("deposit_method_id", method.id)
      .order("display_order", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase
        .from("bank_accounts")
        .update(payload)
        .eq("id", existing.id);
      if (error) {
        return actionFail(error.message.replace(/^.*:\s*/, ""));
      }
    } else {
      const { error } = await supabase
        .from("bank_accounts")
        .insert({ ...payload, deposit_method_id: method.id, display_order: 1 });
      if (error) {
        return actionFail(error.message.replace(/^.*:\s*/, ""));
      }
    }

    await fn_logActivity({
      adminId: admin.id,
      action: "bank_details.update",
      entityType: "bank_accounts",
      description: isActive
        ? "Saved and published the receiving bank details"
        : "Saved the receiving bank details",
      meta: { currency, published: isActive },
    });

    revalidatePath("/admin/settings");
    revalidatePath("/dashboard/deposit");

    return actionOk(
      isActive
        ? "Bank details saved and published to customers."
        : "Bank details saved. Publish them to show them to customers.",
    );
  });
}

/**
 * Saves one cryptocurrency network: the receiving address, the payment window
 * and the limits the customer is held to.
 */
export async function saveCryptoNetworkAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const admin = await requireAdmin("content.write");

    const id = String(formData.get("id") ?? "");
    const walletAddress = String(formData.get("walletAddress") ?? "").trim();
    const sessionTtlMinutes = Number(formData.get("sessionTtlMinutes") ?? 0);
    const confirmations = Number(formData.get("confirmations") ?? 0);
    const minAmount = String(formData.get("minAmount") ?? "").trim();
    const maxAmount = String(formData.get("maxAmount") ?? "").trim();
    const explorerUrl = String(formData.get("explorerUrl") ?? "").trim();
    const instructions = String(formData.get("instructions") ?? "").trim();
    const isActive =
      formData.get("isActive") === "on" ||
      formData.get("isActive") === "true";

    if (!id) return actionFail("That network could not be identified.");

    if (!Number.isFinite(sessionTtlMinutes) || sessionTtlMinutes < 1) {
      return actionFail("The payment window must be at least 1 minute.");
    }
    if (sessionTtlMinutes > 1440) {
      return actionFail("The payment window cannot be longer than 24 hours.");
    }
    if (!Number.isFinite(confirmations) || confirmations < 1) {
      return actionFail("At least 1 confirmation is required.");
    }
    if (walletAddress.length > 200) {
      return actionFail("That receiving address is too long to be a wallet address.");
    }
    if (isActive && !walletAddress) {
      return actionFail(
        "Add the receiving address before publishing this network to customers.",
      );
    }

    const parsedMin = minAmount ? Number(minAmount) : null;
    const parsedMax = maxAmount ? Number(maxAmount) : null;
    if (parsedMin !== null && (!Number.isFinite(parsedMin) || parsedMin < 0)) {
      return actionFail("The minimum amount is not a valid number.");
    }
    if (parsedMax !== null && (!Number.isFinite(parsedMax) || parsedMax <= 0)) {
      return actionFail("The maximum amount is not a valid number.");
    }
    if (
      parsedMin !== null &&
      parsedMax !== null &&
      parsedMin > parsedMax
    ) {
      return actionFail("The minimum amount cannot be larger than the maximum.");
    }

    const supabase = createAdminClient();

    const { data: network } = await supabase
      .from("crypto_networks")
      .select("asset, network")
      .eq("id", id)
      .maybeSingle();

    if (!network) return actionFail("That network no longer exists.");

    const { error } = await supabase
      .from("crypto_networks")
      .update({
        wallet_address: walletAddress,
        session_ttl_minutes: Math.round(sessionTtlMinutes),
        confirmations: Math.round(confirmations),
        min_amount: parsedMin,
        max_amount: parsedMax,
        explorer_url: explorerUrl || null,
        instructions: instructions || null,
        is_active: isActive,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) return actionFail(error.message.replace(/^.*:\s*/, ""));

    await fn_logActivity({
      adminId: admin.id,
      action: "crypto_network.update",
      entityType: "crypto_networks",
      entityId: id,
      description: `Saved the ${network.asset} (${network.network}) receiving details`,
      meta: {
        published: isActive,
        windowMinutes: Math.round(sessionTtlMinutes),
        addressPublished: Boolean(walletAddress),
      },
    });

    revalidatePath("/admin/settings");
    revalidatePath("/dashboard/deposit");

    return actionOk(
      isActive
        ? `${network.asset} on ${network.network} is published to customers.`
        : `${network.asset} on ${network.network} saved. Publish it to show it to customers.`,
    );
  });
}

export async function saveSettingAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const admin = await requireAdmin("settings.write");
    const key = String(formData.get("key") ?? "");
    const raw = String(formData.get("value") ?? "");

    if (!key) return actionFail("The setting key is required.");

    let value: unknown = raw;
    const valueType = String(formData.get("valueType") ?? "string");

    if (valueType === "boolean") {
      value = raw === "true" || raw === "on";
    } else if (valueType === "number") {
      value = Number(raw);
    } else if (valueType === "json") {
      try {
        value = JSON.parse(raw);
      } catch {
        return actionFail("That value is not valid JSON.");
      }
    }

    const supabase = createAdminClient();
    const { error } = await supabase.from("platform_settings").upsert(
      {
        key,
        value,
        group_name: String(formData.get("group") ?? "general"),
        label: String(formData.get("label") ?? key),
        value_type: valueType,
        updated_by: admin.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" },
    );

    if (error) return actionFail(error.message.replace(/^.*:\s*/, ""));

    await fn_logActivity({
      adminId: admin.id,
      action: "settings.update",
      entityType: "platform_settings",
      description: `Updated setting "${key}"`,
      meta: { key },
    });

    revalidatePath("/admin/settings");
    revalidatePath("/");

    return actionOk("Setting saved.");
  });
}

/* -------------------------------------------------------------------------- */
/* Gift card detail (restricted view)                                          */
/* -------------------------------------------------------------------------- */

export async function readGiftCardSecretsAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    await requireAdmin("giftcards.process");
    const requestId = String(formData.get("requestId") ?? "");
    if (!requestId) return actionFail("The request could not be identified.");

    const supabase = createAdminClient();
    const { data } = await supabase
      .from("gift_card_exchange_requests")
      .select("card_code_encrypted, card_pin_encrypted")
      .eq("id", requestId)
      .maybeSingle();

    if (!data) return actionFail("That request no longer exists.");

    return actionOk("Decrypted card details", {
      cardCode: decryptSecret(data.card_code_encrypted),
      cardPin: decryptSecret(data.card_pin_encrypted),
    });
  });
}
