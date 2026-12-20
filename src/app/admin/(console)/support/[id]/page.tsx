import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, LifeBuoy, Mail, UserRound } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { SupportChat } from "@/components/dashboard/support-chat";
import { AdminActionForm } from "@/components/admin/processing-forms";
import { StatusBadge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  adminFetchTicketMessagesAction,
  adminMarkTicketReadAction,
  adminReplyAction,
  updateTicketStatusAction,
} from "@/app/actions/admin";
import { withSignedAttachments } from "@/lib/services/support-attachments";
import type { SupportMessage } from "@/lib/types";
import { formatDateTime, formatRelative } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Support ticket",
  description: "An administrator view of a customer support conversation.",
};

type StatusTone = "info" | "success" | "warning" | "danger" | "neutral";

/** What each ticket status means for the desk. */
const STATUS_STATES: Record<string, { tone: StatusTone; title: string; body: string }> = {
  open: {
    tone: "info",
    title: "Open — waiting for a first reply",
    body: "The ticket has just been opened. Reply to the customer to pick it up.",
  },
  in_progress: {
    tone: "info",
    title: "In progress",
    body: "Someone on the team is working on this ticket.",
  },
  awaiting_user: {
    tone: "warning",
    title: "Awaiting the customer",
    body: "We have replied and the customer has been notified. The next reply is theirs.",
  },
  awaiting_admin: {
    tone: "warning",
    title: "Awaiting your reply",
    body: "The customer has replied, so this ticket is waiting for the desk.",
  },
  resolved: {
    tone: "success",
    title: "Resolved",
    body: "The ticket was marked as resolved. Replying to the customer puts the conversation back in play.",
  },
  closed: {
    tone: "neutral",
    title: "Closed",
    body: "This ticket is closed. Set the status back to Open to pick it up again.",
  },
};

/**
 * Reads the visitor details the public contact form stores in the ticket
 * description, because a website enquiry has no customer account.
 */
function parseEnquiry(description: string, subject: string) {
  const match = /^From\s+(.+?)\s+\(([^)]+)\):/m.exec(description ?? "");

  return {
    name: match?.[1]?.trim() ?? null,
    email: match?.[2]?.trim() ?? null,
    subject: subject.startsWith("[Contact] ")
      ? subject.slice("[Contact] ".length)
      : subject,
  };
}

