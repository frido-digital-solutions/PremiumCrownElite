import type { Metadata } from "next";
import Link from "next/link";
import { Gift, Plus } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { GiftCardForm } from "@/components/dashboard/gift-card-form";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonStyles } from "@/components/ui/button-styles";
import { getSessionProfile } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { GiftCardBrand, GiftCardExchangeRequest } from "@/lib/types";
import { formatCurrency, formatDate, formatRelative } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Gift Cards",
  description: "Exchange supported gift cards for available balance.",
};

export default async function GiftCardsPage() {
  const { user } = await getSessionProfile();
  if (!user) return null;

  const supabase = createAdminClient();

  const [brandsRes, requestsRes] = await Promise.all([
    supabase
      .from("gift_card_brands")
      .select("*")
      .eq("is_active", true)
      .order("display_order"),
    supabase
      .from("gift_card_exchange_requests")
      .select("*, brand:gift_card_brands(name, logo_url)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const brands = (brandsRes.data ?? []) as GiftCardBrand[];
  const requests = (requestsRes.data ?? []) as GiftCardExchangeRequest[];

  return (
    <>
      <PageHeader
        eyebrow="Gift card exchange"
        title="Exchange a gift card"
        description="Submit your card details and clear photographs. An administrator verifies the card before any value is credited to your balance."
        actions={
          <Link
            href="#new-exchange"
            className={buttonStyles({ variant: "secondary", size: "md" })}
          >
            <Plus className="size-4" aria-hidden />
            New exchange
          </Link>
        }
      />

      {/* History */}
      <Card>
        <CardHeader>
          <CardTitle>Exchange history</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {requests.length ? (
            <ul className="divide-y divide-line">
              {requests.map((request) => {
                const brand = request.brand as
                  | { name?: string; logo_url?: string | null }
                  | null;
                return (
                  <li
                    key={request.id}
                    className="flex flex-wrap items-center gap-3 px-5 py-4"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-brand-strong">
                      {brand?.logo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={brand.logo_url}
                          alt={brand.name ?? "Gift card"}
                          className="h-6 w-auto max-w-[80px] object-contain"
                        />
                      ) : (
                        <Gift className="size-[18px]" aria-hidden />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-medium text-body">
                        {brand?.name ?? "Gift card exchange"}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-muted tabular">
                        {request.reference} · {formatDate(request.created_at)}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-[13px] font-semibold text-body tabular">
                        {request.approved_value
                          ? formatCurrency(
                              request.approved_value,
                              request.currency,
                            )
                          : formatCurrency(request.card_value, request.currency)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {request.approved_value
                          ? "Approved value"
                          : "Submitted value"}
                      </p>
                    </div>

                    <div className="flex w-32 flex-col items-end gap-1.5">
                      <StatusBadge status={request.status} />
                      <span className="text-[11px] text-muted">
                        {formatRelative(request.created_at)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              icon={<Gift className="size-6" aria-hidden />}
              title="No exchanges submitted yet"
              description="Once you submit a gift card it will appear here with its reference and review status."
            />
          )}
        </CardContent>
      </Card>

      {/* New exchange */}
      <div id="new-exchange" className="mt-8 scroll-mt-24">
        <PageHeader
          title="New exchange request"
          description="Complete the form and we will generate a reference for your submission."
        />
        <GiftCardForm brands={brands} />
      </div>
    </>
  );
}
