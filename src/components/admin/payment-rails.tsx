"use client";

import { useActionState, useState } from "react";
import { AlertTriangle, Info } from "lucide-react";
import {
  ActionFeedback,
  SubmitButton,
} from "@/components/auth/form-parts";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Field, Input, Select, Switch, Textarea } from "@/components/ui/input";
import { CryptoLogo } from "@/components/brand/crypto-logo";
import {
  saveBankDetailsAction,
  saveCryptoNetworkAction,
} from "@/app/actions/admin";
import type { BankAccount, CryptoNetwork } from "@/lib/types";

type BankDetails = Pick<
  BankAccount,
  | "id"
  | "bank_name"
  | "account_name"
  | "account_number"
  | "routing_number"
  | "swift_code"
  | "iban"
  | "currency"
  | "instructions"
  | "is_active"
>;

type NetworkRow = Pick<
  CryptoNetwork,
  | "id"
  | "asset"
  | "network"
  | "wallet_address"
  | "explorer_url"
  | "min_amount"
  | "max_amount"
  | "confirmations"
  | "session_ttl_minutes"
  | "instructions"
  | "is_active"
  | "logo_url"
  | "brand_color"
>;

/* -------------------------------------------------------------------------- */
/* Bank details                                                                */
/* -------------------------------------------------------------------------- */

export interface CurrencyOption {
  code: string;
  name: string;
  symbol: string | null;
}

/**
 * The one set of receiving bank details.
 *
 * The platform publishes a single receiving account, so this is an edit form
 * with the values already filled in rather than a list with an "add" button.
 * The deposit method is resolved on the server; there is no identifier to
 * type in by hand.
 */
