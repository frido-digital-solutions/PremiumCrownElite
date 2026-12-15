import "server-only";

import { env } from "@/lib/env";

export interface SendEmailInput {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  senderName?: string;
  senderEmail?: string;
  replyTo?: string;
}

export interface SendEmailResult {
  ok: boolean;
  messageId?: string;
  error?: string;
  skipped?: boolean;
}

/**
 * Send a transactional email through the Brevo (Sendinblue) API.
 * The API key never leaves the server.
 */
export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  if (!env.brevoApiKey) {
    return {
      ok: false,
      skipped: true,
      error:
        "BREVO_API_KEY is not configured. The email was not sent. Add the key to .env.local and restart the server.",
    };
  }

  const senderEmail =
    input.senderEmail ||
    env.brevoSenderEmail ||
    process.env.BREVO_SENDER_EMAIL ||
    "";

  const recipients = Array.isArray(input.to) ? input.to : [input.to];
  const validRecipients = recipients.filter(Boolean);
  if (!validRecipients.length) {
    return { ok: false, error: "No recipient provided" };
  }

  const payload: Record<string, unknown> = {
    sender: {
      name: input.senderName || env.brevoSenderName,
      email: senderEmail || "fridaysimon57@gmail.com",
    },
    to: validRecipients.map((email) => ({ email })),
    subject: input.subject,
    htmlContent: input.html,
  };

  if (input.text) payload.textContent = input.text;
  if (input.replyTo) payload.replyTo = { email: input.replyTo };

  // Note: Brevo's optional "tags" parameter is deliberately not sent. The
  // transactional-email endpoint rejects it on this account with
  // "Please provide valid tags values" (invalid_parameter) for every tag
  // shape, which fails the whole send. Template attribution is stored in the
  // email_logs table instead, where the admin console can filter on it.

  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "api-key": env.brevoApiKey,
      },
      body: JSON.stringify(payload),
    });

    const text = await response.text();
    let parsed: { messageId?: string; code?: string; message?: string } = {};
    try {
      parsed = text ? JSON.parse(text) : {};
    } catch {
      parsed = { message: text };
    }

    if (!response.ok) {
      return {
        ok: false,
        error: parsed.message || `Brevo responded with ${response.status}`,
      };
    }

    return { ok: true, messageId: parsed.messageId };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown email error",
    };
  }
}
