"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { actionFail, actionOk, runAction, type ActionResult } from "@/lib/api";
import { contactFormSchema, parseWith } from "@/lib/validation/schemas";
import { sendTemplatedEmail } from "@/lib/email/send";
import { notifySupportDesk } from "@/lib/services/support-notifications";

/**
 * Public contact form.
 *
 * The enquiry is stored as a support ticket so it reaches the same inbox as
 * everything else, and a copy is emailed to the support address.
 */
export async function contactAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const parsed = parseWith(contactFormSchema, {
      name: formData.get("name"),
      email: formData.get("email"),
      subject: formData.get("subject"),
      message: formData.get("message"),
    });

    if (!parsed.success) {
      return actionFail("Please correct the highlighted fields.", parsed.errors);
    }

    const { name, email, subject, message } = parsed.data;
    const supabase = createAdminClient();

    const reference = `MSG-${Date.now().toString(36).toUpperCase()}`;

    const { data: ticket, error } = await supabase
      .from("support_tickets")
      .insert({
        reference,
        user_id: null,
        subject: `[Contact] ${subject}`,
        category: "general",
        priority: "normal",
        status: "open",
        description: `From ${name} (${email}):\n\n${message}`,
        unread_admin: 1,
      })
      .select("id")
      .single();

    if (error) {
      console.error("[contact] failed to create ticket:", error.message);
      return actionFail(
        "We could not send your message right now. Please email us directly.",
      );
    }

    await notifySupportDesk({
      userId: null,
      ticketId: ticket?.id ?? null,
      customer: `${name} (${email})`,
      dedupeKey: email.trim().toLowerCase(),
      reference,
      subject,
      category: "General enquiry",
      priority: "Normal",
      description: message,
      adminPath: `/admin/support/${ticket?.id ?? ""}`,
    });

    await sendTemplatedEmail({
      key: "support_ticket_created",
      to: email,
      vars: {
        reference,
        subject,
        category: "General enquiry",
        priority: "Normal",
        customer: name,
        description:
          "We have received your message and will reply to you shortly.",
        admin_ticket_link: `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/dashboard/support`,
      },
    });

    return actionOk(
      "Thanks — your message has been sent. We will reply as soon as we can.",
    );
  });
}