export function BankDetailsEditor({
  account,
  currencies,
}: {
  account: BankDetails | null;
  currencies: CurrencyOption[];
}) {
  const [state, formAction] = useActionState(saveBankDetailsAction, null);
  const [published, setPublished] = useState(account?.is_active ?? false);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[16px] font-semibold tracking-tight text-body">
            Receiving bank details
          </h2>
          <p className="mt-0.5 max-w-2xl text-[12.5px] leading-relaxed text-muted">
            This is the single account customers are given when they choose a
            bank transfer. Edit the values below and save — the change is
            visible to customers immediately.
          </p>
        </div>
        <Badge tone={published ? "positive" : "muted"}>
          {published ? "Published to customers" : "Not published"}
        </Badge>
      </div>

      {!account ? (
        <Alert tone="info" title="No receiving account yet">
          Nothing has been created for bank transfers. Fill in the details
          below and save — the platform will create the receiving account for
          you.
        </Alert>
      ) : null}

      {account && !account.account_number ? (
        <Alert tone="warning" title="The account number is empty">
          Customers are shown the details you save here. Add the account
          number before publishing, otherwise they will see an incomplete
          instruction.
        </Alert>
      ) : null}

      <form
        action={formAction}
        noValidate
        className="rounded-card border border-line bg-surface p-5 shadow-card sm:p-6"
      >
        <ActionFeedback state={state} />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Bank name" required htmlFor="bankName">
            <Input
              id="bankName"
              name="bankName"
              defaultValue={account?.bank_name ?? ""}
              placeholder="Premium Crown Elite"
              required
            />
          </Field>

          <Field
            label="Name on the account"
            required
            htmlFor="accountName"
            hint="The account holder exactly as the bank records it."
          >
            <Input
              id="accountName"
              name="accountName"
              defaultValue={account?.account_name ?? ""}
              placeholder="Premium Crown Elite"
              required
            />
          </Field>

          <Field label="Account number" htmlFor="accountNumber">
            <Input
              id="accountNumber"
              name="accountNumber"
              defaultValue={account?.account_number ?? ""}
              placeholder="0123456789"
              className="font-mono"
            />
          </Field>

          <Field
            label="Currency"
            required
            htmlFor="currency"
            hint="Taken from the currencies the platform supports."
          >
            <Select
              id="currency"
              name="currency"
              defaultValue={account?.currency ?? "USD"}
              options={currencies.map((currency) => ({
                value: currency.code,
                label: `${currency.code} — ${currency.name}`,
              }))}
            />
          </Field>

          <Field
            label="Routing number"
            htmlFor="routingNumber"
            hint="Optional. Used by customers in the United States."
          >
            <Input
              id="routingNumber"
              name="routingNumber"
              defaultValue={account?.routing_number ?? ""}
              placeholder="110000000"
              className="font-mono"
            />
          </Field>

          <Field
            label="SWIFT / BIC"
            htmlFor="swiftCode"
            hint="Optional. Required for international transfers."
          >
            <Input
              id="swiftCode"
              name="swiftCode"
              defaultValue={account?.swift_code ?? ""}
              placeholder="PCCEUS33"
              className="font-mono"
            />
          </Field>

          <Field
            label="IBAN"
            htmlFor="iban"
            hint="Optional. Used by customers in Europe and Africa."
          >
            <Input
              id="iban"
              name="iban"
              defaultValue={account?.iban ?? ""}
              placeholder="GB33BUKB20201555555555"
              className="font-mono"
            />
          </Field>

          <div className="sm:col-span-2">
            <Field
              label="Instructions shown to customers"
              htmlFor="bankInstructions"
              hint="What the customer should do, and what you need from them."
            >
              <Textarea
                id="bankInstructions"
                name="instructions"
                defaultValue={account?.instructions ?? ""}
                rows={3}
                placeholder="Transfer the exact amount, then submit your payment reference and a copy of the confirmation."
              />
            </Field>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
          <div className="min-w-0 flex-1">
            <input type="hidden" name="isActive" value={published ? "true" : "false"} />
            <Switch
              checked={published}
              onCheckedChange={setPublished}
              label="Publish these details to customers"
              description="When this is off, customers are told that no receiving account is available yet."
            />
          </div>
          <SubmitButton
            pendingLabel="Saving…"
            fullWidth={false}
            className="h-11 shrink-0 px-6"
          >
            Save bank details
          </SubmitButton>
        </div>
      </form>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Cryptocurrency networks                                                     */
/* -------------------------------------------------------------------------- */

/**
 * The fixed catalogue of cryptocurrency networks.
 *
 * Every network the platform supports is listed here with its real logo. The
 * administrator publishes the receiving address, sets how long the payment
 * window lasts and decides whether customers can use the network.
 */
export function CryptoNetworksEditor({
  networks,
}: {
  networks: NetworkRow[];
}) {
  const published = networks.filter(
    (network) => network.is_active && network.wallet_address,
  ).length;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[16px] font-semibold tracking-tight text-body">
            Cryptocurrency networks
          </h2>
          <p className="mt-0.5 max-w-2xl text-[12.5px] leading-relaxed text-muted">
            These are the networks customers can pay with. Paste the receiving
            address for each one you want to accept, set how long the payment
            window lasts, then publish it. A network without an address is
            never shown to a customer.
          </p>
        </div>
        <Badge tone={published ? "positive" : "muted"}>
          {published} of {networks.length} published
        </Badge>
      </div>

      <Alert tone="info" title="How a customer pays">
        The customer picks a network and an amount, sees a QR code of the
        address you published and a countdown, then sends the funds and
        submits the transaction hash. Funds are only credited once you verify
        the payment.
      </Alert>

      <div className="grid gap-4 xl:grid-cols-2">
        {networks.map((network) => (
          <CryptoNetworkCard key={network.id} network={network} />
        ))}
      </div>
    </section>
  );
}

