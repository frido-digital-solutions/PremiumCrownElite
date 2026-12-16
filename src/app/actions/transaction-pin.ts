"use server";

import { revalidatePath } from "next/cache";
import { actionFail, actionOk, requireCustomer, runAction, type ActionResult } from "@/lib/api";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  saveTransactionPin,
  verifyTransactionPin,
} from "@/lib/services/transaction-pin";

/**
 * Sets the customer's 4-digit transaction PIN.
 *
 * The customer confirms the PIN twice, and — if one is already on file — must
 * give the current one before it can be changed.
 */
export async function setTransactionPinAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const { user } = await requireCustomer();

    const pin = String(formData.get("pin") ?? "").trim();
    const confirmPin = String(formData.get("confirmPin") ?? "").trim();
    const currentPin = String(formData.get("currentPin") ?? "").trim();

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

    // Changing a PIN that already exists requires the current one.
    const { data: existing } = await createAdminClient()
      .from("transaction_pins")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (existing) {
      if (!/^\d{4}$/.test(currentPin)) {
        return actionFail("Enter your current transaction PIN to change it.", {
          currentPin: ["Your current PIN is required"],
        });
      }
      const check = await verifyTransactionPin(user.id, currentPin);
      if (!check.ok) {
        return actionFail(check.error ?? "That transaction PIN is not correct.", {
          currentPin: [check.error ?? "That PIN is not correct"],
        });
      }
    }

    const saved = await saveTransactionPin(user.id, pin);
    if (!saved.ok) {
      return actionFail(saved.error ?? "We could not save your transaction PIN.");
    }

    revalidatePath("/onboarding");
    revalidatePath("/dashboard");

    return actionOk("Your transaction PIN is set.");
  });
}

/**
 * Checks a transaction PIN without performing the transaction.
 */
export async function verifyTransactionPinAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const { user } = await requireCustomer();
    const pin = String(formData.get("pin") ?? "").trim();
    const check = await verifyTransactionPin(user.id, pin);
    if (!check.ok) {
      return actionFail(check.error ?? "That transaction PIN is not correct.");
    }
    return actionOk("Transaction PIN confirmed.");
  });
}
