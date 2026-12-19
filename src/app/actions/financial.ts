"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUser } from "@/lib/supabase/server";
import { actionFail, actionOk, runAction, type ActionResult } from "@/lib/api";
import {
  bankDepositSchema,
  cryptoSessionSchema,
  cryptoTxHashSchema,
  giftCardSchema,
  investmentSchema,
  marketInvestmentSchema,
  parseWith,
  withdrawalSchema,
} from "@/lib/validation/schemas";
import { encryptSecret, lastFour } from "@/lib/services/crypto";
import { requireTransactionPin } from "@/lib/services/transaction-pin";
import { sendTemplatedEmail } from "@/lib/email/send";
import { getSetting } from "@/lib/services/settings";
import { env } from "@/lib/env";
import { appUrl } from "@/lib/services/origin";
import type { CryptoPaymentSession } from "@/lib/types";

/* -------------------------------------------------------------------------- */
/* Shared helpers                                                             */
/* -------------------------------------------------------------------------- */

async function currentUser() {
  const user = await getUser();
  if (!user) throw new Error("You need to sign in to continue.");
  return user;
}

async function displayName(userId: string, fallback: string) {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("profiles")
    .select("first_name")
    .eq("id", userId)
    .maybeSingle();
  return data?.first_name || fallback.split("@")[0] || "there";
}

function reference(prefix: string) {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;
}

/* -------------------------------------------------------------------------- */
/* Bank transfer deposit                                                      */
/* -------------------------------------------------------------------------- */

export async function submitBankDepositAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await currentUser();

    const parsed = parseWith(bankDepositSchema, {
      bankAccountId: formData.get("bankAccountId"),
      amount: formData.get("amount"),
      currency: formData.get("currency"),
      paymentReference: formData.get("paymentReference") || undefined,
      evidence: formData.getAll("evidence").filter(Boolean) as string[],
      notes: formData.get("notes") || undefined,
    });

    if (!parsed.success) {
      return actionFail("Please correct the highlighted fields.", parsed.errors);
    }

    const { bankAccountId, amount, currency, paymentReference, evidence, notes } =
      parsed.data;

    // The transaction PIN authorises the deposit request. Nothing is recorded
    // as a payment before it has been checked.
    const pin = await requireTransactionPin(
      user.id,
      String(formData.get("pin") ?? ""),
    );
    if (!pin.ok) {
      return actionFail(pin.error ?? "That transaction PIN is not correct.");
    }

    const { data: currencyRow } = await createAdminClient()
      .from("currencies")
      .select("code")
      .eq("code", currency)
      .eq("is_active", true)
      .maybeSingle();

    if (!currencyRow) {
      return actionFail("Choose a currency the platform supports.");
    }

    const supabase = createAdminClient();

    const { data: bankAccount } = await supabase
      .from("bank_accounts")
      .select("*, deposit_method:deposit_methods(*)")
      .eq("id", bankAccountId)
      .eq("is_active", true)
      .maybeSingle();

    if (!bankAccount) {
      return actionFail("That bank account is no longer available.");
    }

    const ttl = 60 * 24 * 7;
    const ref = reference("DEP");

    const { error } = await supabase.from("deposit_requests").insert({
      reference: ref,
      user_id: user.id,
      method_type: "bank",
      deposit_method_id: bankAccount.deposit_method_id,
      bank_account_id: bankAccountId,
      amount: Number(amount),
      currency: currencyRow.code,
      payment_reference: paymentReference ?? null,
      evidence_urls: evidence,
      notes: notes ?? null,
      status: "pending",
      verified_via: "manual",
      expires_at: new Date(Date.now() + ttl * 60 * 1000).toISOString(),
    });

    if (error) {
      console.error("[deposit] insert failed:", error.message);
      return actionFail(
        "We could not save your deposit request. Please try again.",
      );
    }

    await sendTemplatedEmail({
      key: "deposit_submitted",
      to: user.email ?? "",
      userId: user.id,
      vars: {
        reference: ref,
        amount: Number(amount).toLocaleString("en-US"),
        currency: currencyRow.code,
        method: "Bank transfer",
        date: new Date().toLocaleString("en-US"),
        transactions_link: await appUrl("/dashboard/transactions"),
      },
    });


    revalidatePath("/dashboard");
    revalidatePath("/dashboard/transactions");

    return actionOk(
      `Deposit request ${ref} submitted. We will credit your balance once the payment is verified.`,
    );
  });
}

