import type { Metadata } from "next";
import Link from "next/link";
import { Send } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { WithdrawalForm } from "@/components/dashboard/withdrawal-form";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { getSessionProfile } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getFinancialSummary } from "@/lib/services/user";
import { hasTransactionPin } from "@/lib/services/transaction-pin";
import type { WithdrawalMethod, WithdrawalRequest } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Withdraw",
  description: "Request a payout to a bank account or supported digital asset network.",
};

export default async function WithdrawPage() {
  const { user } = await getSessionProfile();
  if (!user) return null;

  const supabase = createAdminClient();

  const [methodsRes, requestsRes, summary, hasPin] = await Promise.all([
    supabase
      .from("withdrawal_methods")
      .select("*")
      .eq("is_active", true)
      .order("display_order"),
    supabase
      .from("withdrawal_requests")
      .select("*, withdrawal_method:withdrawal_methods(name)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    getFinancialSummary(user.id),
    hasTransactionPin(user.id),
  ]);

  const methods = (methodsRes.data ?? []) as WithdrawalMethod[];
  const requests = (requestsRes.data ?? []) as WithdrawalRequest[];
  const available = Number(summary?.available_balance ?? 0);

  return (
    <>
      <PageHeader
        eyebrow="Withdraw"
        title="Request a withdrawal"
        description="Your available balance is shown below. The amount you request is reserved immediately and settled only once the payout has actually been made."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Available balance", value: available },
          { label: "Reserved", value: Number(summary?.reserved_balance ?? 0) },
          { label: "Lifetime withdrawn", value: Number(summary?.lifetime_withdrawn ?? 0) },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-card border border-line bg-surface p-4 shadow-card"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              {stat.label}
            </p>
            <p className="mt-2 text-[20px] font-semibold tracking-tight text-body tabular">
              {formatCurrency(stat.value)}
            </p>
          </div>
        ))}
      </div>

      <Card className="mt-6">
        <CardHeader>
          <div>
            <CardTitle>New withdrawal</CardTitle>
            <p className="mt-0.5 text-[12.5px] text-muted">
              Choose a method, enter the amount and provide your destination
              details.
            </p>
          </div>
        </CardHeader>
        <CardContent>
          <WithdrawalForm
            methods={methods}
            availableBalance={available}
            hasPin={hasPin}
          />
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Withdrawal history</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {requests.length ? (
            <ul className="divide-y divide-line">
              {requests.map((request) => {
                const method = request.withdrawal_method as
                  | { name?: string }
                  | null;
                return (
                  <li
                    key={request.id}
                    className="flex flex-wrap items-center gap-3 px-5 py-4"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-brand-strong">
                      <Send className="size-[18px]" aria-hidden />
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-medium text-body">
                        {method?.name ?? "Withdrawal"}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-muted tabular">
                        {request.reference} · {formatDate(request.created_at)}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-[13px] font-semibold text-body tabular">
                        {formatCurrency(request.net_amount, request.currency)}
                      </p>
                      {request.fee ? (
                        <p className="text-[11px] text-muted tabular">
                          fee {formatCurrency(request.fee, request.currency)}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex w-32 flex-col items-end gap-1.5">
                      <StatusBadge status={request.status} />
                      {request.payment_reference ? (
                        <span className="truncate font-mono text-[10.5px] text-muted">
                          {request.payment_reference}
                        </span>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              icon={<Send className="size-6" aria-hidden />}
              title="No withdrawals yet"
              description="Once you submit a withdrawal it will appear here with its reference and payment status."
              action={
                <Link
                  href="/dashboard/transactions"
                  className="text-[13px] font-medium text-brand hover:underline"
                >
                  View your transaction history
                </Link>
              }
            />
          )}
        </CardContent>
      </Card>
    </>
  );
}
