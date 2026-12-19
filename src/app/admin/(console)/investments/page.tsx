import type { Metadata } from "next";
import { TrendingUp } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { AdminFilters, AdminPagination } from "@/components/admin/admin-table";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatCurrency, formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Investments",
  description: "Customer investment subscriptions and their status.",
};

export default async function AdminInvestmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const params = await searchParams;
  const supabase = createAdminClient();

  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const pageSize = 25;
  const from = (page - 1) * pageSize;

  let query = supabase
    .from("investments")
    .select(
      "*, plan:investment_plans(name, duration_days), asset:market_assets(name, symbol), profiles!inner(email, first_name)",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(from, from + pageSize - 1);

  if (params.status && params.status !== "all") {
    query = query.eq("status", params.status);
  }
  if (params.q) {
    const term = params.q.replace(/[(),]/g, " ").trim();
    if (term) {
      query = query.or(
        `reference.ilike.%${term}%,profiles.email.ilike.%${term}%`,
      );
    }
  }

  const { data, count } = await query;
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / pageSize));

  return (
    <>
      <PageHeader
        eyebrow="Investments"
        title="Investment subscriptions"
        description="Every subscription with its applied return, maturity date and settlement state."
      />

      <AdminFilters
        basePath="/admin/investments"
        params={params}
        searchPlaceholder="Search by reference or customer"
        selects={[
          {
            name: "status",
            label: "All statuses",
            options: [
              { value: "pending", label: "Pending" },
              { value: "active", label: "Active" },
              { value: "matured", label: "Matured" },
              { value: "completed", label: "Completed" },
              { value: "cancelled", label: "Cancelled" },
              { value: "suspended", label: "Suspended" },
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
                    {[
                      "Reference",
                      "Customer",
                      "Plan",
                      "Amount",
                      "Return",
                      "Maturity",
                      "Status",
                    ].map((header, index) => (
                      <th
                        key={header}
                        scope="col"
                        className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted ${
                          index === 3 ? "text-right" : "text-left"
                        }`}
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.map((row) => {
                    const profile = row.profiles as unknown as {
                      email?: string;
                    };
                    const plan = row.plan as unknown as { name?: string };
                    const asset = row.asset as unknown as { name?: string; symbol?: string } | null;
                    const productName = asset?.name
                      ? `${asset.name}${asset.symbol ? ` (${asset.symbol})` : ""}`
                      : plan?.name;
                    return (
                      <tr
                        key={row.id}
                        className="transition-colors hover:bg-surface-2"
                      >
                        <td className="px-4 py-3 font-mono text-[11.5px] text-body">
                          {row.reference}
                        </td>
                        <td className="px-4 py-3 text-[12.5px] text-body">
                          {profile?.email ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-[12.5px] text-muted">
                          {productName ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-right text-[12.5px] font-semibold text-body tabular">
                          {formatCurrency(row.amount)}
                        </td>
                        <td className="px-4 py-3 text-[12.5px] text-brand-strong tabular">
                          {Number(row.return_rate_applied).toFixed(2)}%
                        </td>
                        <td className="px-4 py-3 text-[11.5px] text-muted">
                          {formatDate(row.expected_maturity_date)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={row.status} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={<TrendingUp className="size-6" aria-hidden />}
              title="No investments"
              description="Subscriptions appear here as customers invest."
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
        basePath="/admin/investments"
        params={{ q: params.q, status: params.status }}
      />
    </>
  );
}
