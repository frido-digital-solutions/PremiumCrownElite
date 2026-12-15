import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, LifeBuoy } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { SupportChat } from "@/components/dashboard/support-chat";
import { AdminActionForm } from "@/components/admin/processing-forms";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createAdminClient } from "@/lib/supabase/admin";
import { updateTicketStatusAction } from "@/app/actions/admin";
import { formatDateTime, formatRelative } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Support ticket",
  description: "An administrator view of a customer support conversation.",
};

export default async function AdminSupportTicketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = createAdminClient();

  const { data: ticketRow } = await supabase
    .from("support_tickets")
    .select("*, profiles!inner(email, first_name, last_name)")
    .eq("id", id)
    .maybeSingle();

  if (!ticketRow) notFound();

  const ticket = ticketRow as Record<string, unknown> & {
    id: string;
    reference: string;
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

  const messages = messageRows ?? [];

  // Mark customer replies as seen by the desk.
  const unread = messages.filter(
    (message) =>
      message.sender_type === "user" && !message.read_by_admin_at,
  );

  if (unread.length) {
    await supabase
      .from("support_messages")
      .update({ read_by_admin_at: new Date().toISOString() })
      .eq("ticket_id", ticket.id)
      .eq("sender_type", "user")
      .is("read_by_admin_at", null);

    await supabase
      .from("support_tickets")
      .update({ unread_admin: 0 })
      .eq("id", ticket.id);
  }

  const profile = ticket.profiles as unknown as {
    email?: string;
    first_name?: string;
    last_name?: string;
  };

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
        description={`${profile?.email ?? "—"} · ${ticket.category.replace(/_/g, " ")} · ${ticket.priority} priority · opened ${formatDateTime(ticket.created_at)}`}
        actions={<StatusBadge status={ticket.status} />}
      />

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
            />
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Ticket details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-2.5 text-[12.5px]">
                {[
                  { label: "Customer", value: profile?.email ?? "—" },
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
