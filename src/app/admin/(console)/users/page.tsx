import type { Metadata } from "next";
import Link from "next/link";
import { UserPlus, Users } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { AdminFilters, AdminPagination } from "@/components/admin/admin-table";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatDate, formatRelative } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Users",
  description: "Every client account, with verification and status.",
};

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    verification?: string;
    from?: string;
    to?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;
  const supabase = createAdminClient();

  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const pageSize = 25;
  const from = (page - 1) * pageSize;

  let query = supabase
    .from("profiles")
    .select(
      "id, email, first_name, last_name, phone, country, account_number, status, kyc_status, is_email_verified, created_at, last_login_at",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(from, from + pageSize - 1);

  if (params.q) {
    const term = params.q.replace(/[(),]/g, " ").trim();
    if (term) {
      query = query.or(
        `email.ilike.%${term}%,first_name.ilike.%${term}%,last_name.ilike.%${term}%,account_number.ilike.%${term}%`,
      );
    }
  }
  if (params.status && params.status !== "all") {
    query = query.eq("status", params.status);
  }
  if (params.verification && params.verification !== "all") {
    query = query.eq("is_email_verified", params.verification === "verified");
  }
  if (params.from) query = query.gte("created_at", params.from);
  if (params.to) query = query.lte("created_at", `${params.to}T23:59:59Z`);

  const { data, count } = await query;
  const rows = data ?? [];

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / pageSize));

  return (
    <>
      <PageHeader
        eyebrow="Users"
        title="All users"
        description="Every client joins by referral invitation. Search by name, email or account number, then open an account to review balances, transactions, investments and requests."
      />

      <AdminFilters
        basePath="/admin/users"
        params={params}
        searchPlaceholder="Search by name, email or account number"
        selects={[
          {
            name: "status",
            label: "All statuses",
            options: [
              { value: "active", label: "Active" },
              { value: "pending_verification", label: "Pending verification" },
              { value: "suspended", label: "Suspended" },
              { value: "closed", label: "Closed" },
            ],
          },
          {
            name: "verification",
            label: "Any verification",
            options: [
              { value: "verified", label: "Email verified" },
              { value: "unverified", label: "Email unverified" },
            ],
          },
        ]}
      />

      <Card>
        <CardContent className="p-0">
          {rows.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line bg-surface-2">
                    {["User", "Contact", "Status", "Verification", "Joined", "Last sign in"].map(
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
                  {rows.map((row) => (
                    <tr key={row.id} className="transition-colors hover:bg-surface-2">
                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/users/${row.id}`}
                          className="text-[13px] font-medium text-body hover:text-brand"
                        >
                          {row.first_name} {row.last_name}
                        </Link>
                        <p className="text-[11px] text-muted">{row.account_number}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-[12.5px] text-body">{row.email}</p>
                        <p className="text-[11px] text-muted">
                          {row.phone ?? "—"} · {row.country ?? "—"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={row.is_email_verified ? "positive" : "warning"}>
                          {row.is_email_verified ? "Verified" : "Unverified"}
                        </Badge>
                        <p className="mt-1 text-[11px] capitalize text-muted">
                          {row.kyc_status.replace(/_/g, " ")}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-[12.5px] text-muted">
                        {formatDate(row.created_at)}
                      </td>
                      <td className="px-4 py-3 text-[12.5px] text-muted">
                        {row.last_login_at ? formatRelative(row.last_login_at) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={<Users className="size-6" aria-hidden />}
              title="No users match"
              description="Try clearing the filters or searching for a different name or email."
              action={
                <Link
                  href="/admin/users"
                  className="text-[13px] font-medium text-brand hover:underline"
                >
                  Clear filters
                </Link>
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
        basePath="/admin/users"
        params={{
          q: params.q,
          status: params.status,
          verification: params.verification,
        }}
      />
    </>
  );
}
