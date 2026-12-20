"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUser } from "@/lib/supabase/server";
import { actionFail, actionOk, runAction, type ActionResult } from "@/lib/api";
import { parseWith, ticketReplySchema, ticketSchema } from "@/lib/validation/schemas";
import { sendTemplatedEmail } from "@/lib/email/send";
import { env } from "@/lib/env";
import { appUrl } from "@/lib/services/origin";
import { notifySupportDesk } from "@/lib/services/support-notifications";
import { withSignedAttachments } from "@/lib/services/support-attachments";
import type { SupportMessage } from "@/lib/types";

async function currentUser() {
  const user = await getUser();
  if (!user) throw new Error("You need to sign in to continue.");
  return user;
}

function reference(prefix: string) {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;
}

/* -------------------------------------------------------------------------- */
/* Live messages                                                               */
/* -------------------------------------------------------------------------- */

/**
 * Load the full conversation for polling. This keeps the chat instant on every
 * deployment, including browsers where Realtime is unavailable.
 */
export async function fetchTicketMessagesAction(
  ticketId: string,
): Promise<ActionResult<SupportMessage[]>> {
  return runAction(async () => {
    const user = await currentUser();
    const supabase = createAdminClient();

    const { data: ticket } = await supabase
      .from("support_tickets")
      .select("id")
      .eq("id", ticketId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!ticket) return actionFail("That ticket could not be found.");

    const { data } = await supabase
      .from("support_messages")
      .select("*")
      .eq("ticket_id", ticketId)
      .eq("is_internal_note", false)
      .order("created_at", { ascending: true });

    const messages = await withSignedAttachments(
      ((data ?? []) as SupportMessage[]).filter(
        (message) => !message.is_internal_note,
      ),
    );

    return actionOk("Messages loaded.", messages);
  });
}

/* -------------------------------------------------------------------------- */
/* Create a ticket                                                             */
/* -------------------------------------------------------------------------- */

export async function createTicketAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult<string>> {
  return runAction(async () => {
    const user = await currentUser();

    const parsed = parseWith(ticketSchema, {
      subject: formData.get("subject"),
      category: formData.get("category"),
      priority: formData.get("priority"),
      description: formData.get("description"),
      attachments: formData.getAll("attachments").filter(Boolean) as string[],
    });

    if (!parsed.success) {
      return actionFail("Please correct the highlighted fields.", parsed.errors);
    }

    const { subject, category, priority, description } = parsed.data;
    const attachments = parsed.data.attachments ?? [];

    const supabase = createAdminClient();
    const ref = reference("TKT");

    const { data: ticket, error } = await supabase
      .from("support_tickets")
      .insert({
        reference: ref,
        user_id: user.id,
        subject,
        category,
        priority,
        description,
        status: "open",
        unread_admin: 1,
      })
      .select("id")
      .single();

    if (error) {
      console.error("[support] ticket insert failed:", error.message);
      return actionFail("We could not open your ticket. Please try again.");
    }

    const { data: message, error: messageError } = await supabase
      .from("support_messages")
      .insert({
        ticket_id: ticket.id,
        sender_id: user.id,
        sender_type: "user",
        sender_name:
          formData.get("senderName")?.toString() ||
          user.email?.split("@")[0] ||
          "Customer",
        body: description,
      })
      .select("id")
      .single();

    if (messageError) {
      console.error("[support] message insert failed:", messageError.message);
      return actionFail("We could not open your ticket. Please try again.");
    }

    if (attachments.length) {
      await supabase.from("support_attachments").insert(
        attachments.map((path) => ({
          ticket_id: ticket.id,
          message_id: message.id,
          file_name: path.split("/").pop() ?? "attachment",
          file_path: path,
          uploaded_by: user.id,
        })),
      );
    }

    await supabase
      .from("support_tickets")
      .update({ last_reply_at: new Date().toISOString(), last_reply_by: "user" })
      .eq("id", ticket.id);

    await notifySupportDesk({
      userId: user.id,
      ticketId: ticket.id,
      customer: user.email ?? "",
      dedupeKey: user.id,
      reference: ref,
      subject,
      category,
      priority,
      description,
      adminPath: `/admin/support/${ticket.id}`,
    });

    revalidatePath("/dashboard/support");

    return actionOk(`Ticket ${ref} opened. Our team will reply here.`, ticket.id);
  });
}