/* -------------------------------------------------------------------------- */
/* Cryptocurrency deposit                                                     */
/* -------------------------------------------------------------------------- */

/**
 * Opens a cryptocurrency payment session.
 *
 * Nothing is credited here. The customer receives the receiving address, a
 * QR code and a payment window; they send the funds themselves and then
 * submit the transaction hash against the session.
 */
export async function startCryptoDepositAction(
  _prev: ActionResult<CryptoPaymentSession> | null,
  formData: FormData,
): Promise<ActionResult<CryptoPaymentSession>> {
  return runAction(async () => {
    const user = await currentUser();

    const parsed = parseWith(cryptoSessionSchema, {
      cryptoNetworkId: formData.get("cryptoNetworkId"),
      amount: formData.get("amount"),
      currency: formData.get("currency"),
      notes: formData.get("notes") || undefined,
    });

    if (!parsed.success) {
      return actionFail("Please correct the highlighted fields.", parsed.errors);
    }

    const { cryptoNetworkId, amount, currency } = parsed.data;

    const supabase = createAdminClient();

    const { data: currencyRow } = await supabase
      .from("currencies")
      .select("code")
      .eq("code", currency)
      .eq("is_active", true)
      .maybeSingle();

    if (!currencyRow) {
      return actionFail("Choose a currency the platform supports.");
    }

    const { data: network } = await supabase
      .from("crypto_networks")
      .select("*")
      .eq("id", cryptoNetworkId)
      .eq("is_active", true)
      .maybeSingle();

    if (!network) {
      return actionFail("That cryptocurrency network is no longer available.");
    }

    const walletAddress = String(network.wallet_address ?? "").trim();
    if (!walletAddress) {
      return actionFail(
        "The receiving address for this network has not been published yet.",
      );
    }

    const platformMin = Number(
      await getSetting<number>("deposit_min_amount", 10),
    );
    const platformMax = Number(
      await getSetting<number>("deposit_max_amount", 1_000_000),
    );

    const minAmount = Math.max(platformMin, Number(network.min_amount ?? platformMin));
    const maxAmount = Math.min(platformMax, Number(network.max_amount ?? platformMax));

    if (amount < minAmount) {
      return actionFail(
        `The minimum deposit on ${network.network} is ${minAmount.toLocaleString("en-US")} USD.`,
        { amount: [`Enter at least ${minAmount.toLocaleString("en-US")}`] },
      );
    }
    if (amount > maxAmount) {
      return actionFail(
        `The maximum deposit on ${network.network} is ${maxAmount.toLocaleString("en-US")} USD.`,
        { amount: [`Enter no more than ${maxAmount.toLocaleString("en-US")}`] },
      );
    }

    // Any earlier session for this network is closed so a customer never has
    // two live addresses to pay.
    await supabase
      .from("deposit_requests")
      .update({ status: "expired", updated_at: new Date().toISOString() })
      .eq("user_id", user.id)
      .eq("crypto_network_id", cryptoNetworkId)
      .eq("status", "pending")
      .is("payment_reference", null);

    const ref = reference("CRY");
    const windowMinutes = Math.max(1, network.session_ttl_minutes ?? 15);
    const expiresAt = new Date(
      Date.now() + windowMinutes * 60 * 1000,
    ).toISOString();

    const { data: request, error } = await supabase
      .from("deposit_requests")
      .insert({
        reference: ref,
        user_id: user.id,
        method_type: "crypto",
        deposit_method_id: network.deposit_method_id,
        crypto_network_id: cryptoNetworkId,
        amount: Number(amount),
        currency: currencyRow.code,
        payment_reference: null,
        evidence_urls: [],
        status: "pending",
        verified_via: "blockchain",
        expires_at: expiresAt,
      })
      .select("id")
      .single();

    if (error) {
      console.error("[crypto] session failed:", error.message);
      return actionFail(
        "We could not start your payment session. Please try again in a moment.",
      );
    }

    revalidatePath("/dashboard/deposit");

    return actionOk("Your payment session is ready.", {
      id: request.id,
      reference: ref,
      amount: Number(amount),
      currency: currencyRow.code,
      asset: network.asset,
      network: network.network,
      walletAddress,
      expiresAt,
      confirmations: network.confirmations ?? 1,
      instructions: network.instructions ?? null,
      minAmount,
      maxAmount,
      logoUrl: network.logo_url ?? null,
      brandColor: network.brand_color ?? null,
    });
  });
}

