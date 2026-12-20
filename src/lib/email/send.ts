import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail as sendBrevoEmail } from "./brevo";
import { sendZeptomailEmail } from "./zeptomail";
import { sendResendEmail } from "./resend";
import { env } from "@/lib/env";
import { EMAIL_TEMPLATES, renderTemplate, type TemplateVars } from "./templates";

export interface SendTemplatedEmailInput {
  key: string;
  to: string | string[];
  vars: TemplateVars;
  userId?: string | null;
  ticketId?: string | null;
  /** Overrides the recipient name used in the greeting. */
  name?: string | null;
  /** Set to false to record the attempt without sending (e.g. user opted out). */
  send?: boolean;
  /** Extra metadata stored on the email log row, used for de-duplication. */
  meta?: Record<string, unknown>;
}

export interface SendTemplatedEmailResult {
  sent: boolean;
  skipped?: boolean;
  error?: string;
  subject?: string;
}

/**
 * Variables every template can rely on.
 *
 * `support_email` is injected into the footer of every message so the
 * contact address always reflects the live platform setting rather than a
 * hard-coded value.
 */
async function globalTemplateVars(): Promise<TemplateVars> {
  try {
    const supabase = createAdminClient();
    const { data } = await supabase
      .from("platform_settings")
      .select("value")
      .eq("key", "support_email")
      .maybeSingle();

    const value = data?.value;
    const supportEmail =
      typeof value === "string" && value.trim() ? value.trim() : "";

    return {
      logo_url: `${env.appUrl}/mark.png`,
      ...(supportEmail ? { support_email: supportEmail } : {}),
    };
  } catch {
    return { logo_url: `${env.appUrl}/mark.png` };
  }
}

/**
 * Send a templated transactional email.
 *
 * Administrator-edited templates take priority over the built-in ones. Every
 * attempt — sent, skipped or failed — is written to email_logs so the admin
 * console can show what was sent and what failed.
 */
export async function sendTemplatedEmail(
  input: SendTemplatedEmailInput,
): Promise<SendTemplatedEmailResult> {
  const supabase = createAdminClient();

  const { data: templateRow } = await supabase
    .from("email_templates")
    .select("key, subject, html_body, text_body, is_active")
    .eq("key", input.key)
    .maybeSingle();

  const builtIn = EMAIL_TEMPLATES[input.key];

  const useOverride = Boolean(
    templateRow && templateRow.is_active && templateRow.html_body && templateRow.html_body.trim(),
  );

  const subjectTemplate = useOverride
    ? templateRow!.subject
    : (builtIn?.subject ?? input.key);

  const htmlTemplate = useOverride
    ? templateRow!.html_body
    : (builtIn?.html ?? `<p>${input.key}</p>`);

  const textTemplate = useOverride
    ? (templateRow!.text_body ?? builtIn?.text ?? "")
    : (builtIn?.text ?? "");

  const vars: TemplateVars = {
    first_name: input.name ?? "",
    ...(await globalTemplateVars()),
    ...input.vars,
  };

  const subject = renderTemplate(subjectTemplate, vars);
  const html = renderTemplate(htmlTemplate, vars);
  const text = textTemplate ? renderTemplate(textTemplate, vars) : undefined;

  const recipients = Array.isArray(input.to) ? input.to : [input.to];
  const primaryRecipient = recipients[0] ?? "";

  // Resend is primary (instant signup, no review). ZeptoMail then Brevo are
  // fallbacks, used only when the Resend key is not configured.
  const provider = env.emailProvider;
  const deliver =
    provider === "resend"
      ? sendResendEmail
      : provider === "zeptomail"
        ? sendZeptomailEmail
        : sendBrevoEmail;

  // Log the attempt first so nothing is lost if the provider call fails.
  const { data: logRow } = await supabase
    .from("email_logs")
    .insert({
      to_email: primaryRecipient,
      template_key: input.key,
      subject,
      status: "queued",
      provider,
      user_id: input.userId ?? null,
      ticket_id: input.ticketId ?? null,
      meta: { recipients, ...(input.meta ?? {}) },
    })
    .select("id")
    .single();

  const logId = logRow?.id;

  if (input.send === false) {
    await supabase
      .from("email_logs")
      .update({
        status: "skipped",
        error: "Delivery skipped for this recipient.",
        sent_at: new Date().toISOString(),
      })
      .eq("id", logId ?? "");

    return { sent: false, skipped: true, subject };
  }

  const result = await deliver({
    to: recipients,
    subject,
    html,
    text,
  });

  await supabase
    .from("email_logs")
    .update({
      status: result.skipped ? "skipped" : result.ok ? "sent" : "failed",
      provider_message_id: result.messageId ?? null,
      error: result.error ?? null,
      sent_at: result.ok ? new Date().toISOString() : null,
    })
    .eq("id", logId ?? "");

  if (!result.ok) {
    console.error(`[email] ${input.key} to ${primaryRecipient}: ${result.error}`);
  }

  return {
    sent: result.ok,
    skipped: result.skipped,
    error: result.error,
    subject,
  };
}
