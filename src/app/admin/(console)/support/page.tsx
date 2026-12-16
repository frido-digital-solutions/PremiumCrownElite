import type { Metadata } from "next";
import Link from "next/link";
import { LifeBuoy } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { AdminFilters, AdminPagination } from "@/components/admin/admin-table";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatRelative } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Support tickets",
  description: "Customer support conversations.",
};

export default async function AdminSupportPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    priority?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;
  const supabase = createAdminClient();

  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const pageSize = 25;
  const from = (page - 1) * pageSize;

  let query = supabase
    .from("support_tickets")
    .select(
      // A left join: enquiries from the public contact form have no account,
      // so they must still appear in the list.
      "id, reference, user_id, subject, category, priority, status, created_at, last_reply_at, unread_admin, profiles!left(email, first_name)",
      { count: "exact" },
    )
    .order("last_reply_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .range(from, from + pageSize - 1);

  if (params.status && params.status !== "all") {
    query = query.eq("status", params.status);
  }
  if (params.priority && params.priority !== "all") {
    query = query.eq("priority", params.priority);
  }
  if (params.q) {
    const term = params.q.replace(/[(),]/g, " ").trim();
    if (term) {
      query = query.or(
        `reference.ilike.%${term}%,subject.ilike.%${term}%,profiles.email.ilike.%${term}%`,
      );
    }
  }

  const { data, count } = await query;
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / pageSize));

  return (
    <>
      <PageHeader
        eyebrow="Customer support"
        title="Support tickets"
        description="Every customer conversation. Open a ticket to reply, attach files and change its status."
      />

      <AdminFilters
        basePath="/admin/support"
        params={params}
        searchPlaceholder="Search by reference, subject or customer"
        selects={[
          {
            name: "status",
            label: "All statuses",
            options: [
              { value: "open", label: "Open" },
              { value: "in_progress", label: "In progress" },
              { value: "awaiting_user", label: "Awaiting customer" },
              { value: "awaiting_admin", label: "Awaiting reply" },
              { value: "resolved", label: "Resolved" },
              { value: "closed", label: "Closed" },
            ],
          },
          {
            name: "priority",
            label: "Any priority",
            options: [
              { value: "low", label: "Low" },
              { value: "normal", label: "Normal" },
              { value: "high", label: "High" },
              { value: "urgent", label: "Urgent" },
            ],
          },
        ]}
      />

      <Card>
        <CardContent className="p-0">
          {data?.length ? (
            <ul className="divide-y divide-line">
              {data.map((ticket) => {
                const profile = ticket.profiles as unknown as {
                  email?: string;
                } | null;
                return (
                  <li key={ticket.id}>
                    <Link
                      href={`/admin/support/${ticket.id}`}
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
                          {ticket.reference} ·{" "}
                          {profile?.email ?? "Website enquiry"} ·{" "}
                          {ticket.last_reply_at
                            ? `last reply ${formatRelative(ticket.last_reply_at)}`
                            : `opened ${formatRelative(ticket.created_at)}`}
                        </p>
                      </div>

                      <div className="flex w-40 flex-col items-end gap-1.5">
                        <StatusBadge status={ticket.status} />
                        <span className="text-[11px] capitalize text-muted">
                          {ticket.priority} · {ticket.category.replace(/_/g, " ")}
                        </span>
                        {ticket.unread_admin ? (
                          <span className="rounded-full bg-brand px-1.5 py-0.5 text-[10px] font-semibold text-ink">
                            {ticket.unread_admin} new
                          </span>
                        ) : null}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              icon={<LifeBuoy className="size-6" aria-hidden />}
              title="No tickets"
              description="Customer conversations appear here as they are opened."
            />
          )}
        </CardContent>
      </Card>

      <AdminPagination
        className="mt-4"
        page={page}
        pageSize={pageSize}
        count={count ?? 0}
        totalPages={totalPages}
        basePath="/admin/support"
        params={{
          q: params.q,
          status: params.status,
          priority: params.priority,
        }}
      />
    </>
  );
}
