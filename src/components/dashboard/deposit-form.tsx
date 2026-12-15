"use client";

import { useEffect, useMemo, useState } from "react";
import { useActionState } from "react";
import { Banknote, Bitcoin, Check, Copy, QrCode, Timer } from "lucide-react";
import {
  ActionFeedback,
  FieldErrorText,
  SubmitButton,
} from "@/components/auth/form-parts";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { FileUpload, type UploadedFile } from "@/components/ui/file-upload";
import { Tabs } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type {
  BankAccount,
  CryptoNetwork,
  DepositMethod,
  GiftCardBrand,
} from "@/lib/types";
import {
  submitBankDepositAction,
  submitCryptoDepositAction,
} from "@/app/actions/financial";

export function DepositForm({
  depositMethods,
  bankAccounts,
  cryptoNetworks,
  brands,
  minAmount,
  maxAmount,
}: {
  depositMethods: DepositMethod[];
  bankAccounts: BankAccount[];
  cryptoNetworks: CryptoNetwork[];
  brands: GiftCardBrand[];
  minAmount: number;
  maxAmount: number;
}) {
  const [tab, setTab] = useState("bank");

  return (
    <Tabs
      value={tab}
      onValueChange={setTab}
      items={[
        { value: "bank", label: "Bank transfer" },
        { value: "crypto", label: "Cryptocurrency" },
      ]}
      className="mb-5"
    >
      {tab === "bank" ? (
        <BankDepositTab
          bankAccounts={bankAccounts}
          minAmount={minAmount}
          maxAmount={maxAmount}
        />
      ) : (
        <CryptoDepositTab
          networks={cryptoNetworks}
          minAmount={minAmount}
          maxAmount={maxAmount}
        />
      )}
    </Tabs>
  );
}

/* -------------------------------------------------------------------------- */
/* Bank transfer                                                               */
/* -------------------------------------------------------------------------- */

function BankDepositTab({
  bankAccounts,
  minAmount,
  maxAmount,
}: {
  bankAccounts: BankAccount[];
  minAmount: number;
  maxAmount: number;
}) {
  const [state, formAction] = useActionState(submitBankDepositAction, null);
  const [selected, setSelected] = useState<string>(bankAccounts[0]?.id ?? "");
  const [evidence, setEvidence] = useState<UploadedFile[]>([]);
  const errors = state?.success === false ? state.fieldErrors : undefined;

  const account = useMemo(
    () => bankAccounts.find((entry) => entry.id === selected) ?? null,
    [bankAccounts, selected],
  );

  if (!bankAccounts.length) {
    return (
      <div className="rounded-card border border-line bg-surface p-6 text-center shadow-card">
        <p className="text-[14px] font-semibold text-body">
          No bank accounts are available right now
        </p>
        <p className="mt-1.5 text-[13px] text-muted">
          Our administrators have not published a receiving account at the
          moment. Please check back shortly.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} noValidate className="space-y-5">
      <ActionFeedback state={state} />

      <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        <div className="space-y-5">
          <Field label="Receiving account" required htmlFor="bankAccountId">
            <Select
              id="bankAccountId"
              name="bankAccountId"
              value={selected}
              onChange={(event) => setSelected(event.target.value)}
              options={bankAccounts.map((entry) => ({
                value: entry.id,
                label: `${entry.bank_name} — ${entry.account_number} (${entry.currency})`,
              }))}
            />
            <FieldErrorText errors={errors} name="bankAccountId" />
          </Field>

          <Field
            label="Amount you are depositing"
            required
            htmlFor="amount"
            hint={`Between ${minAmount} and ${maxAmount.toLocaleString("en-US")}.`}
          >
            <Input
              id="amount"
              name="amount"
              type="number"
              step="0.01"
              min={minAmount}
              max={maxAmount}
              placeholder="0.00"
              required
            />
            <FieldErrorText errors={errors} name="amount" />
          </Field>

          <Field
            label="Payment reference"
            htmlFor="paymentReference"
            hint="The reference from your bank receipt or transfer confirmation."
          >
            <Input id="paymentReference" name="paymentReference" />
            <FieldErrorText errors={errors} name="paymentReference" />
          </Field>

          <Field label="Payment evidence" required>
            <FileUpload
              folder="deposits"
              name="evidence"
              files={evidence}
              onChange={setEvidence}
              max={4}
              accept="image/*,.pdf"
              label="Upload your receipt or transfer confirmation"
              hint="A screenshot of the transfer confirmation is required"
              invalid={Boolean(errors?.evidence?.[0])}
              error={errors?.evidence?.[0]}
              required
            />
          </Field>

          <Field label="Anything we should know?" htmlFor="notes">
            <Input id="notes" name="notes" placeholder="Optional" />
            <FieldErrorText errors={errors} name="notes" />
          </Field>

          <SubmitButton pendingLabel="Submitting your deposit…">
            Submit deposit request
          </SubmitButton>
        </div>

        <InstructionsPanel account={account} />
      </div>
    </form>
  );
}

