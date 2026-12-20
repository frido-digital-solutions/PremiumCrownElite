"use client";

import { useState } from "react";
import {
  Copy,
  Eye,
  Gift,
  Landmark,
  Send,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/ui/badge";
import {
  DepositProcessing,
  GiftCardProcessing,
  WithdrawalProcessing,
} from "./processing-forms";
import { CryptoVerification } from "./crypto-verification";
import { formatCurrency, formatDate, formatRelative } from "@/lib/utils";

const REVIEW_STATUSES = new Set(["pending", "under_review", "info_requested"]);
const WITHDRAWAL_OPEN_STATUSES = new Set([
  "pending",
  "under_review",
  "info_requested",
  "approved",
  "processing",
]);

function LockedNotice({ status, label }: { status: string; label: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface-2 px-4 py-3">
      <p className="text-[12.5px] text-muted">
        This {label} is already actioned. No further action is available.
      </p>
      <StatusBadge status={status} />
    </div>
  );
}

function EvidenceGrid({
  paths,
  links,
  emptyLabel,
}: {
  paths: string[];
  links: Record<string, string>;
  emptyLabel: string;
}) {
  if (!paths.length) {
    return <p className="text-[12.5px] text-muted">{emptyLabel}</p>;
  }

  return (
    <ul className="mt-2 grid gap-2 sm:grid-cols-2">
      {paths.map((path) => {
        const url = links?.[path] ?? null;
        const name = path.split("/").pop() ?? "file";
        const isImage = /\.(png|jpe?g|webp|gif|heic|bmp)$/i.test(name);
        if (!url) {
          return (
            <li
              key={path}
              className="flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-[11.5px] text-muted"
            >
              <Eye className="size-3.5 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1 truncate font-mono">{name}</span>
              <span className="text-[11px]">link unavailable</span>
            </li>
          );
        }
        return (
          <li key={path}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="block overflow-hidden rounded-lg border border-line bg-surface transition-colors hover:border-brand/50"
            >
              {isImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={url}
                  alt={name}
                  className="h-36 w-full bg-surface-2 object-contain"
                />
              ) : (
                <span className="flex h-36 items-center justify-center gap-2 px-3 text-[12px] font-medium text-body">
                  <Eye className="size-4" aria-hidden />
                  Open {name}
                </span>
              )}
              <span className="block truncate border-t border-line px-2.5 py-1.5 text-[11px] text-muted">
                {name}
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

function CopyLine({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-start gap-2">
      <span className="min-w-0 flex-1 break-all font-mono text-[13px] text-body">
        {value}
      </span>
      <button
        type="button"
        aria-label="Copy"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
          } catch {
            setCopied(false);
          }
        }}
        className="shrink-0 rounded-md p-1 text-muted transition-colors hover:bg-surface-2 hover:text-body"
      >
        {copied ? (
          <span className="text-[11px] font-medium text-accent-strong">Copied</span>
        ) : (
          <Copy className="size-3.5" aria-hidden />
        )}
      </button>
    </div>
  );
}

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
  evidenceLinks: Record<string, string>;
  notes: string | null;
  adminNotes: string | null;
  methodType: string;
  networkAsset: string | null;
  networkName: string | null;
  walletAddress: string | null;
  requiredConfirmations: number;
}

export function DepositRequestList({ rows }: { rows: AdminDepositRow[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = rows.find((row) => row.id === selectedId) ?? null;

  return (
    <>
      <ul className="divide-y divide-line">
        {rows.map((row) => (
          <li key={row.id}>
            <button
              type="button"
              onClick={() => setSelectedId(row.id)}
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
        onClose={() => setSelectedId(null)}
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
                  <dd className="mt-0.5 break-all text-[13px] font-medium text-body">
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
                <EvidenceGrid
                  paths={selected.evidence}
                  links={selected.evidenceLinks}
                  emptyLabel="No evidence was uploaded."
                />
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

            {REVIEW_STATUSES.has(selected.status) ? (
              <DepositProcessing
                key={selected.id}
                requestId={selected.id}
                amount={selected.amount}
                currency={selected.currency}
                onDone={() => setSelectedId(null)}
                approveDisabledReason={
                  selected.methodType === "crypto" && !selected.paymentReference
                    ? "This is a payment session. The customer has been shown the receiving address and a payment window, but has not submitted a transaction hash yet. Credit it once the transaction arrives and you have verified it on the network."
                    : null
                }
              />
            ) : (
              <LockedNotice status={selected.status} label="deposit" />
            )}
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
  cardCode: string | null;
  cardPin: string | null;
  images: string[];
  imageLinks: Record<string, string>;
  additionalInfo: string | null;
  userNote: string | null;
  createdAt: string;
  exchangeRate: number;
}

export function GiftCardRequestList({ rows }: { rows: AdminGiftCardRow[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = rows.find((row) => row.id === selectedId) ?? null;

  return (
    <>
      <ul className="divide-y divide-line">
        {rows.map((row) => (
          <li key={row.id}>
            <button
              type="button"
              onClick={() => setSelectedId(row.id)}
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
        onClose={() => setSelectedId(null)}
        title={`Exchange ${selected?.reference ?? ""}`}
        description="Verify the card credentials and the uploaded images."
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
              <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <dt className="text-[11.5px] uppercase tracking-[0.05em] text-muted">
                    Card code
                  </dt>
                  <dd className="mt-1">
                    {selected.cardCode ? (
                      <CopyLine value={selected.cardCode} />
                    ) : (
                      <span className="text-[13px] text-muted">Not provided</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11.5px] uppercase tracking-[0.05em] text-muted">
                    PIN
                  </dt>
                  <dd className="mt-1">
                    {selected.cardPin ? (
                      <CopyLine value={selected.cardPin} />
                    ) : (
                      <span className="text-[13px] text-muted">Not provided</span>
                    )}
                  </dd>
                </div>
              </dl>
            </div>

            {selected.images.length ? (
              <div>
                <p className="text-[12px] font-semibold text-body">
                  Uploaded images ({selected.images.length})
                </p>
                <EvidenceGrid
                  paths={selected.images}
                  links={selected.imageLinks}
                  emptyLabel="No images were uploaded."
                />
              </div>
            ) : null}

            {selected.additionalInfo || selected.userNote ? (
              <div>
                <p className="text-[12px] font-semibold text-body">
                  Customer note
                </p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                  {selected.additionalInfo || selected.userNote}
                </p>
              </div>
            ) : null}

            {REVIEW_STATUSES.has(selected.status) ? (
              <GiftCardProcessing
                key={selected.id}
                requestId={selected.id}
                cardValue={selected.cardValue}
                currency={selected.currency}
                exchangeRate={selected.exchangeRate}
                onDone={() => setSelectedId(null)}
              />
            ) : (
              <LockedNotice status={selected.status} label="exchange" />
            )}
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
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = rows.find((row) => row.id === selectedId) ?? null;

  return (
    <>
      <ul className="divide-y divide-line">
        {rows.map((row) => (
          <li key={row.id}>
            <button
              type="button"
              onClick={() => setSelectedId(row.id)}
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
        onClose={() => setSelectedId(null)}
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

            {WITHDRAWAL_OPEN_STATUSES.has(selected.status) ? (
              <WithdrawalProcessing
                key={selected.id}
                requestId={selected.id}
                netAmount={selected.netAmount}
                currency={selected.currency}
                status={selected.status}
                onDone={() => setSelectedId(null)}
              />
            ) : (
              <LockedNotice status={selected.status} label="withdrawal" />
            )}
          </div>
        ) : null}
      </Dialog>
    </>
  );
}
