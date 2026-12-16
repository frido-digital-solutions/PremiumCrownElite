"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { actionFail, actionOk, runAction, type ActionResult } from "@/lib/api";
import { onboardingSchema, parseWith } from "@/lib/validation/schemas";
import { saveTransactionPin } from "@/lib/services/transaction-pin";
import { sendTemplatedEmail } from "@/lib/email/send";

async function currentUserId(): Promise<string | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user?.id ?? null;
}

/* -------------------------------------------------------------------------- */
/* Progress                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Records the furthest onboarding step the customer has finished so the
 * questionnaire can be resumed later.
 */
export async function saveOnboardingStepAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const userId = await currentUserId();
    if (!userId) return actionFail("You need to sign in to continue.");

    const step = Number(formData.get("step") ?? "0");
    if (!Number.isInteger(step) || step < 0 || step > 5) {
      return actionFail("That step is not valid.");
    }

    const admin = createAdminClient();
    const { error } = await admin.rpc("fn_record_onboarding_step", {
      p_user_id: userId,
      p_step: step,
    });

    if (error) {
      console.error("[onboarding] step save failed:", error.message);
      return actionFail("We could not save your progress. Please try again.");
    }

    return actionOk("Progress saved.");
  });
}

/**
 * Records the answers given so far, so an interrupted questionnaire is never
 * lost.
 *
 * Unlike the completion action this one is deliberately lenient: the form
 * carries every step at once, so later steps are still empty while the
 * customer is on an earlier one. The server simply stores what has been
 * filled in and never overwrites an answer that is already on file with an
 * empty value.
 */
export async function saveOnboardingProgressAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const userId = await currentUserId();
    if (!userId) return actionFail("You need to sign in to continue.");

    const step = Number(formData.get("step") ?? "0");
    if (!Number.isInteger(step) || step < 0 || step > 5) {
      return actionFail("That step is not valid.");
    }

    const text = (name: string) => String(formData.get(name) ?? "").trim();

    const admin = createAdminClient();
    const { error } = await admin.rpc("fn_save_onboarding_progress", {
      p_user_id: userId,
      p_step: step,
      p_answers: {
        phone: text("phone"),
        country: text("country"),
        date_of_birth: text("dateOfBirth"),
        employment_status: text("employmentStatus"),
        employer_name: text("employerName"),
        occupation: text("occupation"),
        industry: text("industry"),
        annual_income_band: text("annualIncomeBand"),
        net_worth_band: text("netWorthBand"),
        liquid_net_worth_band: text("liquidNetWorthBand"),
        source_of_funds: formData.getAll("sourceOfFunds").map(String),
        investment_objective: text("investmentObjective"),
        risk_tolerance: text("riskTolerance"),
        investment_horizon: text("investmentHorizon"),
        investing_experience: text("investingExperience"),
        intended_investment_band: text("intendedInvestmentBand"),
        referral_source: text("referralSource"),
        referral_detail: text("referralDetail"),
      },
    });

    if (error) {
      console.error("[onboarding] progress save failed:", error.message);
      return actionFail("We could not save your progress. Please try again.");
    }

    return actionOk("Progress saved.");
  });
}

/* -------------------------------------------------------------------------- */
/* Completion                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Applies the whole questionnaire, activates the account and sends the
 * confirmation email.
 */
export async function completeOnboardingAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const userId = await currentUserId();
    if (!userId) return actionFail("You need to sign in to continue.");

    const parsed = parseWith(onboardingSchema, {
      phone: formData.get("phone"),
      dateOfBirth: formData.get("dateOfBirth"),
      country: formData.get("country"),
      employmentStatus: formData.get("employmentStatus"),
      employerName: formData.get("employerName") || undefined,
      occupation: formData.get("occupation") || undefined,
      industry: formData.get("industry") || undefined,
      annualIncomeBand: formData.get("annualIncomeBand"),
      netWorthBand: formData.get("netWorthBand"),
      liquidNetWorthBand: formData.get("liquidNetWorthBand"),
      sourceOfFunds: formData.getAll("sourceOfFunds").map(String),
      investmentObjective: formData.get("investmentObjective"),
      riskTolerance: formData.get("riskTolerance"),
      investmentHorizon: formData.get("investmentHorizon"),
      investingExperience: formData.get("investingExperience"),
      intendedInvestmentBand: formData.get("intendedInvestmentBand"),
      referralSource: formData.get("referralSource"),
      referralDetail: formData.get("referralDetail") || undefined,
      marketingOptIn: formData.get("marketingOptIn") === "on",
      acceptTerms: formData.get("acceptTerms") === "on",
    });

    if (!parsed.success) {
      return actionFail("Please correct the highlighted fields.", parsed.errors);
    }

    const data = parsed.data;

    // The transaction PIN is the last thing the customer sets, and it is what
    // authorises a withdrawal, an investment or a deposit later on. The
    // account is not activated without it.
    const pin = String(formData.get("pin") ?? "").trim();
    const confirmPin = String(formData.get("confirmPin") ?? "").trim();

    if (!/^\d{4}$/.test(pin)) {
      return actionFail("Choose a 4-digit transaction PIN.", {
        pin: ["Your PIN must be exactly 4 digits"],
      });
    }

    if (pin !== confirmPin) {
      return actionFail("The two PINs do not match. Enter them again.", {
        confirmPin: ["The PINs do not match"],
      });
    }

    const pinSaved = await saveTransactionPin(userId, pin);
    if (!pinSaved.ok) {
      return actionFail(
        pinSaved.error ?? "We could not save your transaction PIN. Please try again.",
      );
    }

    const admin = createAdminClient();
    const { data: profile, error } = await admin.rpc("fn_complete_onboarding", {
      p_user_id: userId,
      p_answers: {
        phone: data.phone,
        country: data.country,
        date_of_birth: data.dateOfBirth,
        employment_status: data.employmentStatus,
        employer_name: data.employerName ?? "",
        occupation: data.occupation ?? "",
        industry: data.industry ?? "",
        annual_income_band: data.annualIncomeBand,
        net_worth_band: data.netWorthBand,
        liquid_net_worth_band: data.liquidNetWorthBand,
        source_of_funds: data.sourceOfFunds,
        investment_objective: data.investmentObjective,
        risk_tolerance: data.riskTolerance,
        investment_horizon: data.investmentHorizon,
        investing_experience: data.investingExperience,
        intended_investment_band: data.intendedInvestmentBand,
        referral_source: data.referralSource,
        referral_detail: data.referralDetail ?? "",
        marketing_opt_in: data.marketingOptIn ?? false,
      },
    });

    if (error || !profile) {
      console.error("[onboarding] completion failed:", error?.message);
      return actionFail(
        "We could not complete your account setup. Please try again.",
      );
    }

    // Keep the Auth metadata in step with the profile so other services can
    // read the completion state without a database round trip.
    await admin.auth.admin.updateUserById(userId, {
      user_metadata: {
        first_name: profile.first_name,
        last_name: profile.last_name,
        onboarding_completed_at: new Date().toISOString(),
      },
    });

    await sendTemplatedEmail({
      key: "account_setup_complete",
      to: profile.email,
      userId,
      vars: {
        dashboard_link: `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/dashboard`,
        date: new Date().toLocaleString("en-US"),
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/onboarding");

    return actionOk("Your account is ready.");
  });
}