/* -------------------------------------------------------------------------- */
/* Reply to a ticket                                                           */
/* -------------------------------------------------------------------------- */

export async function replyToTicketAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await currentUser();
    const ticketId = String(formData.get("ticketId") ?? "");

    if (!ticketId) return actionFail("That ticket could not be found.");

    const parsed = parseWith(ticketReplySchema, {
      body: formData.get("body"),
      attachments: formData.getAll("attachments").filter(Boolean) as string[],
    });

    if (!parsed.success) {
      return actionFail("Please write a message before sending.", parsed.errors);
    }

    const attachments = parsed.data.attachments ?? [];

    const supabase = createAdminClient();

    const { data: ticket } = await supabase
      .from("support_tickets")
      .select("id, user_id, reference, subject, status, category, priority")
      .eq("id", ticketId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!ticket) {
      return actionFail("That ticket could not be found.");
    }

    if (ticket.status === "closed" || ticket.status === "resolved") {
      return actionFail(
        ticket.status === "resolved"
          ? "This ticket has been resolved, so replies are closed. Reopen the ticket if you need more help."
          : "This ticket is closed. Open a new ticket or contact us for help.",
      );
    }

    const { data: message, error } = await supabase
      .from("support_messages")
      .insert({
        ticket_id: ticket.id,
        sender_id: user.id,
        sender_type: "user",
        sender_name: user.email?.split("@")[0] ?? "Customer",
        body: parsed.data.body,
        read_by_user_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (error) {
      console.error("[support] message insert failed:", error.message);
      return actionFail("Your message could not be sent. Please try again.");
    }

    // Attachments travel with the message. A failure here must not look like a
    // successful upload, so the customer is told what happened.
    let attachmentsFailed = false;

    if (attachments.length) {
      const { error: attachmentError } = await supabase
        .from("support_attachments")
        .insert(
          attachments.map((path) => ({
            ticket_id: ticket.id,
            message_id: message.id,
            file_name: path.split("/").pop() ?? "attachment",
            file_path: path,
            uploaded_by: user.id,
          })),
        );

      if (attachmentError) {
        attachmentsFailed = true;
        console.error(
          "[support] attachment insert failed:",
          attachmentError.message,
        );
      }
    }

    await supabase
      .from("support_tickets")
      .update({
        status:
          ticket.status === "awaiting_user" ? "awaiting_admin" : ticket.status,
        last_reply_at: new Date().toISOString(),
        last_reply_by: "user",
        unread_admin: 1,
      })
      .eq("id", ticket.id);

    // The desk is told that the customer wrote, unless they have already
    // been told about this customer in the last hour.
    await notifySupportDesk({
      userId: user.id,
      ticketId: ticket.id,
      customer: user.email ?? "",
      dedupeKey: user.id,
      reference: ticket.reference,
      subject: ticket.subject,
      category: ticket.category,
      priority: ticket.priority,
      description: parsed.data.body.slice(0, 500),
      adminPath: `/admin/support/${ticket.id}`,
    });

    revalidatePath(`/dashboard/support/${ticket.id}`);
    revalidatePath("/dashboard/support");

    return actionOk(
      attachmentsFailed
        ? "Your message has been sent, but the attached files could not be saved. Please send them again in a new message."
        : "Your message has been sent.",
    );
  });
}

/* -------------------------------------------------------------------------- */
/* Resolve / close / reopen                                                    */
/* -------------------------------------------------------------------------- */

