import { assertCronSecret, cronOk } from "@/lib/cron/guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendTemplatedEmail } from "@/lib/email/send";
import { env } from "@/lib/env";
import { jsonError } from "@/lib/api";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Scheduled support reply reminders.
 *
 * An administrator's reply is shown to the customer inside the platform
 * immediately. The email is only sent when the customer has still not opened
 * the conversation one hour after the reply was written — the rule is based on
 * the message's own reading status (`read_by_user_at`), never on the age of
 * the ticket. Each reminder is sent once, tracked through the email log.
 */
export async function GET(request: Request) {
  const denied = assertCronSecret(request);
  if (denied) return denied;

  const supabase = createAdminClient();

  const cutoff = new Date(Date.now() - 60 * 60 * 1000).toISOString();

  const { data: messages, error } = await supabase
    .from("support_messages")
    .select("id, ticket_id, body, sender_name, created_at, read_by_user_at")
    .eq("sender_type", "admin")
    .eq("is_internal_note", false)
    .is("read_by_user_at", null)
    .lte("created_at", cutoff)
    .limit(200);

  if (error) {
    console.error("[cron] support reminder query failed:", error.message);
    return jsonError(error.message, 500);
  }

  const candidates = messages ?? [];
  if (!candidates.length) {
    return cronOk({ considered: 0, sent: 0, skipped: 0 });
  }

  // Do not send the same reminder twice.
  const messageIds = candidates.map((message) => message.id);
  const { data: alreadySent } = await supabase
    .from("email_logs")
    .select("meta")
    .eq("template_key", "support_reply")
    .eq("status", "sent")
    .in("meta->>message_id", messageIds);

  const sentMessageIds = new Set(
    (alreadySent ?? []).map(
      (row) => (row.meta as unknown as { message_id?: string })?.message_id ?? "",
    ),
  );

  let sent = 0;
  let skipped = 0;

  for (const message of candidates) {
    if (sentMessageIds.has(message.id)) {
      skipped += 1;
      continue;
    }

    const { data: ticket } = await supabase
      .from("support_tickets")
      .select("id, reference, user_id, status")
      .eq("id", message.ticket_id)
      .maybeSingle();

    if (!ticket || !ticket.user_id) {
      skipped += 1;
      continue;
    }

    if (ticket.status === "resolved" || ticket.status === "closed") {
      skipped += 1;
      continue;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("email, first_name")
      .eq("id", ticket.user_id)
      .maybeSingle();

    if (!profile?.email) {
      skipped += 1;
      continue;
    }

    const result = await sendTemplatedEmail({
      key: "support_reply",
      to: profile.email,
      userId: ticket.user_id,
      ticketId: ticket.id,
      vars: {
        reference: ticket.reference,
        reply: message.body,
        ticket_link: `${env.appUrl}/dashboard/support/${ticket.id}`,
        first_name: profile.first_name ?? "there",
      },
      meta: { message_id: message.id },
    });

    if (result.sent) sent += 1;
    else skipped += 1;
  }

  return cronOk({ considered: candidates.length, sent, skipped });
}