/**
 * Closes an unpaid cryptocurrency payment session once its window has passed.
 * The session is marked expired so it can never be resumed or submitted.
 */
export async function expireCryptoDepositAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await currentUser();
    const depositRequestId = String(formData.get("depositRequestId") ?? "").trim();
    if (!depositRequestId) return actionFail("Missing payment session.");

    const supabase = createAdminClient();
    const { data: request } = await supabase
      .from("deposit_requests")
      .select("id, method_type, status, expires_at, payment_reference")
      .eq("id", depositRequestId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!request) return actionFail("That payment session could not be found.");
    if (request.method_type !== "crypto") {
      return actionFail("That is not a cryptocurrency payment session.");
    }

    const unpaid = !String(request.payment_reference ?? "").trim();
    const windowPassed =
      !request.expires_at ||
      new Date(request.expires_at).getTime() <= Date.now();

    if (request.status === "pending" && unpaid && windowPassed) {
      await supabase
        .from("deposit_requests")
        .update({ status: "expired", updated_at: new Date().toISOString() })
        .eq("id", depositRequestId)
        .eq("status", "pending");
      revalidatePath("/dashboard");
      revalidatePath("/dashboard/deposit");
    }

    return actionOk("Payment window closed.");
  });
}

/**
 * Attaches a transaction hash to an open cryptocurrency payment session.
 *
 * The session leaves the expiry queue once the customer has paid, so the
 * payment waits for verification instead of timing out.
 */
export async function submitCryptoTxHashAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await currentUser();

    // The transaction PIN authorises the payment record. Nothing is written
    // against the session before it has been checked.
    const pin = await requireTransactionPin(
      user.id,
      String(formData.get("pin") ?? ""),
    );
    if (!pin.ok) {
      return actionFail(pin.error ?? "That transaction PIN is not correct.");
    }

    const parsed = parseWith(cryptoTxHashSchema, {
      depositRequestId: formData.get("depositRequestId"),
      txHash: formData.get("txHash"),
      evidence: formData.getAll("evidence").filter(Boolean) as string[],
      notes: formData.get("notes") || undefined,
    });

    if (!parsed.success) {
      return actionFail("Please correct the highlighted fields.", parsed.errors);
    }

    const { depositRequestId, txHash, evidence, notes } = parsed.data;

    const supabase = createAdminClient();

    const { data: request } = await supabase
      .from("deposit_requests")
      .select("*")
      .eq("id", depositRequestId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!request) {
      return actionFail("That payment session could not be found.");
    }
    if (request.method_type !== "crypto") {
      return actionFail("That is not a cryptocurrency payment session.");
    }
    if (String(request.payment_reference ?? "").trim()) {
      return actionFail(
        "A transaction hash has already been submitted for this session.",
      );
    }
    if (request.status === "expired") {
      return actionFail(
        "This payment window has closed. Please start a new payment session.",
      );
    }
    if (request.status !== "pending") {
      return actionFail("This payment session is no longer open.");
    }
    if (
      request.expires_at &&
      new Date(request.expires_at).getTime() <= Date.now()
    ) {
      await supabase
        .from("deposit_requests")
        .update({ status: "expired", updated_at: new Date().toISOString() })
        .eq("id", depositRequestId)
        .eq("status", "pending");
      revalidatePath("/dashboard");
      return actionFail(
        "This payment window has closed. Please start a new payment session.",
      );
    }

    const { data: existing } = await supabase
      .from("crypto_verifications")
      .select("id")
      .eq("tx_hash", txHash)
      .maybeSingle();

    if (existing) {
      return actionFail(
        "That transaction hash has already been submitted. Contact support if this is a different transaction.",
        { txHash: ["This hash has already been submitted"] },
      );
    }

    const { data: network } = await supabase
      .from("crypto_networks")
      .select("asset, network, confirmations")
      .eq("id", request.crypto_network_id)
      .maybeSingle();

    const { error: updateError } = await supabase
      .from("deposit_requests")
      .update({
        payment_reference: txHash,
        expires_at: null,
        evidence_urls: evidence?.length ? evidence : request.evidence_urls,
        notes: notes ?? request.notes,
        updated_at: new Date().toISOString(),
      })
      .eq("id", depositRequestId);

    if (updateError) {
      return actionFail(
        updateError.message.replace(/^.*:\s*/, "") ||
          "We could not record your transaction hash.",
      );
    }

    await supabase.from("crypto_verifications").insert({
      deposit_request_id: depositRequestId,
      asset: network?.asset ?? "Crypto",
      network: network?.network ?? "",
      tx_hash: txHash,
      required_confirmations: network?.confirmations ?? 1,
      status: "pending",
    });

    const asset = network?.asset ?? "Crypto";
    const networkName = network?.network ?? "";

    await sendTemplatedEmail({
      key: "deposit_submitted",
      to: user.email ?? "",
      userId: user.id,
      vars: {
        reference: request.reference,
        amount: Number(request.amount).toLocaleString("en-US"),
        currency: request.currency,
        method: `${asset} (${networkName})`,
        date: new Date().toLocaleString("en-US"),
        transactions_link: await appUrl("/dashboard/transactions"),
      },
    });


    revalidatePath("/dashboard");
    revalidatePath("/dashboard/transactions");
    revalidatePath("/dashboard/deposit");

    return actionOk(
      `Payment submitted. We are verifying the transaction on the ${networkName} network and will credit your balance once it is confirmed.`,
    );
  });
}

