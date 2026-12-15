import type { Metadata } from "next";
import { FileText } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { AdminFilters, AdminPagination } from "@/components/admin/admin-table";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Activity logs",
  description: "The audit trail of every administrator action.",
};

export default async function AdminLogsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    action?: string;
    entity?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;
  const supabase = createAdminClient();

  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const pageSize = 40;
  const from = (page - 1) * pageSize;

  let query = supabase
    .from("activity_logs")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, from + pageSize - 1);

  if (params.action && params.action !== "all") {
    query = query.ilike("action", `${params.action}%`);
  }
  if (params.entity && params.entity !== "all") {
    query = query.eq("entity_type", params.entity);
  }
  if (params.q) {
    const term = params.q.replace(/[(),]/g, " ").trim();
    if (term) {
      query = query.or(
        `description.ilike.%${term}%,action.ilike.%${term}%,admin_email.ilike.%${term}%`,
      );
    }
  }

  const [{ data, count }, { data: actionSamples }, { data: entitySamples }] =
    await Promise.all([
      query,
      supabase.from("activity_logs").select("action").limit(800),
      supabase.from("activity_logs").select("entity_type").limit(800),
    ]);

  const actions = [
    ...new Set((actionSamples ?? []).map((row) => row.action as string)),
  ]
    .map((action) => action.split(".")[0])
    .filter(Boolean);
  const actionGroups = [...new Set(actions)].sort();

  const entities = [
    ...new Set(
      (entitySamples ?? [])
        .map((row) => row.entity_type as string | null)
        .filter((value): value is string => Boolean(value)),
    ),
  ].sort();

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / pageSize));

  return (
    <>
      <PageHeader
        eyebrow="System"
        title="Activity logs"
        description="An immutable record of every administrator action: approvals, declines, adjustments, balance credits and configuration changes."
      />

      <AdminFilters
        basePath="/admin/logs"
        params={params}
        searchPlaceholder="Search by description, action or administrator"
        selects={[
          {
            name: "action",
            label: "All actions",
            options: actionGroups.map((group) => ({ value: group, label: group })),
          },
          {
            name: "entity",
            label: "All records",
            options: entities.map((entity) => ({ value: entity, label: entity })),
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
                    {["Action", "Description", "Administrator", "Record", "When"].map(
                      (header) => (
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
                      <td className="px-4 py-3">
                        <code className="font-mono text-[11.5px] text-brand-strong">
                          {log.action}
                        </code>
                      </td>
                      <td className="max-w-[420px] px-4 py-3 text-[12.5px] text-body">
                        <span className="line-clamp-2">{log.description ?? "—"}</span>
                      </td>
                      <td className="px-4 py-3 text-[12.5px] text-muted">
                        {log.admin_email ?? "System"}
                      </td>
                      <td className="px-4 py-3 text-[12px] text-muted">
                        {log.entity_type ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-[11.5px] text-muted">
                        {formatDateTime(log.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={<FileText className="size-6" aria-hidden />}
              title="No activity recorded"
              description="Administrator actions are written here as they happen."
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
        basePath="/admin/logs"
        params={{ q: params.q, action: params.action, entity: params.entity }}
      />
    </>
  );
}
