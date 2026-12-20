import "server-only";

import { env } from "@/lib/env";
import type { SendEmailInput, SendEmailResult } from "./brevo";

type ZeptoError = {
  code?: string;
  error_code?: string;
  message?: string;
};

type ZeptoResponse = {
  message?: string;
  request_id?: string;
  data?:
    | { error_code?: string; message?: string }
    | Array<{ code?: string; message?: string }>;
  error?: ZeptoError;
};

function errorText(parsed: ZeptoResponse, status: number): string {
  const nestedData = Array.isArray(parsed.data) ? undefined : parsed.data;
  const message =
    parsed.error?.message ||
    nestedData?.message ||
    parsed.message ||
    `ZeptoMail responded with ${status}`;
  const code =
    parsed.error?.code ||
    parsed.error?.error_code ||
    nestedData?.error_code;
  return code ? `${message} (${code})` : message;
}

/**
 * Send a transactional email through Zoho ZeptoMail (now Zoho CPaaS).
 *
 * The send API key never leaves the server. Open and click tracking are not
 * enabled, so every link in the message stays exactly as it was written and is
 * never rewritten through a tracking domain.
 */
export async function sendZeptomailEmail(
  input: SendEmailInput,
): Promise<SendEmailResult> {
  if (!env.zeptomailApiKey) {
    return {
      ok: false,
      skipped: true,
      error:
        "ZEPTOMAIL_API_KEY is not configured. The email was not sent. Add the key to .env.local and restart the server.",
    };
  }

  const senderEmail = input.senderEmail || env.zeptomailSenderEmail;
  if (!senderEmail) {
    return {
      ok: false,
      error:
        "ZEPTOMAIL_SENDER_EMAIL is not configured. Use an address on the domain verified in ZeptoMail.",
    };
  }

  const recipients = (Array.isArray(input.to) ? input.to : [input.to]).filter(
    Boolean,
  );
  if (!recipients.length) {
    return { ok: false, error: "No recipient provided" };
  }

  const payload: Record<string, unknown> = {
    from: {
      address: senderEmail,
      name: input.senderName || env.zeptomailSenderName,
    },
    to: recipients.map((address) => ({ email_address: { address } })),
    subject: input.subject,
    htmlbody: input.html,
  };

  if (input.text) payload.textbody = input.text;
  if (input.replyTo) payload.reply_to = [{ address: input.replyTo }];

  try {
    const response = await fetch(env.zeptomailApiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Zoho-enczapikey ${env.zeptomailApiKey}`,
      },
      body: JSON.stringify(payload),
    });

    const text = await response.text();
    let parsed: ZeptoResponse = {};
    try {
      parsed = text ? (JSON.parse(text) as ZeptoResponse) : {};
    } catch {
      parsed = { message: text };
    }

    if (!response.ok) {
      return { ok: false, error: errorText(parsed, response.status) };
    }

    return { ok: true, messageId: parsed.request_id || undefined };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown email error",
    };
  }
}
