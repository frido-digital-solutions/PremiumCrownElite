"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { BottomSheet } from "@/components/ui/sheet";
import { StatusBadge } from "@/components/ui/badge";
import { TREND_LABEL } from "@/components/dashboard/dashboard-helpers";
import { formatCurrency, formatDateTime, formatRelative } from "@/lib/utils";
import type { Transaction } from "@/lib/types";

/**
 * Transaction rows that open a full detail sheet when tapped. Used on the
 * dashboard ("compact") and on the transactions page ("full").
 */
export function TransactionsList({
  rows,
  variant = "full",
}: {
  rows: Transaction[];
  variant?: "compact" | "full";
}) {
  const [selected, setSelected] = useState<Transaction | null>(null);

  return (
    <>
      <ul className="divide-y divide-line">
        {rows.map((transaction) => {
          const credit = transaction.direction === "credit";
          return (
            <li key={transaction.id}>
              <button
                type="button"
                onClick={() => setSelected(transaction)}
                className="flex w-full items-center gap-3.5 px-5 py-3.5 text-left transition-colors hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-none"
              >
                <span
                  className={
                    credit
                      ? "flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-accent-strong"
                      : "flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-muted"
                  }
                >
                  {credit ? (
                    <ArrowDownLeft className="size-[17px]" aria-hidden />
                  ) : (
                    <ArrowUpRight className="size-[17px]" aria-hidden />
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-body">
                    {TREND_LABEL[transaction.type] ?? transaction.type}
                  </p>
                  {variant === "full" ? (
                    <>
                      <p className="mt-0.5 truncate text-[11.5px] text-muted">
                        {transaction.description || transaction.reference}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted tabular">
                        {transaction.reference} · {formatDateTime(transaction.created_at)}
                      </p>
                    </>
                  ) : (
                    <p className="mt-0.5 truncate text-[11.5px] text-muted tabular">
                      {transaction.reference} · {formatRelative(transaction.created_at)}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <p
                    className={
                      credit
                        ? "text-[13px] font-semibold text-accent-strong tabular"
                        : "text-[13px] font-semibold text-body tabular"
                    }
                  >
                    {credit ? "+" : "−"}
                    {formatCurrency(transaction.amount, transaction.currency)}
                  </p>
                  <StatusBadge status={transaction.status} />
                </div>
              </button>
            </li>
          );
        })}
      </ul>

      <BottomSheet
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={
          selected
            ? (TREND_LABEL[selected.type] ?? selected.type)
            : "Transaction"
        }
        subtitle={selected?.reference}
        footer={
          variant === "compact" ? (
            <Link
              href="/dashboard/transactions"
              className="block rounded-lg bg-ink px-4 py-2.5 text-center text-[13px] font-medium text-white transition-colors hover:bg-ink-soft"
            >
              View all transactions
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="block w-full rounded-lg bg-ink px-4 py-2.5 text-[13px] font-medium text-white transition-colors hover:bg-ink-soft"
            >
              Close
            </button>
          )
        }
      >
        {selected ? <TransactionDetail transaction={selected} /> : null}
      </BottomSheet>
    </>
  );
}

function TransactionDetail({ transaction }: { transaction: Transaction }) {
  const credit = transaction.direction === "credit";
  const metaEntries = Object.entries(transaction.meta ?? {}).filter(
    ([, value]) =>
      value !== null &&
      value !== undefined &&
      value !== "" &&
      typeof value !== "object",
  );

  const details: { label: string; value: string }[] = [
    {
      label: "Type",
      value: TREND_LABEL[transaction.type] ?? transaction.type,
    },
    { label: "Status", value: undefined as unknown as string },
    { label: "Direction", value: credit ? "Money in (credit)" : "Money out (debit)" },
    { label: "Reference", value: transaction.reference },
    {
      label: "Amount",
      value: formatCurrency(transaction.amount, transaction.currency),
    },
    { label: "Currency", value: transaction.currency },
    { label: "Date", value: formatDateTime(transaction.created_at) },
    ...(transaction.completed_at
      ? [{ label: "Completed", value: formatDateTime(transaction.completed_at) }]
      : []),
    { label: "Last updated", value: formatDateTime(transaction.updated_at) },
    ...(transaction.bucket
      ? [{ label: "Balance", value: transaction.bucket }]
      : []),
    ...(transaction.description
      ? [{ label: "Description", value: transaction.description }]
      : []),
    ...(transaction.notes ? [{ label: "Notes", value: transaction.notes }] : []),
    ...(transaction.related_type
      ? [
          {
            label: "Related to",
            value: transaction.related_id
              ? `${transaction.related_type} · ${transaction.related_id}`
              : transaction.related_type,
          },
        ]
      : []),
    ...metaEntries.map(([key, value]) => ({
      label: key.replace(/[_-]+/g, " ").replace(/^\w/, (c) => c.toUpperCase()),
      value: String(value),
    })),
  ];

  return (
    <div>
      {/* Amount hero */}
      <div className="rounded-card border border-line bg-surface-2 p-4 text-center">
        <span
          className={
            credit
              ? "mx-auto flex size-11 items-center justify-center rounded-xl bg-emerald-50 text-accent-strong"
              : "mx-auto flex size-11 items-center justify-center rounded-xl bg-slate-100 text-muted"
          }
        >
          {credit ? (
            <ArrowDownLeft className="size-5" aria-hidden />
          ) : (
            <ArrowUpRight className="size-5" aria-hidden />
          )}
        </span>
        <p
          className={
            credit
              ? "mt-3 text-[26px] font-semibold leading-none tracking-tight text-accent-strong tabular"
              : "mt-3 text-[26px] font-semibold leading-none tracking-tight text-body tabular"
          }
        >
          {credit ? "+" : "−"}
          {formatCurrency(transaction.amount, transaction.currency)}
        </p>
        <p className="mt-2 text-[12px] text-muted">
          {credit ? "Money in" : "Money out"} · {formatRelative(transaction.created_at)}
        </p>
        <div className="mt-2.5 flex justify-center">
          <StatusBadge status={transaction.status} />
        </div>
      </div>

      {/* Details */}
      <dl className="mt-4 divide-y divide-line rounded-card border border-line">
        {details.map((row) => (
          <div
            key={row.label}
            className="flex items-start justify-between gap-4 px-4 py-2.5 text-[12.5px]"
          >
            <dt className="shrink-0 text-muted">{row.label}</dt>
            <dd className="min-w-0 break-words text-right font-medium capitalize text-body tabular">
              {row.label === "Status" ? (
                <StatusBadge status={transaction.status} />
              ) : (
                row.value
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