export default async function AdminSupportTicketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = createAdminClient();

  const { data: ticketRow } = await supabase
    .from("support_tickets")
    // A left join: enquiries from the public contact form have no account, so
    // they must still resolve to a ticket instead of a 404.
    .select("*, profiles!left(email, first_name, last_name)")
    .eq("id", id)
    .maybeSingle();

  if (!ticketRow) notFound();

  const ticket = ticketRow as Record<string, unknown> & {
    id: string;
    reference: string;
    user_id: string | null;
    subject: string;
    category: string;
    priority: string;
    status: string;
    description: string;
    created_at: string;
    last_reply_at: string | null;
  };

  const { data: messageRows } = await supabase
    .from("support_messages")
    .select("*")
    .eq("ticket_id", ticket.id)
    .order("created_at", { ascending: true });

  const messages = await withSignedAttachments(
    (messageRows ?? []) as SupportMessage[],
  );

  const profile = ticket.profiles as unknown as {
    email?: string;
    first_name?: string;
    last_name?: string;
  } | null;

  const isEnquiry = !ticket.user_id || !profile;
  const enquiry = isEnquiry
    ? parseEnquiry(ticket.description, ticket.subject)
    : null;

  const state = STATUS_STATES[ticket.status] ?? {
    tone: "neutral" as StatusTone,
    title: ticket.status.replace(/_/g, " "),
    body: "This ticket is in a state the console does not describe yet.",
  };

  const customerName = profile
    ? [profile.first_name, profile.last_name].filter(Boolean).join(" ") ||
      profile.email
    : enquiry?.name || "Website visitor";

  return (
    <>
      <Link
        href="/admin/support"
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted transition-colors hover:text-body"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        Back to support tickets
      </Link>

      <PageHeader
        eyebrow={ticket.reference}
        title={ticket.subject}
        description={`${profile?.email ?? "Website enquiry — no customer account"} · ${ticket.category.replace(/_/g, " ")} · ${ticket.priority} priority · opened ${formatDateTime(ticket.created_at)}`}
        actions={<StatusBadge status={ticket.status} />}
      />

      <Alert tone={state.tone} title={state.title} className="mb-4">
        {state.body}
      </Alert>

      <div className="grid gap-4 xl:grid-cols-[1.8fr_1fr]">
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
              viewerRole="admin"
              replyAction={adminReplyAction}
              allowInternalNotes
              markReadAction={adminMarkTicketReadAction}
              fetchMessages={adminFetchTicketMessagesAction}
            />
          </CardContent>
        </Card>

        <div className="space-y-4">
          {isEnquiry ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserRound className="size-4 text-brand-strong" aria-hidden />
                  Website enquiry — no customer account
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-[12.5px] leading-relaxed text-muted">
                  This ticket came from the public contact form, so the visitor
                  has no account and cannot reply in the portal. Reply by email
                  or phone using the details below.
                </p>

                <dl className="mt-3.5 space-y-2.5 text-[12.5px]">
                  {[
                    { label: "Name", value: enquiry?.name ?? "—" },
                    { label: "Email", value: enquiry?.email ?? "—" },
                    { label: "Enquiry", value: enquiry?.subject ?? "—" },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-start justify-between gap-3 border-b border-line pb-2.5 last:border-0 last:pb-0"
                    >
                      <dt className="text-muted">{row.label}</dt>
                      <dd className="text-right font-medium text-body">
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                {enquiry?.email ? (
                  <a
                    href={`mailto:${enquiry.email}`}
                    className="mt-3.5 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-brand transition-colors hover:text-brand-strong"
                  >
                    <Mail className="size-3.5" aria-hidden />
                    Reply to {enquiry.name ?? "the visitor"}
                  </a>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Ticket details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-2.5 text-[12.5px]">
                {[
                  {
                    label: "Customer",
                    value: profile?.email ?? "Website enquiry (no account)",
                  },
                  { label: "Name", value: customerName },
                  { label: "Category", value: ticket.category.replace(/_/g, " ") },
                  { label: "Priority", value: ticket.priority },
                  { label: "Status", value: ticket.status.replace(/_/g, " ") },
                  {
                    label: "Opened",
                    value: formatDateTime(ticket.created_at),
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-3 border-b border-line pb-2.5 last:border-0 last:pb-0"
                  >
                    <dt className="text-muted">{row.label}</dt>
                    <dd className="text-right font-medium capitalize text-body">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Update the ticket</CardTitle>
            </CardHeader>
            <CardContent>
              <AdminActionForm
                action={updateTicketStatusAction}
                submitLabel="Update ticket"
                className="space-y-3.5"
              >
                <input type="hidden" name="ticketId" value={ticket.id} />

                <div>
                  <label className="mb-1.5 block text-[12.5px] font-medium text-body">
                    Status
                  </label>
                  <select
                    name="status"
                    defaultValue={ticket.status}
                    className="h-10 w-full rounded-[10px] border border-line bg-surface px-3 text-[13px] text-body focus:border-brand focus:outline-none"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In progress</option>
                    <option value="awaiting_user">Awaiting customer</option>
                    <option value="awaiting_admin">Awaiting reply</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[12.5px] font-medium text-body">
                    Priority
                  </label>
                  <select
                    name="priority"
                    defaultValue={ticket.priority}
                    className="h-10 w-full rounded-[10px] border border-line bg-surface px-3 text-[13px] text-body focus:border-brand focus:outline-none"
                  >
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </AdminActionForm>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