/* -------------------------------------------------------------------------- */
/* Gift card exchange                                                         */
/* -------------------------------------------------------------------------- */

export async function submitGiftCardAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await currentUser();

    const parsed = parseWith(giftCardSchema, {
      brandId: formData.get("brandId"),
      cardType: formData.get("cardType") || undefined,
      denomination: formData.get("denomination") || undefined,
      cardValue: formData.get("cardValue"),
      currency: formData.get("currency"),
      country: formData.get("country") || undefined,
      cardCode: formData.get("cardCode") || undefined,
      cardPin: formData.get("cardPin") || undefined,
      images: formData.getAll("images").filter(Boolean) as string[],
      additionalInfo: formData.get("additionalInfo") || undefined,
    });

    if (!parsed.success) {
      return actionFail("Please correct the highlighted fields.", parsed.errors);
    }

    const {
      brandId,
      cardType,
      denomination,
      cardValue,
      currency,
      country,
      cardCode,
      cardPin,
      images,
      additionalInfo,
    } = parsed.data;

    const supabase = createAdminClient();

    const { data: brand } = await supabase
      .from("gift_card_brands")
      .select("*")
      .eq("id", brandId)
      .eq("is_active", true)
      .maybeSingle();

    if (!brand) {
      return actionFail("That gift card brand is no longer available.");
    }

    if (brand.requires_code && !cardCode) {
      return actionFail("Enter the card code.", {
        cardCode: ["The card code is required for this brand"],
      });
    }

    if (images.length < (brand.required_images ?? 1)) {
      return actionFail(
        `Upload at least ${brand.required_images} clear photo${brand.required_images === 1 ? "" : "s"} of the card.`,
        { images: [`At least ${brand.required_images} image is required`] },
      );
    }

    const ref = reference("GCE");

    const { error } = await supabase.from("gift_card_exchange_requests").insert({
      reference: ref,
      user_id: user.id,
      brand_id: brandId,
      card_type: cardType ?? null,
      denomination: denomination ?? null,
      card_value: Number(cardValue),
      currency,
      country: country ?? null,
      card_code_encrypted: cardCode ? encryptSecret(cardCode) : null,
      card_code_last4: lastFour(cardCode),
      card_pin_encrypted: cardPin ? encryptSecret(cardPin) : null,
      card_pin_last4: lastFour(cardPin),
      image_urls: images,
      additional_info: additionalInfo ?? null,
      exchange_rate: brand.exchange_rate,
      status: "pending",
    });

    if (error) {
      console.error("[giftcard] insert failed:", error.message);
      return actionFail(
        "We could not save your exchange request. Please try again.",
      );
    }

    await sendTemplatedEmail({
      key: "giftcard_submitted",
      to: user.email ?? "",
      userId: user.id,
      vars: {
        reference: ref,
        amount: Number(cardValue).toLocaleString("en-US"),
        currency,
        brand: brand.name,
        date: new Date().toLocaleString("en-US"),
        giftcard_link: await appUrl("/dashboard/gift-cards"),
      },
    });


    revalidatePath("/dashboard");
    revalidatePath("/dashboard/gift-cards");

    return actionOk(
      `Exchange request ${ref} submitted. We will verify the card and credit the approved value.`,
    );
  });
}

