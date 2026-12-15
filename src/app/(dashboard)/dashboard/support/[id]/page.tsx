import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, LifeBuoy } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { SupportChat } from "@/components/dashboard/support-chat";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { getSessionProfile } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { reopenTicketAction, resolveTicketAction } from "@/app/actions/support";
import type { SupportMessage, SupportTicket } from "@/lib/types";
import { formatDateTime, formatRelative } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Support ticket",
  description: "A support conversation with the Premium Crown Elite team.",
};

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
    .order("created_at", { ascending: true });

  const messages = (messageRows ?? []) as SupportMessage[];

  // Mark any administrator replies the customer has now seen.
  const unread = messages.filter(
    (message) =>
      message.sender_type === "admin" && !message.read_by_user_at,
  );

  if (unread.length) {
    await supabase
      .from("support_messages")
      .update({ read_by_user_at: new Date().toISOString() })
      .eq("ticket_id", ticket.id)
      .eq("sender_type", "admin")
      .is("read_by_user_at", null);

    await supabase
      .from("support_tickets")
      .update({ unread_user: 0 })
      .eq("id", ticket.id);
  }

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
          <div className="flex items-center gap-2">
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
          </div>
        }
      />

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
            canReply={ticket.status !== "closed"}
            viewerRole="user"
          />
        </CardContent>
      </Card>
    </>
  );
}
