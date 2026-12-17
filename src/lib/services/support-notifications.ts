import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { sendTemplatedEmail } from "@/lib/email/send";
import { getSetting } from "@/lib/services/settings";
import { appUrl } from "@/lib/services/origin";

/**
 * Telling the support desk that a customer needs help.
 *
 * Only support conversations reach the desk. A deposit, an investment, a
 * withdrawal or a gift card never does — those are reviewed in the console,
 * and the customer is told about their own request by email.
 *
 * A customer who writes again within the hour is continuing the same
 * conversation: the desk heard about the first message, and the ones that
 * follow are left as a follow-up on the same ticket. A message that comes
 * more than two hours after the last one is a new conversation, and the desk
 * hears about it again.
 */

/** A second message inside this window is a follow-up, not a new conversation. */
const FOLLOW_UP_MINUTES = 60;

export interface SupportDeskNotice {
  /** The customer, when they have an account. */
  userId?: string | null;
  /** The ticket the conversation belongs to. */
  ticketId?: string | null;
  /** Who the customer is, for the desk. */
  customer: string;
  /** Identifies the customer for the follow-up rule: the account, or the address. */
  dedupeKey: string;
  reference: string;
  subject: string;
  category: string;
  priority: string;
  description: string;
  /** Where the desk opens the conversation. */
  adminPath: string;
}

/**
 * Notifies the support desk, unless the customer has already been reported
 * within the follow-up window.
 */
export async function notifySupportDesk(
  notice: SupportDeskNotice,
): Promise<{ sent: boolean; reason?: string }> {
  const supabase = createAdminClient();

  try {
    const { data: last } = await supabase
      .from("email_logs")
      .select("sent_at, created_at")
      .eq("template_key", "support_ticket_created")
      .eq("meta->>dedupe_key", notice.dedupeKey)
      .eq("status", "sent")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (last) {
      const sentAt = new Date(last.sent_at ?? last.created_at).getTime();
      const ageMinutes = (Date.now() - sentAt) / 60000;

      if (ageMinutes < FOLLOW_UP_MINUTES) {
        return { sent: false, reason: "follow_up" };
      }
    }
  } catch (error) {
    // If the log cannot be read, the desk is told anyway: a duplicate email is
    // a smaller problem than a customer nobody answers.
    console.error("[support] could not read the email log:", error);
  }

  const supportEmail = await getSetting<string>(
    "support_email",
    "fridaysimon57@gmail.com",
  );

  const result = await sendTemplatedEmail({
    key: "support_ticket_created",
    to: supportEmail,
    userId: notice.userId ?? null,
    ticketId: notice.ticketId ?? null,
    meta: { dedupe_key: notice.dedupeKey },
    vars: {
      reference: notice.reference,
      subject: notice.subject,
      category: notice.category,
      priority: notice.priority,
      customer: notice.customer,
      description: notice.description,
      admin_ticket_link: await appUrl(notice.adminPath),
    },
  });

  return { sent: result.sent, reason: result.error };
}
