import type { Metadata } from "next";
import Link from "next/link";
import { LifeBuoy, MessageSquarePlus } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { NewTicketForm } from "@/components/dashboard/new-ticket-form";
import { Button } from "@/components/ui/button";
import { buttonStyles } from "@/components/ui/button-styles";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/badge";
import { getSessionProfile } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { SupportTicket } from "@/lib/types";
import { formatDate, formatRelative } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Support Centre",
  description: "Open a support ticket and follow the conversation with our team.",
};

export default async function SupportPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const params = await searchParams;
  const { user } = await getSessionProfile();
  if (!user) return null;

  const supabase = createAdminClient();

  const { data } = await supabase
    .from("support_tickets")
    .select("*")
    .eq("user_id", user.id)
    .order("last_reply_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  const tickets = (data ?? []) as SupportTicket[];

  return (
    <>
      <PageHeader
        eyebrow="Support centre"
        title="Your support tickets"
        description="Every conversation with our team, in one place. Open a new ticket or pick up where you left off."
        actions={
          <Link
            href="/dashboard/support?new=1"
            className={buttonStyles({ variant: "primary", size: "md" })}
          >
            <MessageSquarePlus className="size-4" aria-hidden />
            New ticket
          </Link>
        }
      />

      {params.new === "1" ? (
        <NewTicketForm />
      ) : null}

      <Card className={params.new === "1" ? "mt-6" : undefined}>
        <CardContent className="p-0">
          {tickets.length ? (
            <ul className="divide-y divide-line">
              {tickets.map((ticket) => (
                <li key={ticket.id}>
                  <Link
                    href={`/dashboard/support/${ticket.id}`}
                    className="flex flex-wrap items-center gap-3.5 px-5 py-4 transition-colors hover:bg-surface-2"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-brand-strong">
                      <LifeBuoy className="size-[18px]" aria-hidden />
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-medium text-body">
                        {ticket.subject}
                      </p>
                      <p className="mt-0.5 truncate text-[11.5px] text-muted tabular">
                        {ticket.reference} · opened {formatDate(ticket.created_at)}
                        {ticket.last_reply_at
                          ? ` · last reply ${formatRelative(ticket.last_reply_at)}`
                          : ""}
                      </p>
                    </div>

                    <div className="flex w-40 flex-col items-end gap-1.5">
                      <StatusBadge status={ticket.status} />
                      <span className="text-[11px] capitalize text-muted">
                        {ticket.priority} priority
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={<LifeBuoy className="size-6" aria-hidden />}
              title="No tickets yet"
              description="Open a ticket and our team will reply here and by email. You can attach files and follow the whole conversation."
              action={
                <Link
                  href="/dashboard/support?new=1"
                  className={buttonStyles({ variant: "primary", size: "md" })}
                >
                  Open a ticket
                </Link>
              }
            />
          )}
        </CardContent>
      </Card>
    </>
  );
}
