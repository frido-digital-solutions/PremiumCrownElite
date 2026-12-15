import type { Metadata } from "next";
import { Send } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { AdminFilters, AdminPagination } from "@/components/admin/admin-table";
import {
  WithdrawalRequestList,
  type AdminWithdrawalRow,
} from "@/components/admin/request-lists";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Withdrawals",
  description: "Withdrawal requests, approvals and payouts.",
};

export default async function AdminWithdrawalsPage({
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
    .from("withdrawal_requests")
    .select(
      "id, reference, user_id, withdrawal_method_id, amount, fee, net_amount, currency, destination_details, status, payment_reference, created_at, admin_notes, profiles!inner(email, first_name)",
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
        `reference.ilike.%${term}%,payment_reference.ilike.%${term}%,profiles.email.ilike.%${term}%`,
      );
    }
  }

  const { data, count } = await query;

  const methodIds = [
    ...new Set((data ?? []).map((row) => row.withdrawal_method_id as string)),
  ];
  const { data: methods } = methodIds.length
    ? await supabase
        .from("withdrawal_methods")
        .select("id, name")
        .in("id", methodIds)
    : { data: [] as { id: string; name: string }[] };

  const methodNames = new Map(
    (methods ?? []).map((method) => [method.id, method.name]),
  );

  const rows: AdminWithdrawalRow[] = (data ?? []).map((row) => {
    const profile = row.profiles as unknown as { email?: string };
    return {
      id: row.id,
      reference: row.reference,
      userEmail: profile?.email ?? "—",
      methodName:
        methodNames.get(row.withdrawal_method_id as string) ?? "Withdrawal",
      amount: Number(row.amount),
      fee: Number(row.fee),
      netAmount: Number(row.net_amount),
      currency: row.currency,
      status: row.status,
      destination: (row.destination_details ?? {}) as Record<string, string>,
      paymentReference: row.payment_reference,
      createdAt: row.created_at,
      adminNotes: row.admin_notes,
    };
  });

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / pageSize));

  return (
    <>
      <PageHeader
        eyebrow="Financial operations"
        title="Withdrawal requests"
        description="The amount is reserved when the request is made. Only mark a withdrawal as paid once the payout has actually been sent."
      />

      <AdminFilters
        basePath="/admin/withdrawals"
        params={params}
        searchPlaceholder="Search by reference, payment reference or customer"
        selects={[
          {
            name: "status",
            label: "All statuses",
            options: [
              { value: "pending", label: "Pending" },
              { value: "approved", label: "Approved" },
              { value: "processing", label: "Processing" },
              { value: "paid", label: "Paid" },
              { value: "declined", label: "Declined" },
            ],
          },
        ]}
      />

      <Card>
        <CardContent className="p-0">
          {rows.length ? (
            <WithdrawalRequestList rows={rows} />
          ) : (
            <EmptyState
              icon={<Send className="size-6" aria-hidden />}
              title="No withdrawal requests"
              description="Requests appear here as customers submit them."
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
        basePath="/admin/withdrawals"
        params={{ q: params.q, status: params.status }}
      />
    </>
  );
}
