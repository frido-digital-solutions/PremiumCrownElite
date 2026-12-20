import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, LifeBuoy } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { SupportChat, TicketCloseControl } from "@/components/dashboard/support-chat";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { getSessionProfile } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  closeTicketAction,
  fetchTicketMessagesAction,
  reopenTicketAction,
  replyToTicketAction,
  resolveTicketAction,
} from "@/app/actions/support";
import { withSignedAttachments } from "@/lib/services/support-attachments";
import type { SupportMessage, SupportTicket } from "@/lib/types";
import { formatDateTime, formatRelative } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Support ticket",
  description: "A support conversation with the Premium Crown Elite team.",
};

/** Statuses in which the customer can no longer send a reply. */
const CLOSED_STATUSES = ["resolved", "closed"];

export default async function SupportTicketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user } = await getSessionProfile();
  if (!user) return null;

  const supabase = createAdminClient();

  const { data: ticketRow } = await supabase
    .from("support_tickets")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!ticketRow) notFound();

  const ticket = ticketRow as SupportTicket;

  const { data: messageRows } = await supabase
    .from("support_messages")
    .select("*")
    .eq("ticket_id", ticket.id)
    // Internal notes are for the support team only and must never be sent to
    // the customer's browser, even as hidden props.
    .eq("is_internal_note", false)
    .order("created_at", { ascending: true });

  const messages = await withSignedAttachments(
    ((messageRows ?? []) as SupportMessage[]).filter(
      (message) => !message.is_internal_note,
    ),
  );

  const conversationClosed = CLOSED_STATUSES.includes(ticket.status);

  return (
    <>
      <Link
        href="/dashboard/support"
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted transition-colors hover:text-body"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        Back to support centre
      </Link>

      <PageHeader
        eyebrow={ticket.reference}
        title={ticket.subject}
        description={`Opened ${formatDateTime(ticket.created_at)} · ${ticket.category.replace(/_/g, " ")} · ${ticket.priority} priority`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={ticket.status} />
            {ticket.status === "resolved" || ticket.status === "closed" ? (
              <form action={reopenTicketAction.bind(null, ticket.id)}>
                <Button type="submit" variant="secondary" size="sm">
                  Reopen
                </Button>
              </form>
            ) : (
              <form action={resolveTicketAction.bind(null, ticket.id)}>
                <Button type="submit" variant="secondary" size="sm">
                  Mark resolved
                </Button>
              </form>
            )}
            {conversationClosed ? null : (
              <TicketCloseControl
                ticketId={ticket.id}
                closeAction={closeTicketAction}
              />
            )}
          </div>
        }
      />

      {ticket.status === "resolved" ? (
        <Alert
          tone="success"
          title="This ticket has been resolved"
          className="mb-4"
        >
          Our team has marked the ticket as resolved, so replies are closed. If
          the answer was not complete, reopen the ticket and we will continue.
        </Alert>
      ) : null}

      {ticket.status === "closed" ? (
        <Alert tone="neutral" title="This ticket is closed" className="mb-4">
          The conversation is closed and no further replies can be sent. Reopen
          the ticket if you still need help from our team.
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LifeBuoy className="size-4 text-brand-strong" aria-hidden />
            Conversation
          </CardTitle>
          {ticket.last_reply_at ? (
            <p className="text-[12px] text-muted">
              Last reply {formatRelative(ticket.last_reply_at)}
            </p>
          ) : null}
        </CardHeader>
        <CardContent className="p-0">
          <SupportChat
            ticketId={ticket.id}
            initialMessages={messages}
            canReply={!conversationClosed}
            viewerRole="user"
            replyAction={replyToTicketAction}
            fetchMessages={fetchTicketMessagesAction}
          />
        </CardContent>
      </Card>
    </>
  );
}
