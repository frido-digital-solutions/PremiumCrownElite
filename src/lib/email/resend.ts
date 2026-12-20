import "server-only";

import { env } from "@/lib/env";
import type { SendEmailInput, SendEmailResult } from "./brevo";

type ResendError = {
  message?: string;
  name?: string;
  statusCode?: number;
};

type ResendResponse = {
  id?: string;
  message?: string;
  name?: string;
  statusCode?: number;
  error?: ResendError | string;
};

function errorText(parsed: ResendResponse, status: number): string {
  if (typeof parsed.error === "string") return parsed.error;
  const nested = parsed.error as ResendError | undefined;
  const message =
    nested?.message || parsed.message || `Resend responded with ${status}`;
  const name = nested?.name || parsed.name;
  return name ? `${message} (${name})` : message;
}

/**
 * Send a transactional email through Resend (resend.com).
 *
 * Resend grants production access immediately on signup (no manual review),
 * offers a free tier (3,000 emails/month) and does not rewrite links. The
 * API key never leaves the server.
 */
export async function sendResendEmail(
  input: SendEmailInput,
): Promise<SendEmailResult> {
  if (!env.resendApiKey) {
    return {
      ok: false,
      skipped: true,
      error:
        "RESEND_API_KEY is not configured. The email was not sent. Add the key to .env.local and restart the server.",
    };
  }

  const senderEmail = input.senderEmail || env.resendSenderEmail;
  if (!senderEmail) {
    return {
      ok: false,
      error:
        "RESEND_SENDER_EMAIL is not configured. Use an address on a domain verified in Resend.",
    };
  }

  const senderName = input.senderName || env.resendSenderName;
  const from = senderName ? `${senderName} <${senderEmail}>` : senderEmail;

  const recipients = (Array.isArray(input.to) ? input.to : [input.to]).filter(
    Boolean,
  );
  if (!recipients.length) {
    return { ok: false, error: "No recipient provided" };
  }

  const payload: Record<string, unknown> = {
    from,
    to: recipients,
    subject: input.subject,
    html: input.html,
  };

  if (input.text) payload.text = input.text;
  if (input.replyTo) payload.reply_to = input.replyTo;

  try {
    const response = await fetch(env.resendApiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${env.resendApiKey}`,
        // Resend rejects requests without a User-Agent with HTTP 403 (code 1010).
        "User-Agent": "PremiumCrownElite/1.0",
      },
      body: JSON.stringify(payload),
    });

    const text = await response.text();
    let parsed: ResendResponse = {};
    try {
      parsed = text ? (JSON.parse(text) as ResendResponse) : {};
    } catch {
      parsed = { message: text };
    }

    if (!response.ok) {
      return { ok: false, error: errorText(parsed, response.status) };
    }

    return { ok: true, messageId: parsed.id || undefined };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown email error",
    };
  }
}