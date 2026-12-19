"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Bitcoin, Clock, Gift, Landmark } from "lucide-react";
import { BottomSheet } from "@/components/ui/sheet";
import { StatusBadge } from "@/components/ui/badge";
import {
  formatCurrency,
  formatDateTime,
  formatRelative,
} from "@/components/dashboard/dashboard-helpers";
import type {
  DepositRequest,
  GiftCardExchangeRequest,
  WithdrawalRequest,
} from "@/lib/types";

type Tab = "deposits" | "withdrawals" | "giftCards";

export function PendingOverview({
  deposits,
  withdrawals,
  giftCards,
  depositAmount,
  withdrawalAmount,
}: {
  deposits: DepositRequest[];
  withdrawals: WithdrawalRequest[];
  giftCards: GiftCardExchangeRequest[];
  depositAmount: number;
  withdrawalAmount: number;
}) {
  const [tab, setTab] = useState<Tab | null>(null);

  const cards: {
    key: Tab;
    label: string;
    count: number;
    amount: string;
  }[] = [
    {
      key: "deposits",
      label: "Pending deposits",
      count: deposits.length,
      amount: formatCurrency(depositAmount),
    },
    {
      key: "withdrawals",
      label: "Pending withdrawals",
      count: withdrawals.length,
      amount: formatCurrency(withdrawalAmount),
    },
    {
      key: "giftCards",
      label: "Gift cards in review",
      count: giftCards.length,
      amount: "In review",
    },
  ];

  const sheetMeta: Record<Tab, { title: string; subtitle?: string }> = {
    deposits: {
      title: "Pending deposits",
      subtitle: deposits.length
        ? `${deposits.length} awaiting confirmation · ${formatCurrency(depositAmount)}`
        : undefined,
    },
    withdrawals: {
      title: "Pending withdrawals",
      subtitle: withdrawals.length
        ? `${withdrawals.length} in progress · ${formatCurrency(withdrawalAmount)}`
        : undefined,
    },
    giftCards: {
      title: "Gift cards in review",
      subtitle: giftCards.length
        ? `${giftCards.length} card${giftCards.length === 1 ? "" : "s"} being valued`
        : undefined,
    },
  };

  return (
    <>
      <div className="overflow-hidden rounded-panel border border-line bg-surface shadow-card">
        <div className="grid grid-cols-3 divide-x divide-line">
          {cards.map((card) => (
            <div
              key={card.key}
              className="flex flex-col items-center px-2 py-4 text-center sm:px-4 sm:py-5"
            >
              <p className="text-[11px] font-medium leading-tight text-muted sm:text-[12px]">
                {card.label}
              </p>
              <p className="mt-1.5 text-[24px] font-semibold leading-none tracking-tight text-body tabular sm:text-[28px]">
                {card.count}
              </p>
              <p className="mt-1 text-[11px] text-muted tabular sm:text-[12px]">
                {card.amount}
              </p>
              <button
                type="button"
                onClick={() => setTab(card.key)}
                className="mt-2.5 inline-flex items-center gap-1 rounded-lg border border-line bg-surface-2 px-3 py-1.5 text-[11.5px] font-semibold text-brand-strong transition-colors hover:border-brand/50 hover:bg-brand-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
              >
                View
              </button>
            </div>
          ))}
        </div>
      </div>

      <BottomSheet
        open={tab !== null}
        onClose={() => setTab(null)}
        title={tab ? sheetMeta[tab].title : ""}
        subtitle={tab ? sheetMeta[tab].subtitle : undefined}
      >
        {tab === "deposits" ? (
          deposits.length ? (
            <ul className="space-y-2.5">
              {deposits.map((deposit) => {
                const crypto = deposit.method_type === "crypto";
                const awaitingPayment =
                  crypto && !String(deposit.payment_reference ?? "").trim();
                return (
                  <li
                    key={deposit.id}
                    className="rounded-card border border-line bg-surface-2 p-3.5"
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={
                          crypto
                            ? "flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700"
                            : "flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface text-brand-strong"
                        }
                      >
                        {crypto ? (
                          <Bitcoin className="size-4" aria-hidden />
                        ) : (
                          <Landmark className="size-4" aria-hidden />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-[13px] font-semibold text-body">
                            {crypto ? "Cryptocurrency payment" : "Bank transfer"}
                          </p>
                          <p className="shrink-0 text-[13.5px] font-semibold text-body tabular">
                            {formatCurrency(Number(deposit.amount), deposit.currency)}
                          </p>
                        </div>
                        <p className="mt-0.5 truncate text-[11.5px] text-muted tabular">
                          {deposit.reference} · {formatDateTime(deposit.created_at)}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                          <StatusBadge status={deposit.status} />
                          {awaitingPayment ? (
                            <Link
                              href={`/dashboard/deposit?method=crypto&session=${deposit.id}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-[11.5px] font-medium text-brand transition-colors hover:border-brand/40"
                            >
                              Resume payment
                              <ArrowUpRight className="size-3.5" aria-hidden />
                            </Link>
                          ) : (
                            <span className="text-[11px] text-muted">
                              Submitted {formatRelative(deposit.created_at)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptySheet
              text="No pending deposits. A deposit appears here from the moment you submit it until it is confirmed."
            />
          )
        ) : null}

        {tab === "withdrawals" ? (
          withdrawals.length ? (
            <ul className="space-y-2.5">
              {withdrawals.map((withdrawal) => {
                const destination = Object.values(
                  withdrawal.destination_details ?? {},
                ).filter(Boolean);
                return (
                  <li
                    key={withdrawal.id}
                    className="rounded-card border border-line bg-surface-2 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-[13px] font-semibold text-body">
                        {withdrawal.withdrawal_method?.name ?? "Withdrawal"}
                      </p>
                      <p className="shrink-0 text-[13.5px] font-semibold text-body tabular">
                        {formatCurrency(Number(withdrawal.amount), withdrawal.currency)}
                      </p>
                    </div>
                    <p className="mt-0.5 truncate text-[11.5px] text-muted tabular">
                      {withdrawal.reference} · {formatDateTime(withdrawal.created_at)}
                    </p>
                    {destination.length ? (
                      <p className="mt-1.5 truncate text-[11.5px] text-muted">
                        To: {destination.slice(0, 2).join(" · ")}
                      </p>
                    ) : null}
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <StatusBadge status={withdrawal.status} />
                      <span className="text-[11px] text-muted tabular">
                        Net {formatCurrency(Number(withdrawal.net_amount), withdrawal.currency)} ·
                        fee {formatCurrency(Number(withdrawal.fee), withdrawal.currency)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptySheet text="No pending withdrawals. A withdrawal appears here while it is being processed." />
          )
        ) : null}

        {tab === "giftCards" ? (
          giftCards.length ? (
            <ul className="space-y-2.5">
              {giftCards.map((card) => (
                <li
                  key={card.id}
                  className="rounded-card border border-line bg-surface-2 p-3.5"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-700">
                      <Gift className="size-4" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-[13px] font-semibold text-body">
                          Gift card · {String(card.denomination ?? "Card")}
                        </p>
                        <p className="shrink-0 text-[13.5px] font-semibold text-body tabular">
                          {formatCurrency(Number(card.card_value), card.currency)}
                        </p>
                      </div>
                      <p className="mt-0.5 truncate text-[11.5px] text-muted tabular">
                        {card.reference} · {formatDateTime(card.created_at)}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <StatusBadge status={card.status} />
                        <Link
                          href="/dashboard/gift-cards"
                          className="text-[11.5px] font-medium text-brand hover:text-brand-strong"
                        >
                          Open gift cards →
                        </Link>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptySheet text="No gift cards in review. Submitted cards appear here until they are valued." />
          )
        ) : null}
      </BottomSheet>
    </>
  );
}

function EmptySheet({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center py-8 text-center">
      <span className="flex size-11 items-center justify-center rounded-xl bg-surface-2 text-muted">
        <Clock className="size-5" aria-hidden />
      </span>
      <p className="mt-3 max-w-xs text-[12.5px] leading-relaxed text-muted">{text}</p>
    </div>
  );
}
