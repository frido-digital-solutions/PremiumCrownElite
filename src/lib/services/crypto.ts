import "server-only";

import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import { env } from "@/lib/env";

/**
 * AES-256-GCM encryption for sensitive values such as gift card codes and
 * PINs. Values are stored as `iv:tag:ciphertext` (all base64).
 *
 * The key is derived from ENCRYPTION_KEY using scrypt so any length of
 * passphrase can be used.
 */

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;

let cachedKey: Buffer | null = null;

function deriveKey(): Buffer {
  if (cachedKey) return cachedKey;

  const secret = env.encryptionKey;
  if (!secret) {
    throw new Error(
      "ENCRYPTION_KEY is not configured. Add it to .env.local — gift card codes cannot be stored without it.",
    );
  }
  cachedKey = scryptSync(secret, "vertex-capital-gift-cards", 32);
  return cachedKey;
}

export function encryptSecret(plaintext: string): string {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, deriveKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return [
    iv.toString("base64"),
    tag.toString("base64"),
    encrypted.toString("base64"),
  ].join(":");
}

export function decryptSecret(payload: string | null | undefined): string | null {
  if (!payload) return null;

  const parts = payload.split(":");
  if (parts.length !== 3) return null;

  try {
    const [iv, tag, data] = parts;
    const decipher = createDecipheriv(ALGORITHM, deriveKey(), Buffer.from(iv!, "base64"));
    decipher.setAuthTag(Buffer.from(tag!, "base64"));
    return Buffer.concat([
      decipher.update(Buffer.from(data!, "base64")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return null;
  }
}

/** Keep only the last four characters for list views. */
export function lastFour(value: string | null | undefined): string | null {
  if (!value) return null;
  const clean = value.replace(/\s/g, "");
  if (!clean) return null;
  return clean.slice(-4);
}