/* -------------------------------------------------------------------------- */
/* Investment                                                                 */
/* -------------------------------------------------------------------------- */

export async function createInvestmentAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await currentUser();

    const parsed = parseWith(investmentSchema, {
      planId: formData.get("planId"),
      amount: formData.get("amount"),
    });

    if (!parsed.success) {
      return actionFail("Please correct the highlighted fields.", parsed.errors);
    }

    const { planId, amount } = parsed.data;
    const supabase = createAdminClient();

    // The transaction PIN authorises the investment. Nothing is written and
    // no balance moves before it has been checked.
    const pin = await requireTransactionPin(
      user.id,
      String(formData.get("pin") ?? ""),
    );
    if (!pin.ok) {
      return actionFail(pin.error ?? "That transaction PIN is not correct.");
    }

    const { data: plan } = await supabase
      .from("investment_plans")
      .select("*")
      .eq("id", planId)
      .eq("status", "active")
      .eq("is_public", true)
      .maybeSingle();

    if (!plan) {
      return actionFail("That investment plan is not currently available.");
    }

    const value = Number(amount);

    if (value < Number(plan.min_amount)) {
      return actionFail(
        `The minimum investment for ${plan.name} is ${plan.min_amount}.`,
        { amount: [`Minimum investment is ${plan.min_amount}`] },
      );
    }
    if (plan.max_amount && value > Number(plan.max_amount)) {
      return actionFail(
        `The maximum investment for ${plan.name} is ${plan.max_amount}.`,
        { amount: [`Maximum investment is ${plan.max_amount}`] },
      );
    }

    const { data: investmentId, error } = await supabase.rpc(
      "fn_create_investment",
      {
        p_user_id: user.id,
        p_plan_id: planId,
        p_amount: value,
      },
    );

    if (error) {
      const message = error.message.replace(/^.*:\s*/, "");
      return actionFail(
        message.includes("Insufficient")
          ? "Your available balance is not enough for this investment."
          : message || "The investment could not be created.",
      );
    }

    const { data: investment } = await supabase
      .from("investments")
      .select("reference, expected_maturity_date, expected_return_amount, return_rate_applied")
      .eq("id", investmentId)
      .maybeSingle();

    const firstName = await displayName(user.id, user.email ?? "");

    await sendTemplatedEmail({
      key: "investment_created",
      to: user.email ?? "",
      userId: user.id,
      vars: {
        reference: investment?.reference ?? "",
        amount: value.toLocaleString("en-US"),
        currency: "USD",
        plan_name: plan.name,
        rate: `${investment?.return_rate_applied ?? plan.return_rate}%`,
        maturity: investment
          ? new Date(investment.expected_maturity_date).toLocaleDateString("en-US")
          : "",
        investment_link: await appUrl("/dashboard/investments/${investmentId}"),
        first_name: firstName,
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/investments");

    return actionOk(
      `Your investment of ${value.toLocaleString("en-US")} in ${plan.name} has been created.`,
    );
  });
}

/* -------------------------------------------------------------------------- */
/* Market asset investment (stocks, ETFs, crypto, forex, commodities, …)     */
/* -------------------------------------------------------------------------- */

