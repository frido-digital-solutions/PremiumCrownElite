import type { Metadata } from "next";
import Link from "next/link";
import { Mail } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmailTemplateManager } from "@/components/admin/email-template-manager";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/badge";
import { AdminFilters, AdminPagination } from "@/components/admin/admin-table";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Email templates & logs",
  description: "Transactional email templates and the record of every outbound message.",
};

const TABS = [
  { value: "templates", label: "Templates" },
  { value: "logs", label: "Send log" },
];

export default async function AdminEmailsPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
    status?: string;
    key?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;
  const tab = params.tab === "logs" ? "logs" : "templates";
  const supabase = createAdminClient();

  if (tab === "templates") {
    const { data } = await supabase
      .from("email_templates")
      .select("*")
      .order("category", { ascending: true })
      .order("name", { ascending: true });

    return (
      <>
        <PageHeader
          eyebrow="Communication"
          title="Email templates"
          description="Every transactional email the platform can send. Edit the subject and HTML body, and use the token list to see exactly which values are substituted."
        />

        <EmailTemplateManager rows={(data ?? []) as never[]} />
      </>
    );
  }

  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const pageSize = 40;
  const from = (page - 1) * pageSize;

  let query = supabase
    .from("email_logs")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, from + pageSize - 1);

  if (params.status && params.status !== "all") {
    query = query.eq("status", params.status);
  }
  if (params.key && params.key !== "all") {
    query = query.eq("template_key", params.key);
  }

  const [{ data, count }, { data: keys }] = await Promise.all([
    query,
    supabase.from("email_logs").select("template_key").limit(500),
  ]);

  const templateKeys = [
    ...new Set((keys ?? []).map((row) => row.template_key as string)),
  ].sort();

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / pageSize));

  return (
    <>
      <PageHeader
        eyebrow="Communication"
        title="Email send log"
        description="Every outbound message the platform attempted, with the provider response. Failed sends can be re-issued by re-running the originating action."
      />

      <nav className="mb-5 flex flex-wrap gap-1 border-b border-line" aria-label="Email sections">
        {TABS.map((entry) => (
          <Link
            key={entry.value}
            href={`/admin/emails?tab=${entry.value}`}
            className={
              entry.value === tab
                ? "relative px-3.5 pb-2.5 pt-2 text-[13px] font-medium text-body after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-brand"
                : "px-3.5 pb-2.5 pt-2 text-[13px] font-medium text-muted transition-colors hover:text-body"
            }
          >
            {entry.label}
          </Link>
        ))}
      </nav>

      <AdminFilters
        basePath="/admin/emails"
        params={params}
        searchPlaceholder="Search by recipient or subject"
        selects={[
          {
            name: "status",
            label: "All statuses",
            options: [
              { value: "sent", label: "Sent" },
              { value: "failed", label: "Failed" },
              { value: "skipped", label: "Skipped" },
              { value: "queued", label: "Queued" },
            ],
          },
          {
            name: "key",
            label: "All templates",
            options: templateKeys.map((key) => ({ value: key, label: key })),
          },
        ]}
      />

      <Card>
        <CardContent className="p-0">
          {data?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line bg-surface-2">
                    {["Recipient", "Template", "Subject", "Status", "Sent"].map(
                      (header, index) => (
                        <th
                          key={header}
                          scope="col"
                          className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.06em] text-muted"
                        >
                          {header}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.map((log) => (
                    <tr
                      key={log.id}
                      className="transition-colors hover:bg-surface-2"
                    >
                      <td className="px-4 py-3 text-[12.5px] text-body">
                        {log.to_email}
                      </td>
                      <td className="px-4 py-3">
                        <code className="font-mono text-[11px] text-muted">
                          {log.template_key}
                        </code>
                      </td>
                      <td className="max-w-[320px] px-4 py-3 text-[12.5px] text-body">
                        <span className="line-clamp-1">{log.subject}</span>
                        {log.error ? (
                          <p className="mt-0.5 line-clamp-1 text-[11px] text-danger">
                            {log.error}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={log.status} />
                      </td>
                      <td className="px-4 py-3 text-[11.5px] text-muted">
                        {log.sent_at
                          ? formatDateTime(log.sent_at)
                          : formatDateTime(log.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={<Mail className="size-6" aria-hidden />}
              title="No emails logged"
              description="Transactional messages appear here as soon as the platform sends them."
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
        basePath="/admin/emails"
        params={{ status: params.status, key: params.key, tab: "logs" }}
      />
    </>
  );
}
