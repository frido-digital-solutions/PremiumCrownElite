import type { Metadata } from "next";
import { Coins } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { AdminFilters, AdminPagination } from "@/components/admin/admin-table";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { createAdminClient } from "@/lib/supabase/admin";
import { TRANSACTION_TYPE_LABELS } from "@/lib/constants";
import { formatCurrency, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Transactions",
  description: "Every ledger transaction recorded on the platform.",
};

export default async function AdminTransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    type?: string;
    status?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;
  const supabase = createAdminClient();

  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const pageSize = 30;
  const from = (page - 1) * pageSize;

  let query = supabase
    .from("transactions")
    .select("*, profiles!inner(email, first_name, last_name)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, from + pageSize - 1);

  if (params.type && params.type !== "all") query = query.eq("type", params.type);
  if (params.status && params.status !== "all") {
    query = query.eq("status", params.status);
  }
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
        title="Transaction ledger"
        description="The complete record of every financial movement, with the customer, the type and the amount that was applied."
      />

      <AdminFilters
        basePath="/admin/transactions"
        params={params}
        searchPlaceholder="Search by reference, description or customer"
        selects={[
          {
            name: "type",
            label: "All types",
            options: Object.entries(TRANSACTION_TYPE_LABELS).map(
              ([value, label]) => ({ value, label }),
            ),
          },
          {
            name: "status",
            label: "All statuses",
            options: [
              { value: "pending", label: "Pending" },
              { value: "completed", label: "Completed" },
              { value: "approved", label: "Approved" },
              { value: "paid", label: "Paid" },
              { value: "declined", label: "Declined" },
              { value: "reversed", label: "Reversed" },
            ],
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
                    {["Reference", "Customer", "Type", "Amount", "Status", "Created"].map(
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
                  {data.map((transaction) => {
                    const profile = transaction.profiles as unknown as {
                      email?: string;
                      first_name?: string;
                    };
                    return (
                      <tr
                        key={transaction.id}
                        className="transition-colors hover:bg-surface-2"
                      >
                        <td className="px-4 py-3 font-mono text-[11.5px] text-body">
                          {transaction.reference}
                        </td>
                        <td className="px-4 py-3 text-[12.5px] text-body">
                          {profile?.email ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-[12.5px] text-muted">
                          {TRANSACTION_TYPE_LABELS[transaction.type] ??
                            transaction.type}
                        </td>
                        <td className="px-4 py-3 text-right text-[12.5px] font-medium text-body tabular">
                          {transaction.direction === "credit" ? "+" : "−"}
                          {formatCurrency(transaction.amount)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={transaction.status} />
                        </td>
                        <td className="px-4 py-3 text-[11.5px] text-muted">
                          {formatDateTime(transaction.created_at)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={<Coins className="size-6" aria-hidden />}
              title="No transactions match"
              description="Try clearing the filters or searching for a different reference."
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
        basePath="/admin/transactions"
        params={{ q: params.q, type: params.type, status: params.status }}
      />
    </>
  );
}