export async function createMarketInvestmentAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await currentUser();

    const parsed = parseWith(marketInvestmentSchema, {
      assetId: formData.get("assetId"),
      amount: formData.get("amount"),
    });

    if (!parsed.success) {
      return actionFail("Please correct the highlighted fields.", parsed.errors);
    }

    const { assetId, amount } = parsed.data;
    const supabase = createAdminClient();

    const pin = await requireTransactionPin(
      user.id,
      String(formData.get("pin") ?? ""),
    );
    if (!pin.ok) {
      return actionFail(pin.error ?? "That transaction PIN is not correct.");
    }

    const { data: asset } = await supabase
      .from("market_assets")
      .select("*")
      .eq("id", assetId)
      .eq("is_active", true)
      .eq("is_public", true)
      .maybeSingle();

    if (!asset) {
      return actionFail("That market asset is not currently available.");
    }

    const value = Number(amount);

    if (value < Number(asset.min_amount)) {
      return actionFail(
        `The minimum investment for ${asset.name} is ${asset.min_amount}.`,
        { amount: [`Minimum investment is ${asset.min_amount}`] },
      );
    }
    if (asset.max_amount && value > Number(asset.max_amount)) {
      return actionFail(
        `The maximum investment for ${asset.name} is ${asset.max_amount}.`,
        { amount: [`Maximum investment is ${asset.max_amount}`] },
      );
    }

    const { data: investmentId, error } = await supabase.rpc(
      "fn_create_market_investment",
      {
        p_user_id: user.id,
        p_asset_id: assetId,
        p_amount: value,
      },
    );

    if (error) {
      const message = error.message.replace(/^.*:\s*/, "");
      return actionFail(
        message.includes("Insufficient")
          ? "Your available balance is not enough for this investment."
          : message || "The investment could not be created.",
      );
    }

    const { data: investment } = await supabase
      .from("investments")
      .select("reference, expected_maturity_date, expected_return_amount, return_rate_applied")
      .eq("id", investmentId)
      .maybeSingle();

    const firstName = await displayName(user.id, user.email ?? "");

    await sendTemplatedEmail({
      key: "investment_created",
      to: user.email ?? "",
      userId: user.id,
      vars: {
        reference: investment?.reference ?? "",
        amount: value.toLocaleString("en-US"),
        currency: "USD",
        plan_name: asset.name,
        rate: `${investment?.return_rate_applied ?? asset.min_return_rate}%`,
        maturity: investment
          ? new Date(investment.expected_maturity_date).toLocaleDateString("en-US")
          : "",
        investment_link: await appUrl(`/dashboard/investments/${investmentId}`),
        first_name: firstName,
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/investments");

    return actionOk(
      `Your investment of ${value.toLocaleString("en-US")} in ${asset.name} has been created.`,
    );
  });
}

/* -------------------------------------------------------------------------- */
/* Withdrawal                                                                 */
/* -------------------------------------------------------------------------- */

export async function submitWithdrawalAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await currentUser();

    const parsed = parseWith(withdrawalSchema, {
      withdrawalMethodId: formData.get("withdrawalMethodId"),
      amount: formData.get("amount"),
      destination: JSON.parse(String(formData.get("destination") ?? "{}")),
      note: formData.get("note") || undefined,
    });

    if (!parsed.success) {
      return actionFail("Please correct the highlighted fields.", parsed.errors);
    }

    const { withdrawalMethodId, amount, destination, note } = parsed.data;
    const supabase = createAdminClient();

    // The transaction PIN authorises the payout. Nothing is reserved and no
    // balance moves before it has been checked.
    const pin = await requireTransactionPin(
      user.id,
      String(formData.get("pin") ?? ""),
    );
    if (!pin.ok) {
      return actionFail(pin.error ?? "That transaction PIN is not correct.");
    }

    const { data: method } = await supabase
      .from("withdrawal_methods")
      .select("*")
      .eq("id", withdrawalMethodId)
      .eq("is_active", true)
      .maybeSingle();

    if (!method) {
      return actionFail("That withdrawal method is no longer available.");
    }

    const { data: requestId, error } = await supabase.rpc(
      "fn_request_withdrawal",
      {
        p_user_id: user.id,
        p_method_id: withdrawalMethodId,
        p_amount: Number(amount),
        p_destination: destination,
        p_note: note ?? null,
      },
    );

    if (error) {
      const message = error.message.replace(/^.*:\s*/, "");
      return actionFail(
        message.includes("Insufficient")
          ? "Your available balance is not enough for this withdrawal."
          : message || "The withdrawal request could not be created.",
      );
    }

    const { data: request } = await supabase
      .from("withdrawal_requests")
      .select("reference, fee")
      .eq("id", requestId)
      .maybeSingle();

    const firstName = await displayName(user.id, user.email ?? "");

    await sendTemplatedEmail({
      key: "withdrawal_submitted",
      to: user.email ?? "",
      userId: user.id,
      vars: {
        reference: request?.reference ?? "",
        amount: Number(amount).toLocaleString("en-US"),
        fee: Number(request?.fee ?? 0).toLocaleString("en-US"),
        currency: method.currency,
        method: method.name,
        withdrawal_link: await appUrl("/dashboard/withdraw"),
        first_name: firstName,
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/withdraw");

    return actionOk(
      `Withdrawal request ${request?.reference ?? ""} submitted. The amount is reserved while it is processed.`,
    );
  });
}