function CryptoNetworkCard({ network }: { network: NetworkRow }) {
  const [state, formAction] = useActionState(saveCryptoNetworkAction, null);
  const [published, setPublished] = useState(network.is_active);
  const [address, setAddress] = useState(network.wallet_address ?? "");

  const ready = address.trim().length > 0;

  return (
    <form
      action={formAction}
      noValidate
      className="flex flex-col rounded-card border border-line bg-surface p-5 shadow-card"
    >
      <input type="hidden" name="id" value={network.id} />
      <input type="hidden" name="isActive" value={published ? "true" : "false"} />

      <div className="flex items-start gap-3">
        <CryptoLogo
          asset={network.asset}
          logoUrl={network.logo_url}
          brandColor={network.brand_color}
          size={44}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[14.5px] font-semibold tracking-tight text-body">
              {network.asset}
            </h3>
            <span className="truncate text-[13px] text-muted">
              {network.network}
            </span>
          </div>
          <p className="mt-0.5 text-[11.5px] text-muted">
            {ready
              ? "Receiving address published"
              : "No receiving address yet"}
          </p>
        </div>
        <Badge tone={published && ready ? "positive" : "muted"}>
          {published && ready ? "Live" : published ? "No address" : "Off"}
        </Badge>
      </div>

      <ActionFeedback state={state} />

      <div className="mt-4 space-y-3.5">
        <Field
          label="Receiving address"
          htmlFor={`address-${network.id}`}
          hint="Paste the wallet address customers should send to."
        >
          <Input
            id={`address-${network.id}`}
            name="walletAddress"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            placeholder="Paste the wallet address"
            className="font-mono text-[12.5px]"
          />
        </Field>

        <div className="grid gap-3.5 sm:grid-cols-3">
          <Field
            label="Payment window"
            htmlFor={`ttl-${network.id}`}
            hint="Minutes"
          >
            <Input
              id={`ttl-${network.id}`}
              name="sessionTtlMinutes"
              type="number"
              min={1}
              max={1440}
              defaultValue={network.session_ttl_minutes ?? 15}
              required
            />
          </Field>

          <Field
            label="Confirmations"
            htmlFor={`conf-${network.id}`}
            hint="Required"
          >
            <Input
              id={`conf-${network.id}`}
              name="confirmations"
              type="number"
              min={1}
              max={100}
              defaultValue={network.confirmations ?? 1}
              required
            />
          </Field>

          <Field label="Minimum" htmlFor={`min-${network.id}`}>
            <Input
              id={`min-${network.id}`}
              name="minAmount"
              type="number"
              step="0.01"
              min={0}
              defaultValue={
                network.min_amount === null ? "" : String(network.min_amount)
              }
              placeholder="No minimum"
            />
          </Field>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label="Maximum" htmlFor={`max-${network.id}`}>
            <Input
              id={`max-${network.id}`}
              name="maxAmount"
              type="number"
              step="0.01"
              min={0}
              defaultValue={
                network.max_amount === null ? "" : String(network.max_amount)
              }
              placeholder="No limit"
            />
          </Field>

          <Field
            label="Explorer link"
            htmlFor={`explorer-${network.id}`}
            hint="Optional"
          >
            <Input
              id={`explorer-${network.id}`}
              name="explorerUrl"
              defaultValue={network.explorer_url ?? ""}
              placeholder="https://…"
            />
          </Field>
        </div>

        <Field
          label="Instructions shown to customers"
          htmlFor={`instructions-${network.id}`}
        >
          <Textarea
            id={`instructions-${network.id}`}
            name="instructions"
            defaultValue={network.instructions ?? ""}
            rows={2}
            placeholder="Send only BTC on the Bitcoin network."
          />
        </Field>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <div className="min-w-0 flex-1">
          <Switch
            checked={published}
            onCheckedChange={setPublished}
            label="Publish to customers"
          />
          {published && !ready ? (
            <p className="mt-1.5 flex items-start gap-1.5 text-[11.5px] text-amber-700">
              <AlertTriangle className="mt-px size-3.5 shrink-0" aria-hidden />
              Add the receiving address before saving, otherwise the network
              stays hidden.
            </p>
          ) : null}
        </div>
        <SubmitButton
          pendingLabel="Saving…"
          fullWidth={false}
          className="h-11 shrink-0 px-5"
        >
          Save {network.asset}
        </SubmitButton>
      </div>
    </form>
  );
}

/* -------------------------------------------------------------------------- */
/* Small shared pieces                                                         */
/* -------------------------------------------------------------------------- */

export function PaymentRailNotice({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 rounded-card border border-line bg-surface-2 px-4 py-3 text-[12.5px] leading-relaxed text-muted">
      <Info className="mt-0.5 size-4 shrink-0 text-brand-strong" aria-hidden />
      <span>{children}</span>
    </div>
  );
}
