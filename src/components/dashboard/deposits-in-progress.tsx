import Link from "next/link";
import { ArrowUpRight, Clock, Landmark, Bitcoin } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/badge";
import { formatCurrency, formatRelative } from "@/components/dashboard/dashboard-helpers";
import type { DepositRequest } from "@/lib/types";

/**
 * The payments the customer has in flight.
 *
 * A bank transfer or a crypto payment stays here from the moment it is
 * submitted until an administrator has credited it, so the customer always
 * knows where their money is.
 */
export function DepositsInProgress({
  deposits,
}: {
  deposits: DepositRequest[];
}) {
  if (!deposits.length) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Payments in progress</CardTitle>
        </CardHeader>
        <CardContent>
          <EmptyState
            compact
            icon={<Clock className="size-5" aria-hidden />}
            title="No payments in progress"
            description="When you submit a deposit it appears here until it has been verified and credited."
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Payments in progress</CardTitle>
          <p className="mt-0.5 text-[12.5px] text-muted">
            Submitted payments waiting to be verified and credited.
          </p>
        </div>
        <Link
          href="/dashboard/transactions"
          className="text-[12.5px] font-medium text-brand hover:text-brand-strong"
        >
          View all
        </Link>
      </CardHeader>

      <CardContent className="p-0">
        <ul className="divide-y divide-line">
          {deposits.map((deposit) => {
            const crypto = deposit.method_type === "crypto";
            const awaitingPayment =
              crypto && !String(deposit.payment_reference ?? "").trim();

            return (
              <li
                key={deposit.id}
                className="flex flex-wrap items-center gap-3.5 px-5 py-3.5"
              >
                <span
                  className={
                    crypto
                      ? "flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700"
                      : "flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-brand-strong"
                  }
                >
                  {crypto ? (
                    <Bitcoin className="size-4" aria-hidden />
                  ) : (
                    <Landmark className="size-4" aria-hidden />
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-body">
                    {crypto ? "Cryptocurrency payment" : "Bank transfer"}
                  </p>
                  <p className="mt-0.5 truncate text-[11.5px] text-muted tabular">
                    {deposit.reference} ·{" "}
                    {awaitingPayment
                      ? "waiting for your transfer"
                      : formatRelative(deposit.created_at)}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[13px] font-semibold text-body tabular">
                    {formatCurrency(Number(deposit.amount), deposit.currency)}
                  </span>

                  {awaitingPayment ? (
                    <Link
                      href={`/dashboard/deposit?method=crypto&session=${deposit.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-[12px] font-medium text-brand transition-colors hover:border-brand/40"
                    >
                      Resume
                      <ArrowUpRight className="size-3.5" aria-hidden />
                    </Link>
                  ) : (
                    <StatusBadge status={deposit.status} />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