export async function resolveTicketAction(ticketId: string): Promise<void> {
  await runAction(async () => {
    const user = await currentUser();
    const supabase = createAdminClient();

    const { data: ticket } = await supabase
      .from("support_tickets")
      .select("id, reference, status")
      .eq("id", ticketId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!ticket) return actionFail("That ticket could not be found.");

    await supabase
      .from("support_tickets")
      .update({
        status: "resolved",
        resolved_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", ticket.id);

    await sendTemplatedEmail({
      key: "support_resolved",
      to: user.email ?? "",
      userId: user.id,
      ticketId: ticket.id,
      vars: {
        reference: ticket.reference,
        ticket_link: await appUrl(`/dashboard/support/${ticket.id}`),
      },
    });

    revalidatePath(`/dashboard/support/${ticket.id}`);
    revalidatePath("/dashboard/support");

    return actionOk("This ticket has been marked as resolved.");
  });
}

export async function closeTicketAction(
  ticketId: string,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await currentUser();
    const supabase = createAdminClient();

    const { data: ticket } = await supabase
      .from("support_tickets")
      .select("id, reference, subject, status")
      .eq("id", ticketId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!ticket) return actionFail("That ticket could not be found.");
    if (ticket.status === "closed") {
      return actionFail("This ticket is already closed.");
    }

    const now = new Date().toISOString();

    const { error } = await supabase
      .from("support_tickets")
      .update({ status: "closed", closed_at: now, updated_at: now })
      .eq("id", ticket.id);

    if (error) {
      console.error("[support] ticket close failed:", error.message);
      return actionFail("The ticket could not be closed. Please try again.");
    }

    // Tell the desk that the customer has finished with the conversation, so
    // nobody picks the ticket up again.
    revalidatePath(`/dashboard/support/${ticket.id}`);
    revalidatePath("/dashboard/support");

    return actionOk("This ticket has been closed.");
  });
}

export async function reopenTicketAction(ticketId: string): Promise<void> {
  await runAction(async () => {
    const user = await currentUser();
    const supabase = createAdminClient();

    const { data: ticket } = await supabase
      .from("support_tickets")
      .select("id, reference, status, subject, category, priority")
      .eq("id", ticketId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!ticket) return actionFail("That ticket could not be found.");
    if (ticket.status !== "resolved" && ticket.status !== "closed") {
      return actionFail("Only a resolved ticket can be reopened.");
    }

    await supabase
      .from("support_tickets")
      .update({
        status: "open",
        resolved_at: null,
        closed_at: null,
        reopened_count: 1,
        updated_at: new Date().toISOString(),
      })
      .eq("id", ticket.id);

    await notifySupportDesk({
      userId: user.id,
      ticketId: ticket.id,
      customer: user.email ?? "A customer",
      dedupeKey: user.id,
      reference: ticket.reference,
      subject: `Ticket ${ticket.reference} was reopened`,
      category: ticket.category,
      priority: ticket.priority,
      description: `The customer reopened "${ticket.subject}".`,
      adminPath: `/admin/support/${ticket.id}`,
    });

    revalidatePath(`/dashboard/support/${ticket.id}`);
    revalidatePath("/dashboard/support");

    return actionOk("This ticket has been reopened.");
  });
}

/* -------------------------------------------------------------------------- */
/* Mark a conversation as read                                                */
/* -------------------------------------------------------------------------- */

/**
 * Record that the customer has opened the conversation.
 *
 * The scheduled reminder job sends the reply email only when this has not
 * happened within an hour of the administrator's reply, so the reading state
 * of each message — not the age of the ticket — decides whether an email is
 * sent.
 */
export async function markTicketReadAction(
  ticketId: string,
): Promise<ActionResult<number>> {
  return runAction(async () => {
    const user = await currentUser();
    const supabase = createAdminClient();

    const { data: ticket } = await supabase
      .from("support_tickets")
      .select("id, user_id, unread_user")
      .eq("id", ticketId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!ticket) {
      return actionFail("That ticket could not be found.");
    }

    const now = new Date().toISOString();

    const { data: updated, error } = await supabase
      .from("support_messages")
      .update({ read_by_user_at: now })
      .eq("ticket_id", ticket.id)
      .eq("sender_type", "admin")
      .is("read_by_user_at", null)
      .select("id");

    if (error) {
      console.error("[support] mark read failed:", error.message);
      return actionFail("The conversation could not be marked as read.");
    }

    await supabase
      .from("support_tickets")
      .update({ unread_user: 0, updated_at: now })
      .eq("id", ticket.id);

    await supabase
      .from("notifications")
      .update({ read_at: now })
      .eq("user_id", user.id)
      .eq("type", "support")
      .is("read_at", null);

    revalidatePath(`/dashboard/support/${ticket.id}`);
    revalidatePath("/dashboard/support");

    return actionOk("Conversation marked as read.", updated?.length ?? 0);
  });
}
