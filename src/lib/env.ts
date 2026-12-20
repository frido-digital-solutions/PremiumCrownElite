/**
 * Environment configuration.
 *
 * Values are read lazily so that `next build` can compile the project before
 * credentials exist. Calling a client factory without the relevant variable
 * throws a clear, actionable error at the point of use.
 */

export const APP_NAME = "Premium Crown Elite";

function read(name: string): string {
  return (process.env[name] ?? "").trim();
}

function readNumber(name: string, fallback: number): number {
  const parsed = Number(process.env[name]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const env = {
  get supabaseUrl() {
    return read("NEXT_PUBLIC_SUPABASE_URL");
  },
  get supabaseAnonKey() {
    return read("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  },
  get supabaseServiceRoleKey() {
    return read("SUPABASE_SERVICE_ROLE_KEY");
  },
  get appUrl() {
    return read("NEXT_PUBLIC_APP_URL") || "http://localhost:3000";
  },
  get resendApiKey() {
    return read("RESEND_API_KEY");
  },
  get resendApiUrl() {
    return read("RESEND_API_URL") || "https://api.resend.com/emails";
  },
  get resendSenderName() {
    return read("RESEND_SENDER_NAME") || APP_NAME;
  },
  get resendSenderEmail() {
    return read("RESEND_SENDER_EMAIL");
  },
  get zeptomailApiKey() {
    return read("ZEPTOMAIL_API_KEY");
  },
  get zeptomailApiUrl() {
    return (
      read("ZEPTOMAIL_API_URL") || "https://cpaas.zoho.com/v1.1/email"
    );
  },
  get zeptomailSenderName() {
    return read("ZEPTOMAIL_SENDER_NAME") || APP_NAME;
  },
  get zeptomailSenderEmail() {
    return read("ZEPTOMAIL_SENDER_EMAIL");
  },
  /** Resend is primary (instant signup, no review). ZeptoMail then Brevo are fallbacks. */
  get emailProvider(): "resend" | "zeptomail" | "brevo" {
    if (read("RESEND_API_KEY")) return "resend";
    if (read("ZEPTOMAIL_API_KEY")) return "zeptomail";
    return "brevo";
  },
  get brevoApiKey() {
    return read("BREVO_API_KEY");
  },
  get brevoSenderName() {
    return read("BREVO_SENDER_NAME") || APP_NAME;
  },
  get brevoSenderEmail() {
    return read("BREVO_SENDER_EMAIL");
  },
  get encryptionKey() {
    return read("ENCRYPTION_KEY");
  },
  get cronSecret() {
    return read("CRON_SECRET");
  },
  get adminSessionTtlHours() {
    return readNumber("ADMIN_SESSION_TTL_HOURS", 12);
  },
  get blockchairApiKey() {
    return read("BLOCKCHAIR_API_KEY");
  },
  get etherscanApiKey() {
    return read("ETHERSCAN_API_KEY");
  },
  get trongridApiKey() {
    return read("TRONGRID_API_KEY");
  },
  get isResendConfigured() {
    return Boolean(read("RESEND_API_KEY"));
  },
  get isZeptomailConfigured() {
    return Boolean(read("ZEPTOMAIL_API_KEY"));
  },
  get isBrevoConfigured() {
    return Boolean(read("BREVO_API_KEY"));
  },
  get isEncryptionConfigured() {
    return Boolean(read("ENCRYPTION_KEY"));
  },
  get isCryptoVerificationConfigured() {
    return Boolean(
      read("BLOCKCHAIR_API_KEY") ||
        read("ETHERSCAN_API_KEY") ||
        read("TRONGRID_API_KEY"),
    );
  },
};

export type ServerEnv = typeof env;

/** Public values that are safe to reference in client components. */
export const publicEnv = {
  supabaseUrl: read("NEXT_PUBLIC_SUPABASE_URL"),
  supabaseAnonKey: read("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  appUrl: read("NEXT_PUBLIC_APP_URL") || "http://localhost:3000",
};

/**
 * Throws with an actionable message when a required credential is missing.
 */
export function requireEnv(
  value: string,
  name: string,
  hint: string,
): string {
  if (!value) {
    throw new Error(
      `${name} is not configured. ${hint} See .env.example for the full list.`,
    );
  }
  return value;
}
