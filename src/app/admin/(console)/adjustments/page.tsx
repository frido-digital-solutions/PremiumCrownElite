import type { Metadata } from "next";
import Link from "next/link";
import { CircleDollarSign, FileText } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { AdminFilters, AdminPagination } from "@/components/admin/admin-table";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatCurrency, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Account adjustments",
  description: "Every manual balance adjustment made by an administrator.",
};

export default async function AdminAdjustmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const supabase = createAdminClient();

  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const pageSize = 30;
  const from = (page - 1) * pageSize;

  let query = supabase
    .from("transactions")
    .select("*, profiles!inner(email, first_name)", { count: "exact" })
    .in("type", ["adjustment", "refund", "bonus", "fee", "chargeback"])
    .order("created_at", { ascending: false })
    .range(from, from + pageSize - 1);

  if (params.q) {
    const term = params.q.replace(/[(),]/g, " ").trim();
    if (term) {
      query = query.or(
        `reference.ilike.%${term}%,description.ilike.%${term}%,profiles.email.ilike.%${term}%`,
      );
    }
  }

  const { data, count } = await query;
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / pageSize));

  return (
    <>
      <PageHeader
        eyebrow="Financial operations"
        title="Account adjustments"
        description="Manual balance changes. Every adjustment is written to the ledger with the administrator responsible for it and the reason given."
      />

      <AdminFilters
        basePath="/admin/adjustments"
        params={params}
        searchPlaceholder="Search by reference, reason or customer"
      />

      <Card>
        <CardContent className="p-0">
          {data?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line bg-surface-2">
                    {["Reference", "Customer", "Reason", "Amount", "Type", "Created"].map(
                      (header, index) => (
                        <th
                          key={header}
                          scope="col"
                          className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted ${
                            index === 3 ? "text-right" : "text-left"
                          }`}
                        >
                          {header}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.map((row) => {
                    const profile = row.profiles as unknown as {
                      email?: string;
                      id?: string;
                    };
                    return (
                      <tr
                        key={row.id}
                        className="transition-colors hover:bg-surface-2"
                      >
                        <td className="px-4 py-3 font-mono text-[11.5px] text-body">
                          {row.reference}
                        </td>
                        <td className="px-4 py-3 text-[12.5px]">
                          {profile?.id ? (
                            <Link
                              href={`/admin/users/${profile.id}`}
                              className="text-body hover:text-brand"
                            >
                              {profile.email}
                            </Link>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="max-w-[280px] px-4 py-3 text-[12.5px] text-muted">
                          <span className="line-clamp-2">{row.description}</span>
                        </td>
                        <td className="px-4 py-3 text-right text-[12.5px] font-semibold tabular">
                          <span
                            className={
                              row.direction === "credit"
                                ? "text-accent-strong"
                                : "text-body"
                            }
                          >
                            {row.direction === "credit" ? "+" : "−"}
                            {formatCurrency(row.amount)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={row.type} />
                        </td>
                        <td className="px-4 py-3 text-[11.5px] text-muted">
                          {formatDateTime(row.created_at)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={<FileText className="size-6" aria-hidden />}
              title="No adjustments recorded"
              description="Manual balance changes made from a user profile appear here."
              action={
                <span className="inline-flex items-center gap-1.5 text-[12.5px] text-muted">
                  <CircleDollarSign className="size-4" aria-hidden />
                  Open a user and use the adjustment panel.
                </span>
              }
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
        basePath="/admin/adjustments"
        params={{ q: params.q }}
      />
    </>
  );
}
