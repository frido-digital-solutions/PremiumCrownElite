import type { Metadata } from "next";
import { Landmark } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { AdminFilters, AdminPagination } from "@/components/admin/admin-table";
import {
  DepositRequestList,
  type AdminDepositRow,
} from "@/components/admin/request-lists";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { createAdminClient } from "@/lib/supabase/admin";
import { signEvidencePaths } from "@/lib/services/evidence";

export const metadata: Metadata = {
  title: "Deposits",
  description: "Bank transfer and cryptocurrency deposit requests.",
};

export default async function AdminDepositsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    method?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;
  const supabase = createAdminClient();

  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const pageSize = 25;
  const from = (page - 1) * pageSize;

  let query = supabase
    .from("deposit_requests")
    .select(
      "id, reference, user_id, method_type, crypto_network_id, amount, currency, payment_reference, evidence_urls, notes, status, created_at, expires_at, profiles!inner(email, first_name), crypto_network:crypto_networks(asset, network, wallet_address, confirmations)",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(from, from + pageSize - 1);

  if (params.status && params.status !== "all") {
    query = query.eq("status", params.status);
  }
  if (params.method && params.method !== "all") {
    query = query.eq("method_type", params.method);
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

  // Sign every uploaded proof so the administrator can view the real image.
  const allEvidence = (data ?? []).flatMap((row) =>
    (row.evidence_urls as string[] | null) ?? [],
  );
  const evidenceLinks = await signEvidencePaths("deposit-evidence", allEvidence);

  const rows: AdminDepositRow[] = (data ?? []).map((row) => {
    const profile = row.profiles as unknown as { email?: string };
    const network = row.crypto_network as unknown as {
      asset?: string;
      network?: string;
      wallet_address?: string;
      confirmations?: number;
    } | null;
    return {
      id: row.id,
      reference: row.reference,
      userEmail: profile?.email ?? "—",
      amount: Number(row.amount),
      currency: row.currency,
      method: row.method_type === "crypto" ? "Cryptocurrency" : "Bank transfer",
      status: row.status,
      paymentReference: row.payment_reference,
      createdAt: row.created_at,
      expiresAt: row.expires_at,
      evidence: row.evidence_urls ?? [],
      evidenceLinks,
      notes: row.notes,
      adminNotes: null,
      methodType: String(row.method_type),
      networkAsset: network?.asset ?? null,
      networkName: network?.network ?? null,
      walletAddress: network?.wallet_address ?? null,
      requiredConfirmations: Number(network?.confirmations ?? 1),
    };
  });

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / pageSize));

  return (
    <>
      <PageHeader
        eyebrow="Financial operations"
        title="Deposit requests"
        description="Verify each payment before it is credited. Approval moves the confirmed amount into the customer's available balance and writes a transaction record."
      />

      <AdminFilters
        basePath="/admin/deposits"
        params={params}
        searchPlaceholder="Search by reference, payment reference or customer"
        selects={[
          {
            name: "status",
            label: "All statuses",
            options: [
              { value: "pending", label: "Pending" },
              { value: "under_review", label: "Under review" },
              { value: "info_requested", label: "Info requested" },
              { value: "approved", label: "Approved" },
              { value: "declined", label: "Declined" },
              { value: "expired", label: "Expired" },
            ],
          },
          {
            name: "method",
            label: "All methods",
            options: [
              { value: "bank", label: "Bank transfer" },
              { value: "crypto", label: "Cryptocurrency" },
            ],
          },
        ]}
      />

      <Card>
        <CardContent className="p-0">
          {rows.length ? (
            <DepositRequestList rows={rows} />
          ) : (
            <EmptyState
              icon={<Landmark className="size-6" aria-hidden />}
              title="No deposit requests"
              description="Requests appear here as customers submit them. Nothing is credited until you approve."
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
        basePath="/admin/deposits"
        params={{ q: params.q, status: params.status, method: params.method }}
      />
    </>
  );
}
