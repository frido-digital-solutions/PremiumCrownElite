"use client";

import { useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Copy,
  Eye,
  Gift,
  Landmark,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/ui/badge";
import {
  DepositProcessing,
  GiftCardProcessing,
  WithdrawalProcessing,
} from "./processing-forms";
import { CryptoVerification } from "./crypto-verification";
import { formatCurrency, formatDate, formatRelative } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Deposits                                                                    */
/* -------------------------------------------------------------------------- */

export interface AdminDepositRow {
  id: string;
  reference: string;
  userEmail: string;
  amount: number;
  currency: string;
  method: string;
  status: string;
  paymentReference: string | null;
  createdAt: string;
  expiresAt: string | null;
  evidence: string[];
  notes: string | null;
  adminNotes: string | null;
  methodType: string;
  networkAsset: string | null;
  networkName: string | null;
  walletAddress: string | null;
  requiredConfirmations: number;
}

export function DepositRequestList({ rows }: { rows: AdminDepositRow[] }) {
  const [selected, setSelected] = useState<AdminDepositRow | null>(null);

  return (
    <>
      <ul className="divide-y divide-line">
        {rows.map((row) => (
          <li key={row.id}>
            <button
              type="button"
              onClick={() => setSelected(row)}
              className="flex w-full flex-wrap items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-surface-2"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-brand-strong">
                <Landmark className="size-4" aria-hidden />
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-body">
                  {row.userEmail}
                </p>
                <p className="truncate text-[11.5px] text-muted tabular">
                  {row.reference} · {row.method} · {formatDate(row.createdAt)}
                </p>
              </div>

              <div className="flex w-32 flex-col items-end gap-1.5">
                <span className="text-[13px] font-semibold text-body tabular">
                  {formatCurrency(row.amount, row.currency)}
                </span>
                <StatusBadge status={row.status} />
              </div>
            </button>
          </li>
        ))}
      </ul>

      <Dialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Deposit ${selected?.reference ?? ""}`}
        description="Review the evidence and the payment reference before deciding."
        size="lg"
      >
        {selected ? (
          <div className="space-y-5">
            <dl className="grid gap-x-6 gap-y-3 rounded-xl bg-surface-2 p-4 sm:grid-cols-2">
              {[
                { label: "Customer", value: selected.userEmail },
                { label: "Requested amount", value: formatCurrency(selected.amount, selected.currency) },
                { label: "Method", value: selected.method },
                { label: "Payment reference", value: selected.paymentReference ?? "—" },
                { label: "Submitted", value: formatDate(selected.createdAt) },
                { label: "Session expires", value: selected.expiresAt ? formatRelative(selected.expiresAt) : "—" },
              ].map((row) => (
                <div key={row.label}>
                  <dt className="text-[11.5px] uppercase tracking-[0.05em] text-muted">
                    {row.label}
                  </dt>
                  <dd className="mt-0.5 text-[13px] font-medium text-body">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>

            {selected.notes ? (
              <div>
                <p className="text-[12px] font-semibold text-body">Customer note</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                  {selected.notes}
                </p>
              </div>
            ) : null}

            {selected.evidence.length ? (
              <div>
                <p className="text-[12px] font-semibold text-body">
                  Payment evidence ({selected.evidence.length})
                </p>
                <ul className="mt-2 space-y-1.5">
                  {selected.evidence.map((path) => (
                    <li
                      key={path}
                      className="flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-[11.5px] text-muted"
                    >
                      <Eye className="size-3.5 shrink-0" aria-hidden />
                      <span className="min-w-0 flex-1 truncate font-mono">
                        {path.split("/").pop()}
                      </span>
                      <Copy className="size-3.5 shrink-0" aria-hidden />
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-[11px] leading-relaxed text-muted">
                  Evidence is stored privately. A screenshot on its own is not
                  treated as proof that a payment was made.
                </p>
              </div>
            ) : (
              <p className="text-[12.5px] text-muted">No evidence was uploaded.</p>
            )}

            {selected.methodType === "crypto" ? (
              <CryptoVerification
                requestId={selected.id}
                txHash={selected.paymentReference}
                walletAddress={selected.walletAddress}
                asset={selected.networkAsset}
                network={selected.networkName}
                requiredConfirmations={selected.requiredConfirmations}
              />
            ) : null}

            <DepositProcessing
              requestId={selected.id}
              amount={selected.amount}
              currency={selected.currency}
              approveDisabledReason={
                selected.methodType === "crypto" && !selected.paymentReference
                  ? "This is a payment session. The customer has been shown the receiving address and a payment window, but has not submitted a transaction hash yet. Credit it once the transaction arrives and you have verified it on the network."
                  : null
              }
            />
          </div>
        ) : null}
      </Dialog>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Gift cards                                                                  */
/* -------------------------------------------------------------------------- */

export interface AdminGiftCardRow {
  id: string;
  reference: string;
  userEmail: string;
  brandName: string;
  cardValue: number;
  approvedValue: number | null;
  currency: string;
  status: string;
  cardCodeLast4: string | null;
  cardPinLast4: string | null;
  images: string[];
  additionalInfo: string | null;
  userNote: string | null;
  createdAt: string;
  exchangeRate: number;
}

export function GiftCardRequestList({ rows }: { rows: AdminGiftCardRow[] }) {
  const [selected, setSelected] = useState<AdminGiftCardRow | null>(null);

  return (
    <>
      <ul className="divide-y divide-line">
        {rows.map((row) => (
          <li key={row.id}>
            <button
              type="button"
              onClick={() => setSelected(row)}
              className="flex w-full flex-wrap items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-surface-2"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-brand-strong">
                <Gift className="size-4" aria-hidden />
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-body">
                  {row.brandName}
                </p>
                <p className="truncate text-[11.5px] text-muted tabular">
                  {row.reference} · {row.userEmail} ·{" "}
                  {formatRelative(row.createdAt)}
                </p>
              </div>

              <div className="flex w-32 flex-col items-end gap-1.5">
                <span className="text-[13px] font-semibold text-body tabular">
                  {formatCurrency(row.approvedValue ?? row.cardValue, row.currency)}
                </span>
                <StatusBadge status={row.status} />
              </div>
            </button>
          </li>
        ))}
      </ul>

      <Dialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Exchange ${selected?.reference ?? ""}`}
        description="Restricted processing view. Card details are never shown in the list."
        size="lg"
      >
        {selected ? (
          <div className="space-y-5">
            <dl className="grid gap-x-6 gap-y-3 rounded-xl bg-surface-2 p-4 sm:grid-cols-2">
              {[
                { label: "Customer", value: selected.userEmail },
                { label: "Brand", value: selected.brandName },
                { label: "Card value", value: formatCurrency(selected.cardValue, selected.currency) },
                { label: "Approved value", value: selected.approvedValue ? formatCurrency(selected.approvedValue, selected.currency) : "—" },
                { label: "Exchange rate", value: selected.exchangeRate.toFixed(2) },
                { label: "Submitted", value: formatDate(selected.createdAt) },
              ].map((row) => (
                <div key={row.label}>
                  <dt className="text-[11.5px] uppercase tracking-[0.05em] text-muted">
                    {row.label}
                  </dt>
                  <dd className="mt-0.5 text-[13px] font-medium text-body">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="rounded-xl border border-line p-4">
              <p className="text-[12px] font-semibold text-body">
                Card credentials
              </p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                Only the last four characters are shown here. The full code is
                encrypted and can be revealed in the restricted processing view
                when you need to verify the card.
              </p>
              <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <dt className="text-[11.5px] uppercase tracking-[0.05em] text-muted">
                    Card code
                  </dt>
                  <dd className="mt-0.5 font-mono text-[13px] text-body">
                    {selected.cardCodeLast4
                      ? `••••${selected.cardCodeLast4}`
                      : "Not provided"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11.5px] uppercase tracking-[0.05em] text-muted">
                    PIN
                  </dt>
                  <dd className="mt-0.5 font-mono text-[13px] text-body">
                    {selected.cardPinLast4
                      ? `••••${selected.cardPinLast4}`
                      : "Not provided"}
                  </dd>
                </div>
              </dl>
            </div>

            {selected.images.length ? (
              <div>
                <p className="text-[12px] font-semibold text-body">
                  Uploaded images ({selected.images.length})
                </p>
                <ul className="mt-2 space-y-1.5">
                  {selected.images.map((path) => (
                    <li
                      key={path}
                      className="flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-[11.5px] text-muted"
                    >
                      <Eye className="size-3.5 shrink-0" aria-hidden />
                      <span className="min-w-0 flex-1 truncate font-mono">
                        {path.split("/").pop()}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {selected.additionalInfo ? (
              <div>
                <p className="text-[12px] font-semibold text-body">
                  Customer note
                </p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                  {selected.additionalInfo}
                </p>
              </div>
            ) : null}

            <GiftCardProcessing
              requestId={selected.id}
              cardValue={selected.cardValue}
              currency={selected.currency}
              exchangeRate={selected.exchangeRate}
            />
          </div>
        ) : null}
      </Dialog>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Withdrawals                                                                 */
/* -------------------------------------------------------------------------- */

export interface AdminWithdrawalRow {
  id: string;
  reference: string;
  userEmail: string;
  methodName: string;
  amount: number;
  fee: number;
  netAmount: number;
  currency: string;
  status: string;
  destination: Record<string, string>;
  paymentReference: string | null;
  createdAt: string;
  adminNotes: string | null;
}

export function WithdrawalRequestList({
  rows,
}: {
  rows: AdminWithdrawalRow[];
}) {
  const [selected, setSelected] = useState<AdminWithdrawalRow | null>(null);

  return (
    <>
      <ul className="divide-y divide-line">
        {rows.map((row) => (
          <li key={row.id}>
            <button
              type="button"
              onClick={() => setSelected(row)}
              className="flex w-full flex-wrap items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-surface-2"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-brand-strong">
                <Send className="size-4" aria-hidden />
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-body">
                  {row.methodName}
                </p>
                <p className="truncate text-[11.5px] text-muted tabular">
                  {row.reference} · {row.userEmail} ·{" "}
                  {formatRelative(row.createdAt)}
                </p>
              </div>

              <div className="flex w-32 flex-col items-end gap-1.5">
                <span className="text-[13px] font-semibold text-body tabular">
                  {formatCurrency(row.netAmount, row.currency)}
                </span>
                <StatusBadge status={row.status} />
              </div>
            </button>
          </li>
        ))}
      </ul>

      <Dialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Withdrawal ${selected?.reference ?? ""}`}
        description="Check the destination details before releasing funds."
        size="lg"
      >
        {selected ? (
          <div className="space-y-5">
            <dl className="grid gap-x-6 gap-y-3 rounded-xl bg-surface-2 p-4 sm:grid-cols-2">
              {[
                { label: "Customer", value: selected.userEmail },
                { label: "Method", value: selected.methodName },
                { label: "Amount", value: formatCurrency(selected.amount, selected.currency) },
                { label: "Fee", value: formatCurrency(selected.fee, selected.currency) },
                { label: "Net payout", value: formatCurrency(selected.netAmount, selected.currency) },
                { label: "Submitted", value: formatDate(selected.createdAt) },
              ].map((row) => (
                <div key={row.label}>
                  <dt className="text-[11.5px] uppercase tracking-[0.05em] text-muted">
                    {row.label}
                  </dt>
                  <dd className="mt-0.5 text-[13px] font-medium text-body">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="rounded-xl border border-line p-4">
              <p className="text-[12px] font-semibold text-body">
                Destination details
              </p>
              <dl className="mt-2.5 space-y-2">
                {Object.entries(selected.destination ?? {}).map(([key, value]) => (
                  <div key={key} className="flex gap-4 text-[12.5px]">
                    <dt className="w-32 shrink-0 capitalize text-muted">
                      {key.replace(/_/g, " ")}
                    </dt>
                    <dd className="min-w-0 flex-1 break-all font-mono text-body">
                      {value || "—"}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <WithdrawalProcessing
              requestId={selected.id}
              netAmount={selected.netAmount}
              currency={selected.currency}
              status={selected.status}
            />
          </div>
        ) : null}
      </Dialog>
    </>
  );
}
