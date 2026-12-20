import type { Metadata } from "next";
import { Gift } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { AdminFilters, AdminPagination } from "@/components/admin/admin-table";
import {
  GiftCardRequestList,
  type AdminGiftCardRow,
} from "@/components/admin/request-lists";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { createAdminClient } from "@/lib/supabase/admin";
import { signEvidencePaths } from "@/lib/services/evidence";
import { decryptSecret } from "@/lib/services/crypto";

export const metadata: Metadata = {
  title: "Gift card exchanges",
  description: "Submitted gift card exchanges awaiting verification.",
};

export default async function AdminGiftCardsPage({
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
    .from("gift_card_exchange_requests")
    .select(
      "id, reference, user_id, brand_id, card_value, approved_value, currency, status, card_code_last4, card_pin_last4, card_code_encrypted, card_pin_encrypted, image_urls, additional_info, user_note, created_at, exchange_rate, profiles!inner(email, first_name)",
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

  const brandIds = [
    ...new Set((data ?? []).map((row) => row.brand_id as string)),
  ];
  const { data: brands } = brandIds.length
    ? await supabase
        .from("gift_card_brands")
        .select("id, name")
        .in("id", brandIds)
    : { data: [] as { id: string; name: string }[] };

  const brandNames = new Map(
    (brands ?? []).map((brand) => [brand.id, brand.name]),
  );

  const allImages = (data ?? []).flatMap(
    (row) => (row.image_urls as string[] | null) ?? [],
  );
  const imageLinks = await signEvidencePaths("gift-card-evidence", allImages);

  const rows: AdminGiftCardRow[] = (data ?? []).map((row) => {
    const profile = row.profiles as unknown as { email?: string };
    return {
      id: row.id,
      reference: row.reference,
      userEmail: profile?.email ?? "—",
      brandName: brandNames.get(row.brand_id as string) ?? "Gift card",
      cardValue: Number(row.card_value),
      approvedValue: row.approved_value ? Number(row.approved_value) : null,
      currency: row.currency,
      status: row.status,
      cardCodeLast4: row.card_code_last4,
      cardPinLast4: row.card_pin_last4,
      cardCode:
        decryptSecret(row.card_code_encrypted as string | null) ??
        row.card_code_last4,
      cardPin:
        decryptSecret(row.card_pin_encrypted as string | null) ??
        row.card_pin_last4,
      images: row.image_urls ?? [],
      imageLinks,
      additionalInfo: row.additional_info,
      userNote: row.user_note,
      createdAt: row.created_at,
      exchangeRate: Number(row.exchange_rate ?? 1),
    };
  });

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / pageSize));

  return (
    <>
      <PageHeader
        eyebrow="Financial operations"
        title="Gift card exchanges"
        description="Verify each card before crediting a value. Card codes are encrypted at rest and never appear in this list."
      />

      <AdminFilters
        basePath="/admin/gift-cards"
        params={params}
        searchPlaceholder="Search by reference or customer"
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
            ],
          },
        ]}
      />

      <Card>
        <CardContent className="p-0">
          {rows.length ? (
            <GiftCardRequestList rows={rows} />
          ) : (
            <EmptyState
              icon={<Gift className="size-6" aria-hidden />}
              title="No gift card exchanges"
              description="Submissions appear here as customers send them in."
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
        basePath="/admin/gift-cards"
        params={{ q: params.q, status: params.status }}
      />
    </>
  );
}