function InstructionsPanel({ account }: { account: BankAccount | null }) {
  if (!account) return null;

  const rows = [
    { label: "Bank name", value: account.bank_name },
    { label: "Account name", value: account.account_name },
    { label: "Account number", value: account.account_number },
    { label: "Routing / SWIFT", value: account.routing_number ?? account.swift_code ?? "—" },
    { label: "IBAN", value: account.iban ?? "—" },
    { label: "Currency", value: account.currency },
  ];

  return (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <div className="rounded-card border border-line bg-surface p-5 shadow-card">
        <h3 className="flex items-center gap-2 text-[14px] font-semibold tracking-tight text-body">
          <Banknote className="size-4 text-brand-strong" aria-hidden />
          Transfer instructions
        </h3>

        <dl className="mt-4 space-y-2.5">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-4 border-b border-line pb-2.5 last:border-0 last:pb-0"
            >
              <dt className="text-[12.5px] text-muted">{row.label}</dt>
              <dd className="text-right text-[13px] font-medium text-body tabular">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>

        <CopyRow label="Account number" value={account.account_number} />

        {account.instructions ? (
          <p className="mt-4 rounded-lg border-l-2 border-brand bg-surface-2 p-3.5 text-[12.5px] leading-relaxed text-muted">
            {account.instructions}
          </p>
        ) : null}

        <p className="mt-4 text-[11.5px] leading-relaxed text-muted">
          Funds are credited only after the payment has been verified. Your
          balance updates as soon as an administrator approves the request.
        </p>
      </div>
    </aside>
  );
}

export function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1800);
        } catch {
          setCopied(false);
        }
      }}
      className="mt-3 flex w-full items-center justify-between gap-3 rounded-lg border border-line bg-surface-2 px-3 py-2.5 text-left transition-colors hover:border-brand/40"
    >
      <span className="min-w-0">
        <span className="block text-[11px] uppercase tracking-[0.06em] text-muted">
          {label}
        </span>
        <span className="mt-0.5 block truncate font-mono text-[12.5px] text-body">
          {value}
        </span>
      </span>
      <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-surface text-muted">
        {copied ? (
          <Check className="size-3.5 text-accent-strong" aria-hidden />
        ) : (
          <Copy className="size-3.5" aria-hidden />
        )}
      </span>
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* Cryptocurrency                                                              */
/* -------------------------------------------------------------------------- */

function CryptoDepositTab({
  networks,
  minAmount,
  maxAmount,
}: {
  networks: CryptoNetwork[];
  minAmount: number;
  maxAmount: number;
}) {
  const [state, formAction] = useActionState(submitCryptoDepositAction, null);
  const [selected, setSelected] = useState<string>(networks[0]?.id ?? "");
  const errors = state?.success === false ? state.fieldErrors : undefined;

  const network = useMemo(
    () => networks.find((entry) => entry.id === selected) ?? null,
    [networks, selected],
  );

  if (!networks.length) {
    return (
      <div className="rounded-card border border-line bg-surface p-6 text-center shadow-card">
        <p className="text-[14px] font-semibold text-body">
          No cryptocurrency networks are available right now
        </p>
        <p className="mt-1.5 text-[13px] text-muted">
          Our administrators have not published a receiving address at the
          moment. Please check back shortly.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} noValidate className="space-y-5">
      <ActionFeedback state={state} />

      <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        <div className="space-y-5">
          <Field label="Asset and network" required htmlFor="cryptoNetworkId">
            <Select
              id="cryptoNetworkId"
              name="cryptoNetworkId"
              value={selected}
              onChange={(event) => setSelected(event.target.value)}
              options={networks.map((entry) => ({
                value: entry.id,
                label: `${entry.asset} — ${entry.network}`,
              }))}
            />
            <FieldErrorText errors={errors} name="cryptoNetworkId" />
          </Field>

          <Field
            label="Amount you are depositing"
            required
            htmlFor="amount"
            hint={`Between ${minAmount} and ${maxAmount.toLocaleString("en-US")}.`}
          >
            <Input
              id="amount"
              name="amount"
              type="number"
              step="0.01"
              min={minAmount}
              max={maxAmount}
              placeholder="0.00"
              required
            />
            <FieldErrorText errors={errors} name="amount" />
          </Field>

          <Field
            label="Transaction hash"
            required
            htmlFor="txHash"
            hint="The hash from your wallet or the network explorer."
          >
            <Input
              id="txHash"
              name="txHash"
              placeholder="0x…"
              className="font-mono"
              required
            />
            <FieldErrorText errors={errors} name="txHash" />
          </Field>

          <Field label="Anything we should know?" htmlFor="notes">
            <Input id="notes" name="notes" placeholder="Optional" />
            <FieldErrorText errors={errors} name="notes" />
          </Field>

          <SubmitButton pendingLabel="Creating your deposit session…">
            Submit deposit request
          </SubmitButton>
        </div>

        {network ? <CryptoPanel network={network} /> : null}
      </div>
    </form>
  );
}

