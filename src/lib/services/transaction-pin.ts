import "server-only";

import bcrypt from "bcryptjs";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * The customer's 4-digit transaction PIN.
 *
 * A four-digit PIN has only ten thousand possibilities, so it is protected
 * rather than trusted: the hash is compared in constant time, five wrong
 * attempts lock the PIN for fifteen minutes, and the hash itself is stored in
 * a table only the service role can reach.
 */

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

export type PinCheck = {
  ok: boolean;
  error?: string;
  code?: "not_set" | "wrong" | "locked" | "invalid";
};

export async function hashPin(pin: string): Promise<string> {
  return bcrypt.hash(pin, 10);
}

/** Whether the customer has chosen a transaction PIN. */
export async function hasTransactionPin(userId: string): Promise<boolean> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("transaction_pins")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();
  return Boolean(data);
}

function isPin(value: string): boolean {
  return /^\d{4}$/.test(value);
}

/**
 * Checks a PIN against the stored hash.
 *
 * A wrong PIN counts towards the lock-out; a correct one clears the counter.
 */
export async function verifyTransactionPin(
  userId: string,
  pin: string,
): Promise<PinCheck> {
  if (!isPin(pin)) {
    return {
      ok: false,
      code: "invalid",
      error: "Enter your 4-digit transaction PIN.",
    };
  }

  const supabase = createAdminClient();
  const { data: row } = await supabase
    .from("transaction_pins")
    .select("id, pin_hash, failed_attempts, locked_until")
    .eq("user_id", userId)
    .maybeSingle();

  if (!row) {
    return {
      ok: false,
      code: "not_set",
      error: "Set your transaction PIN before making a transaction.",
    };
  }

  if (row.locked_until && new Date(row.locked_until) > new Date()) {
    const minutes = Math.max(
      1,
      Math.ceil((new Date(row.locked_until).getTime() - Date.now()) / 60000),
    );
    return {
      ok: false,
      code: "locked",
      error: `Too many incorrect attempts. Try again in ${minutes} minute${
        minutes === 1 ? "" : "s"
      }.`,
    };
  }

  const matches = await bcrypt.compare(pin, row.pin_hash);

  if (matches) {
    if (row.failed_attempts || row.locked_until) {
      await supabase
        .from("transaction_pins")
        .update({ failed_attempts: 0, locked_until: null })
        .eq("id", row.id);
    }
    return { ok: true };
  }

  const attempts = (row.failed_attempts ?? 0) + 1;
  const locked = attempts >= MAX_ATTEMPTS;
  await supabase
    .from("transaction_pins")
    .update({
      failed_attempts: attempts,
      locked_until: locked
        ? new Date(Date.now() + LOCK_MINUTES * 60 * 1000).toISOString()
        : null,
    })
    .eq("id", row.id);

  if (locked) {
    return {
      ok: false,
      code: "locked",
      error: `Too many incorrect attempts. Try again in ${LOCK_MINUTES} minutes.`,
    };
  }

  return {
    ok: false,
    code: "wrong",
    error: "That transaction PIN is not correct.",
  };
}

/**
 * The guard every financial action calls before it moves money.
 */
export async function requireTransactionPin(
  userId: string,
  pin: string | null | undefined,
): Promise<PinCheck> {
  return verifyTransactionPin(userId, String(pin ?? ""));
}

/** Writes (or replaces) the customer's transaction PIN. */
export async function saveTransactionPin(
  userId: string,
  pin: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!isPin(pin)) {
    return { ok: false, error: "Choose a 4-digit PIN." };
  }

  const supabase = createAdminClient();
  const { data: existing } = await supabase
    .from("transaction_pins")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();

  const hash = await hashPin(pin);

  if (existing) {
    const { error } = await supabase
      .from("transaction_pins")
      .update({
        pin_hash: hash,
        failed_attempts: 0,
        locked_until: null,
      })
      .eq("id", existing.id);
    if (error) {
      return { ok: false, error: "We could not save your transaction PIN." };
    }
    return { ok: true };
  }

  const { error } = await supabase.from("transaction_pins").insert({
    user_id: userId,
    pin_hash: hash,
    failed_attempts: 0,
    locked_until: null,
  });
  if (error) {
    return { ok: false, error: "We could not save your transaction PIN." };
  }
  return { ok: true };
}