function CryptoPanel({ network }: { network: CryptoNetwork }) {
  return (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <div className="rounded-card border border-line bg-surface p-5 shadow-card">
        <h3 className="flex items-center gap-2 text-[14px] font-semibold tracking-tight text-body">
          <Bitcoin className="size-4 text-brand-strong" aria-hidden />
          Send to this address
        </h3>

        <div className="mt-4 flex flex-col items-center gap-4 rounded-xl border border-line bg-surface-2 p-4">
          {network.qr_code_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={network.qr_code_url}
              alt={`QR code for ${network.asset} on ${network.network}`}
              className="size-40 rounded-lg bg-white p-1.5 object-contain"
            />
          ) : (
            <span className="flex size-40 items-center justify-center rounded-lg bg-white text-slate-300">
              <QrCode className="size-16" aria-hidden />
            </span>
          )}

          <div className="w-full">
            <p className="text-[11px] uppercase tracking-[0.06em] text-muted">
              {network.asset} · {network.network}
            </p>
            <p className="mt-1 break-all font-mono text-[12px] leading-relaxed text-body">
              {network.wallet_address}
            </p>
          </div>
        </div>

        <CopyRow label="Wallet address" value={network.wallet_address} />

        <dl className="mt-4 space-y-2.5">
          {[
            {
              label: "Minimum deposit",
              value: network.min_amount
                ? network.min_amount.toLocaleString("en-US")
                : "—",
            },
            {
              label: "Maximum deposit",
              value: network.max_amount
                ? network.max_amount.toLocaleString("en-US")
                : "No limit",
            },
            {
              label: "Confirmations required",
              value: String(network.confirmations ?? 1),
            },
            { label: "Session window", value: `${network.session_ttl_minutes ?? 30} minutes` },
          ].map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-3 text-[12.5px]"
            >
              <dt className="text-muted">{row.label}</dt>
              <dd className="font-medium text-body tabular">{row.value}</dd>
            </div>
          ))}
        </dl>

        {network.instructions ? (
          <p className="mt-4 rounded-lg border-l-2 border-brand bg-surface-2 p-3.5 text-[12.5px] leading-relaxed text-muted">
            {network.instructions}
          </p>
        ) : null}

        <p className="mt-4 text-[11.5px] leading-relaxed text-muted">
          Send only {network.asset} on the {network.network} network to this
          address. We verify the transaction against the network before crediting
          your balance.
        </p>
      </div>
    </aside>
  );
}

/* -------------------------------------------------------------------------- */
/* Countdown                                                                   */
/* -------------------------------------------------------------------------- */

export function SessionCountdown({
  expiresAt,
  className,
}: {
  expiresAt: string;
  className?: string;
}) {
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, new Date(expiresAt).getTime() - Date.now()),
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setRemaining(Math.max(0, new Date(expiresAt).getTime() - Date.now()));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt]);

  const totalSeconds = Math.floor(remaining / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const expired = remaining <= 0;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-semibold tabular",
        expired
          ? "bg-rose-50 text-danger"
          : remaining < 5 * 60 * 1000
            ? "bg-amber-50 text-amber-700"
            : "bg-surface-2 text-muted",
        className,
      )}
    >
      <Timer className="size-3.5" aria-hidden />
      {expired
        ? "Session expired"
        : `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")} remaining`}
    </span>
  );
}
