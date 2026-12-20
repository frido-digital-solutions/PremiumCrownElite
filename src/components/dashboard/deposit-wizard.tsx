"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Bitcoin,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Info,
  Landmark,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { Field, Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { FileUpload, type UploadedFile } from "@/components/ui/file-upload";
import { BrandLoader } from "@/components/brand/brand-loader";
import { CryptoLogo } from "@/components/brand/crypto-logo";
import { TransactionPinSheet } from "@/components/dashboard/transaction-pin";
import { setTransactionPinAction } from "@/app/actions/transaction-pin";
import { ActionFeedback, FieldErrorText } from "@/components/auth/form-parts";
import { qrToSvg } from "@/lib/qr";
import { cn } from "@/lib/utils";
import type {
  BankAccount,
  CryptoNetwork,
  CryptoPaymentSession,
} from "@/lib/types";
import {
  expireCryptoDepositAction,
  startCryptoDepositAction,
  submitBankDepositAction,
  submitCryptoTxHashAction,
} from "@/app/actions/financial";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export interface WizardCurrency {
  code: string;
  name: string;
  symbol: string | null;
  decimals: number;
  rate_to_base: number;
  is_base: boolean;
}

export interface WizardCustomer {
  firstName: string;
  lastName: string;
  email: string;
  accountNumber: string;
}

type Rail = "bank" | "crypto";
type Stage = "form" | "loading" | "modal";
type Step = "details" | "evidence" | "success";

const EVIDENCE_FORM_ID = "pce-deposit-evidence";

/* -------------------------------------------------------------------------- */
/* Wizard                                                                     */
/* -------------------------------------------------------------------------- */

export function DepositWizard({
  bankAccounts,
  cryptoNetworks,
  currencies,
  customer,
  initialSession = null,
  minAmount,
  maxAmount,
  hasPin = true,
  initialRail = "bank",
}: {
  bankAccounts: BankAccount[];
  cryptoNetworks: CryptoNetwork[];
  currencies: WizardCurrency[];
  customer: WizardCustomer;
  /** An open payment session the customer is coming back to. */
  initialSession?: CryptoPaymentSession | null;
  minAmount: number;
  maxAmount: number;
  /** Whether the customer has already chosen a transaction PIN. */
  hasPin?: boolean;
  /** The rail the page was opened on, taken from the address bar by the server. */
  initialRail?: Rail;
}) {
  const bankAccount = bankAccounts[0] ?? null;

  const [rail, setRail] = useState<Rail>(
    initialSession ? "crypto" : initialRail,
  );
  const [currency, setCurrency] = useState(
    initialSession?.currency ??
      currencies.find((entry) => entry.is_base)?.code ??
      currencies[0]?.code ??
      "USD",
  );
  const [amount, setAmount] = useState(
    initialSession ? String(initialSession.amount) : "",
  );
  const [networkId, setNetworkId] = useState(cryptoNetworks[0]?.id ?? "");

  const [stage, setStage] = useState<Stage>(
    initialSession ? "modal" : "form",
  );
  const [step, setStep] = useState<Step>("details");
  const [session, setSession] = useState<CryptoPaymentSession | null>(
    initialSession,
  );
  const [error, setError] = useState<string | null>(null);
  const [expiredNotice, setExpiredNotice] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelBusy, setCancelBusy] = useState(false);

  const numericAmount = Number(amount);
  const amountValid =
    Number.isFinite(numericAmount) &&
    numericAmount >= minAmount &&
    numericAmount <= maxAmount;

  const selectedNetwork = useMemo(
    () =>
      cryptoNetworks.find((entry) => entry.id === networkId) ??
      cryptoNetworks.find((entry) => entry.asset === initialSession?.asset) ??
      null,
    [cryptoNetworks, networkId, initialSession?.asset],
  );

  const close = useCallback(() => {
    setStage("form");
    setStep("details");
    setSession(null);
    setError(null);
    setAmount("");
    clearSessionFromUrl();
  }, []);

  // Closing the payment window before the request is submitted asks for
  // confirmation first, so a deposit is never lost with a single tap.
  const requestCancel = useCallback(() => {
    if (step === "success") {
      close();
      return;
    }
    setCancelOpen(true);
  }, [close, step]);

  const confirmCancel = useCallback(async () => {
    if (cancelBusy) return;
    setCancelBusy(true);
    if (session) {
      const body = new FormData();
      body.set("depositRequestId", session.id);
      await expireCryptoDepositAction(null, body);
    }
    setCancelBusy(false);
    setCancelOpen(false);
    close();
  }, [cancelBusy, close, session]);

  // When a crypto payment window reaches its end, the session is closed
  // automatically on the server and in this screen, so it cannot be resumed
  // or submitted again.
  useEffect(() => {
    if (stage !== "modal" || !session?.expiresAt) return;
    const remainingMs = new Date(session.expiresAt).getTime() - Date.now();

    const run = () => {
      const requestId = session.id;
      const reference = session.reference;
      setStage("form");
      setStep("details");
      setSession(null);
      setError(null);
      setAmount("");
      setExpiredNotice(reference);
      clearSessionFromUrl();
      const body = new FormData();
      body.set("depositRequestId", requestId);
      void expireCryptoDepositAction(null, body);
    };

    if (remainingMs <= 0) {
      run();
      return;
    }
    const timer = window.setTimeout(run, remainingMs);
    return () => window.clearTimeout(timer);
  }, [stage, session]);

  const proceed = useCallback(async () => {
    setError(null);

    if (!amountValid) {
      setError(
        `Enter an amount between ${minAmount.toLocaleString("en-US")} and ${maxAmount.toLocaleString("en-US")}.`,
      );
      return;
    }

    if (rail === "bank" && !bankAccount) {
      setError(
        "No receiving bank account is published at the moment. Please try again later.",
      );
      return;
    }

    if (rail === "crypto" && !selectedNetwork) {
      setError("Choose the network you will pay on.");
      return;
    }

    setStage("loading");

    if (rail === "crypto") {
      const formData = new FormData();
      formData.set("cryptoNetworkId", networkId);
      formData.set("amount", amount);
      formData.set("currency", currency);

      const result = await startCryptoDepositAction(null, formData);
      if (!result.success || !result.data) {
        setError(result.success ? "We could not start your payment." : result.error);
        setStage("form");
        return;
      }

      setSession(result.data);
      keepSessionInUrl(result.data.id);
    } else {
      // A short, deliberate pause so the transfer feels prepared rather than
      // thrown at the customer.
      await wait(1100);
    }

    setStep("details");
    setStage("modal");
  }, [
    amount,
    amountValid,
    bankAccount,
    currency,
    maxAmount,
    minAmount,
    networkId,
    rail,
    selectedNetwork,
  ]);

  if (stage === "loading") {
    return (
      <BrandLoader
        title="Setting up your deposit"
        message={
          rail === "crypto"
            ? "We are reserving a receiving address for this payment and preparing your payment code."
            : "We are preparing your transfer instructions and confirming the receiving account."
        }
        steps={
          rail === "crypto"
            ? [
                "Reserving your receiving address",
                "Generating your payment code",
                "Opening your payment window",
              ]
            : [
                "Checking the receiving account",
                "Preparing your transfer instructions",
                "Confirming your deposit amount",
              ]
        }
      />
    );
  }

  return (
    <>
      {/* ------------------------------------------------------------- Page */}
      <div className="space-y-6">
        {expiredNotice ? (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-card border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900"
          >
            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                <span className="block font-semibold">
                  Payment window closed
                </span>
                Payment {expiredNotice} expired and was closed automatically.
                Start a new deposit to get a fresh address.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setExpiredNotice(null)}
              className="shrink-0 rounded-md px-2 py-0.5 text-[12px] font-medium text-amber-900 underline underline-offset-2"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="flex items-start gap-2.5 rounded-card border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-900"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
            <span>{error}</span>
          </p>
        ) : null}

        <div className="rounded-card border border-line bg-surface p-5 shadow-card sm:p-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Deposit currency"
              required
              htmlFor="depositCurrency"
              hint="The currency your deposit is recorded in."
            >
              <Select
                id="depositCurrency"
                value={currency}
                onChange={(event) => setCurrency(event.target.value)}
                options={currencies.map((entry) => ({
                  value: entry.code,
                  label: `${entry.code} — ${entry.name}`,
                }))}
              />
            </Field>

            <Field
              label="Amount"
              required
              htmlFor="depositAmount"
              hint={`Between ${minAmount.toLocaleString("en-US")} and ${maxAmount.toLocaleString("en-US")}.`}
            >
              <div className="relative">
                <Input
                  id="depositAmount"
                  type="number"
                  step="0.01"
                  min={minAmount}
                  max={maxAmount}
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  placeholder="0.00"
                  className="pr-14"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12.5px] font-medium text-muted">
                  {currency}
                </span>
              </div>
            </Field>
          </div>

          <div className="mt-5">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted">
              Payment method
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2.5">
              <RailCard
                active={rail === "bank"}
                onClick={() => setRail("bank")}
                icon={<Landmark className="size-[18px]" aria-hidden />}
                title="Bank transfer"
                disabled={!bankAccount}
              />
              <RailCard
                active={rail === "crypto"}
                onClick={() => setRail("crypto")}
                icon={<Bitcoin className="size-[18px]" aria-hidden />}
                title="Crypto"
                disabled={!cryptoNetworks.length}
              />
            </div>
            {rail === "bank" && !bankAccount ? (
              <p className="mt-2 text-[12px] text-muted">
                No receiving account is published yet.
              </p>
            ) : null}
            {rail === "crypto" && !cryptoNetworks.length ? (
              <p className="mt-2 text-[12px] text-muted">
                No cryptocurrency network is published yet.
              </p>
            ) : null}
          </div>

          {rail === "crypto" ? (
            <div className="mt-5 border-t border-line pt-5">
              <p className="text-[13px] font-semibold text-body">
                Choose the network
              </p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                Your funds must arrive on exactly the network you choose. We
                will show the address for that network only.
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                {cryptoNetworks.map((network) => {
                  const isSelected = network.id === networkId;
                  return (
                    <button
                      key={network.id}
                      type="button"
                      onClick={() => setNetworkId(network.id)}
                      aria-pressed={isSelected}
                      className={cn(
                        "flex flex-col items-center gap-2 rounded-xl border p-3 text-center transition-all",
                        isSelected
                          ? "border-brand bg-brand/[0.07] shadow-[0_0_0_1px_var(--vc-brand)]"
                          : "border-line bg-surface hover:border-brand/40",
                      )}
                    >
                      <CryptoLogo
                        asset={network.asset}
                        logoUrl={network.logo_url}
                        brandColor={network.brand_color}
                        size={36}
                      />
                      <span className="block text-[12.5px] font-semibold text-body">
                        {network.asset}
                      </span>
                      <span className="block text-[11px] leading-tight text-muted">
                        {network.network}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
            <p className="flex items-start gap-2 text-[12px] leading-relaxed text-muted">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-accent-strong" aria-hidden />
              You send the money yourself. We never credit a balance from a
              screenshot alone — an administrator verifies every payment.
            </p>
            <Button type="button" onClick={proceed} disabled={!amountValid}>
              Proceed
              <ArrowRight className="size-4" aria-hidden />
            </Button>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------ Modal */}
      <Dialog
        open={stage === "modal"}
        onClose={requestCancel}
        title={stepTitle(step, rail)}
        description={stepDescription(step, rail)}
        size="lg"
        closeOnOverlayClick={step === "success"}
        footer={
          step === "details" ? (
            <>
              <Button variant="secondary" onClick={requestCancel}>
                Cancel
              </Button>
              <Button onClick={() => setStep("evidence")}>
                {rail === "bank" ? "I've made the transfer" : "I've sent the payment"}
                <ArrowRight className="size-4" aria-hidden />
              </Button>
            </>
          ) : step === "evidence" ? (
            <Button variant="secondary" onClick={() => setStep("details")}>
              <ArrowLeft className="size-4" aria-hidden />
              Back
            </Button>
          ) : (
            <Button onClick={close}>Okay</Button>
          )
        }
      >
        {step === "details" ? (
          <DetailsStep
            rail={rail}
            customer={customer}
            amount={numericAmount}
            currency={currency}
            currencies={currencies}
            bankAccount={bankAccount}
            network={selectedNetwork}
            session={session}
          />
        ) : null}

        {step === "evidence" ? (
          <EvidenceStep
            rail={rail}
            amount={numericAmount}
            currency={currency}
            bankAccount={bankAccount}
            session={session}
            onDone={() => setStep("success")}
            hasPin={hasPin}
          />
        ) : null}

        {step === "success" ? (
          <SuccessStep rail={rail} amount={numericAmount} currency={currency} />
        ) : null}
      </Dialog>

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => {
          if (!cancelBusy) setCancelOpen(false);
        }}
        onConfirm={confirmCancel}
        loading={cancelBusy}
        destructive
        title="Cancel this deposit?"
        description="Nothing has been submitted yet. Your deposit details will be cleared and you will have to start again."
        confirmLabel="Yes, cancel deposit"
        cancelLabel="Keep going"
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Step 1 — the details                                                        */
/* -------------------------------------------------------------------------- */

function DetailsStep({
  rail,
  customer,
  amount,
  currency,
  currencies,
  bankAccount,
  network,
  session,
}: {
  rail: Rail;
  customer: WizardCustomer;
  amount: number;
  currency: string;
  currencies: WizardCurrency[];
  bankAccount: BankAccount | null;
  network: CryptoNetwork | null;
  session: CryptoPaymentSession | null;
}) {
  const selected = currencies.find((entry) => entry.code === currency) ?? null;

  return (
    <div className="space-y-5">
      {/* What the customer is depositing */}
      <section className="rounded-xl border border-line bg-surface-2 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
          Your deposit
        </p>
        <dl className="mt-3 space-y-2.5">
          <SummaryRow
            label="Depositing"
            value={
              [customer.firstName, customer.lastName].filter(Boolean).join(" ") ||
              "Premium Crown Elite customer"
            }
          />
          <SummaryRow label="Account email" value={customer.email} />
          <SummaryRow
            label="Amount"
            value={`${amount.toLocaleString("en-US")} ${currency}`}
            emphasis
          />
          {customer.accountNumber ? (
            <SummaryRow label="Account number" value={customer.accountNumber} />
          ) : null}
        </dl>
      </section>

      {rail === "bank" && bankAccount ? (
        <BankInstructions
          account={bankAccount}
          amount={amount}
          currency={currency}
          currencies={currencies}
        />
      ) : null}

      {rail === "crypto" && (session || network) ? (
        <CryptoInstructions
          session={session}
          network={network}
          amount={amount}
          currency={currency}
        />
      ) : null}
    </div>
  );
}

function BankInstructions({
  account,
  amount,
  currency,
  currencies,
}: {
  account: BankAccount;
  amount: number;
  currency: string;
  currencies: WizardCurrency[];
}) {
  // The receiving account holds one currency. When the customer deposits in a
  // different one, the platform rate table turns it into the amount to send.
  const accountCurrency = account.currency || "USD";
  const from = currencies.find((entry) => entry.code === currency);
  const to = currencies.find((entry) => entry.code === accountCurrency);
  const inBase = from && from.rate_to_base ? amount / from.rate_to_base : amount;
  const toSend = to && to.rate_to_base ? inBase * to.rate_to_base : inBase;
  const converted = currency !== accountCurrency;

  const rows = [
    { label: "Bank name", value: account.bank_name },
    { label: "Account name", value: account.account_name },
    { label: "Account number", value: account.account_number },
    { label: "Routing / SWIFT", value: account.routing_number || account.swift_code || "" },
    { label: "IBAN", value: account.iban || "" },
  ].filter((row) => row.value);

  return (
    <section>
      <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
        Transfer to
      </p>

      <div className="mt-3 rounded-xl border border-brand/30 bg-brand/[0.05] p-4">
        <p className="text-[13px] font-semibold text-body">
          Send exactly{" "}
          <span className="text-brand-strong tabular">
            {toSend.toLocaleString("en-US", { maximumFractionDigits: 2 })}{" "}
            {accountCurrency}
          </span>
        </p>
        {converted ? (
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
            That is the platform rate for {currency}. Your deposit is recorded
            as {amount.toLocaleString("en-US")} {currency}.
          </p>
        ) : null}
      </div>

      <dl className="mt-3 overflow-hidden rounded-xl border border-line">
        {rows.map((row, index) => (
          <div
            key={row.label}
            className={cn(
              "flex items-center justify-between gap-4 bg-surface px-4 py-3",
              index > 0 && "border-t border-line",
            )}
          >
            <dt className="text-[12.5px] text-muted">{row.label}</dt>
            <dd className="min-w-0 flex-1">
              <CopyValue value={row.value} />
            </dd>
          </div>
        ))}
      </dl>

      {account.instructions ? (
        <p className="mt-3 rounded-lg border-l-2 border-brand bg-surface-2 p-3.5 text-[12.5px] leading-relaxed text-muted">
          {account.instructions}
        </p>
      ) : null}
    </section>
  );
}

function CryptoInstructions({
  session,
  network,
  amount,
  currency,
}: {
  session: CryptoPaymentSession | null;
  network: CryptoNetwork | null;
  amount: number;
  currency: string;
}) {
  const walletAddress = session?.walletAddress ?? network?.wallet_address ?? "";
  const asset = session?.asset ?? network?.asset ?? "";
  const chain = session?.network ?? network?.network ?? "";
  const expiresAt = session?.expiresAt ?? null;
  const remaining = useCountdown(expiresAt);
  const expired = remaining <= 0;

  const qr = useMemo(
    () =>
      walletAddress
        ? qrToSvg(walletAddress, {
            moduleSize: 6,
            quietZone: 3,
            // A gentle radius keeps the code crisp; heavy rounding and a
            // thin quiet zone are what stop a phone camera reading it.
            radius: 0.2,
            ecl: "Q",
            foreground: "#0B1220",
            background: "#FFFFFF",
            title: `${asset} ${chain} receiving address`,
          })
        : "",
    [walletAddress, asset, chain],
  );

  return (
    <section>
      <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
        Send to
      </p>

      {/* The asset sits above the code, never behind it. */}
      <div className="mt-3 flex items-center gap-3">
        <CryptoLogo
          asset={asset}
          logoUrl={network?.logo_url}
          brandColor={network?.brand_color}
          size={40}
        />
        <div className="min-w-0">
          <p className="text-[14px] font-semibold text-body">
            {asset} · {chain}
          </p>
          <p className="text-[12.5px] text-muted tabular">
            {amount.toLocaleString("en-US")} {currency}
          </p>
        </div>
      </div>

      {/* The code, centred in its own block and large enough to scan on a
          phone. */}
      <div className="mt-4 flex justify-center">
        <div className="rounded-xl border border-line bg-white p-3">
          {qr ? (
            <div
              className="size-[196px] sm:size-[224px]"
              dangerouslySetInnerHTML={{ __html: qr }}
            />
          ) : null}
        </div>
      </div>

      <div className="mt-4">
        <CopyValue value={walletAddress} label="Receiving address" block />
      </div>

      {expiresAt ? (
        <p
          className={cn(
            "mt-3 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-semibold tabular",
            expired
              ? "bg-rose-50 text-danger"
              : remaining < 5 * 60 * 1000
                ? "bg-amber-50 text-amber-700"
                : "bg-surface-2 text-body",
          )}
        >
          <Clock className="size-3.5" aria-hidden />
          {expired
            ? "Payment window closed"
            : `Pay within ${formatRemaining(remaining)}`}
        </p>
      ) : null}

      <p className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-[12px] leading-relaxed text-amber-900">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>
          Send only {asset} on the {chain} network. Funds sent on the wrong
          network, or in a different asset, cannot be recovered.
        </span>
      </p>

      {network?.instructions ? (
        <p className="mt-3 rounded-lg border-l-2 border-brand bg-surface-2 p-3.5 text-[12.5px] leading-relaxed text-muted">
          {network.instructions}
        </p>
      ) : null}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Step 2 — the evidence                                                       */
/* -------------------------------------------------------------------------- */

function EvidenceStep({
  rail,
  amount,
  currency,
  bankAccount,
  session,
  onDone,
  hasPin = true,
}: {
  rail: Rail;
  amount: number;
  currency: string;
  bankAccount: BankAccount | null;
  session: CryptoPaymentSession | null;
  onDone: () => void;
  hasPin?: boolean;
}) {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [reference, setReference] = useState("");
  const [txHash, setTxHash] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pinOpen, setPinOpen] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);

  // The evidence is checked first: there is no point asking for a PIN when
  // the receipt is still missing.
  const requestConfirmation = () => {
    setError(null);

    if (rail === "bank" && !files.length) {
      setError("Attach your transfer confirmation so we can match the payment.");
      return;
    }

    if (rail === "crypto" && txHash.trim().length < 8) {
      setError("Enter the transaction hash from your wallet.");
      return;
    }

    setPinError(null);
    setPinOpen(true);
  };

  // The transaction PIN authorises the payment. It is the last step, and it
  // happens on the sheet itself.
  const confirm = async (pin: string) => {
    if (pending) return;

    setPending(true);

    const formData = new FormData();
    const paths = files.map((file) => file.path);
    formData.set("pin", pin);

    if (rail === "bank") {
      formData.set("bankAccountId", bankAccount?.id ?? "");
      formData.set("amount", String(amount));
      formData.set("currency", currency);
      if (reference.trim()) formData.set("paymentReference", reference.trim());
      for (const path of paths) formData.append("evidence", path);

      const result = await submitBankDepositAction(null, formData);
      setPending(false);
      if (!result.success) {
        setPinError(result.error);
        return;
      }
      setPinOpen(false);
      onDone();
      return;
    }

    formData.set("depositRequestId", session?.id ?? "");
    formData.set("txHash", txHash.trim());
    if (reference.trim()) formData.set("notes", reference.trim());
    for (const path of paths) formData.append("evidence", path);

    const result = await submitCryptoTxHashAction(null, formData);
    setPending(false);
    if (!result.success) {
      setPinError(result.error);
      return;
    }
    setPinOpen(false);
    onDone();
  };

  return (
    <>
      <form
        id={EVIDENCE_FORM_ID}
        onSubmit={(event) => {
          event.preventDefault();
          requestConfirmation();
        }}
        className="space-y-5"
      >
      {error ? (
        <p
          role="alert"
          className="flex items-start gap-2.5 rounded-card border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-900"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
          <span>{error}</span>
        </p>
      ) : null}

      {rail === "bank" ? (
        <>
          <p className="text-[13px] leading-relaxed text-muted">
            Attach a screenshot or a copy of your transfer confirmation. It is
            how we match the payment to your account.
          </p>

          <Field label="Payment screenshot" required>
            <FileUpload
              folder="deposits"
              name="evidence"
              files={files}
              onChange={setFiles}
              max={4}
              accept="image/*,.pdf"
              label="Upload your transfer confirmation"
              hint="A screenshot of the transfer receipt is required"
              required
            />
          </Field>

          <Field
            label="Payment reference"
            htmlFor="paymentReference"
            hint="Optional. The reference on your bank receipt, if there is one."
          >
            <Input
              id="paymentReference"
              value={reference}
              onChange={(event) => setReference(event.target.value)}
              placeholder="e.g. TRN-884213"
            />
          </Field>
        </>
      ) : (
        <>
          <p className="text-[13px] leading-relaxed text-muted">
            Paste the transaction hash from your wallet or the network
            explorer. We verify it against the network before your balance is
            credited.
          </p>

          <Field label="Transaction hash" required htmlFor="txHash">
            <Input
              id="txHash"
              value={txHash}
              onChange={(event) => setTxHash(event.target.value)}
              placeholder="0x…"
              className="font-mono text-[12.5px]"
              required
            />
          </Field>

          <Field
            label="Screenshot"
            htmlFor="txEvidence"
            hint="Optional. A screenshot of the confirmation in your wallet."
          >
            <FileUpload
              folder="deposits"
              name="evidence"
              files={files}
              onChange={setFiles}
              max={4}
              accept="image/*,.pdf"
              label="Upload the confirmation"
              hint="Optional"
            />
          </Field>
        </>
      )}

      <p className="flex items-start gap-2 rounded-lg border border-line bg-surface-2 p-3.5 text-[12px] leading-relaxed text-muted">
        <Info className="mt-0.5 size-4 shrink-0 text-brand-strong" aria-hidden />
        <span>
          We will email you as soon as the payment has been verified and your
          balance credited. You can follow it from your dashboard.
        </span>
      </p>

        <Button type="submit" loading={pending} fullWidth className="h-11">
          {pending ? "Submitting your payment…" : "Confirm payment"}
        </Button>
      </form>

      <TransactionPinSheet
      open={pinOpen}
      onClose={() => {
        setPinOpen(false);
        setPinError(null);
      }}
      title={
        rail === "bank"
          ? "Confirm your bank deposit"
          : "Confirm your cryptocurrency payment"
      }
      description="Enter your 4-digit transaction PIN to submit this payment."
      summary={{
        title: rail === "bank" ? "Bank transfer" : "Cryptocurrency payment",
        rows: [
          {
            label: "Amount",
            value: `${amount.toLocaleString("en-US")} ${currency}`,
          },
          {
            label: "Reference",
            value:
              reference.trim() || (rail === "crypto" ? txHash.trim() : "—"),
          },
        ],
      }}
      confirmLabel="Submit payment"
      busy={pending}
      error={pinError}
      hasPin={hasPin}
      onConfirm={confirm}
      onSetPin={async (pin) => {
        const formData = new FormData();
        formData.set("pin", pin);
        formData.set("confirmPin", pin);
        const saved = await setTransactionPinAction(null, formData);
        if (!saved.success) {
          setPinError(saved.error);
          return;
        }
          await confirm(pin);
        }}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Step 3 — the success screen                                                */
/* -------------------------------------------------------------------------- */

function SuccessStep({
  rail,
  amount,
  currency,
}: {
  rail: Rail;
  amount: number;
  currency: string;
}) {
  return (
    <div className="py-4 text-center">
      <div className="mx-auto flex size-14 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-accent-strong">
        <CheckCircle2 className="size-7" aria-hidden />
      </div>

      <h3 className="mt-5 text-[18px] font-semibold tracking-tight text-body">
        Payment submitted
      </h3>
      <p className="mx-auto mt-2 max-w-md text-[13.5px] leading-relaxed text-muted">
        We have received your {amount.toLocaleString("en-US")} {currency}{" "}
        {rail === "bank" ? "bank transfer" : "cryptocurrency payment"} request.
        It is being processed now and your balance will be credited once the
        payment is verified — usually within a few minutes.
      </p>
      <p className="mt-3 text-[13px] leading-relaxed text-muted">
        We will email you the moment it is done. You can follow it from your
        dashboard.
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Small parts                                                                */
/* -------------------------------------------------------------------------- */

function RailCard({
  active,
  onClick,
  icon,
  title,
  disabled,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={cn(
        "flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-[13px] font-semibold transition-all",
        active
          ? "border-brand bg-brand/[0.07] text-body shadow-[0_0_0_1px_var(--vc-brand)]"
          : "border-line bg-surface text-muted hover:border-brand/40 hover:text-body",
        disabled && "cursor-not-allowed opacity-55 hover:border-line",
      )}
    >
      {icon}
      <span>{title}</span>
    </button>
  );
}

function SummaryRow({
  label,
  value,
  emphasis,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-[12.5px] text-muted">{label}</dt>
      <dd
        className={cn(
          "truncate text-right text-[13px]",
          emphasis
            ? "font-semibold text-body tabular"
            : "font-medium text-body",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

/** A value with a copy button, used for every receiving detail. */
export function CopyValue({
  value,
  label,
  block,
}: {
  value: string;
  label?: string;
  block?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  if (!value) return null;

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
      className={cn(
        "group flex w-full items-center gap-2 text-left transition-colors",
        block ? "rounded-lg border border-line bg-surface-2 px-3 py-2.5" : "",
      )}
    >
      <span className="min-w-0 flex-1">
        {label ? (
          <span className="block text-[10.5px] uppercase tracking-[0.08em] text-muted">
            {label}
          </span>
        ) : null}
        <span
          className={cn(
            "block font-mono text-[12.5px] text-body",
            block ? "break-all" : "truncate",
          )}
        >
          {value}
        </span>
      </span>
      <span
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-md",
          block
            ? "bg-surface text-muted"
            : "text-muted group-hover:text-brand-strong",
        )}
      >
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
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function stepTitle(step: Step, rail: Rail): string {
  if (step === "details") {
    return rail === "bank" ? "Transfer instructions" : "Your payment address";
  }
  if (step === "evidence") return "Confirm your payment";
  return "Payment submitted";
}

function stepDescription(step: Step, rail: Rail): string {
  if (step === "details") {
    return rail === "bank"
      ? "Send the funds to the account below, then confirm the transfer."
      : "Send the funds to the address below, then confirm the payment.";
  }
  if (step === "evidence") {
    return rail === "bank"
      ? "Attach your transfer confirmation so we can verify the payment."
      : "Give us the transaction hash so we can verify the payment.";
  }
  return "We are processing your payment now.";
}

function useCountdown(expiresAt: string | null) {
  const [remaining, setRemaining] = useState(() =>
    expiresAt ? Math.max(0, new Date(expiresAt).getTime() - Date.now()) : 0,
  );

  useEffect(() => {
    if (!expiresAt) return;
    const tick = () =>
      setRemaining(Math.max(0, new Date(expiresAt).getTime() - Date.now()));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt]);

  return remaining;
}

function formatRemaining(milliseconds: number) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function wait(milliseconds: number) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

function keepSessionInUrl(sessionId: string) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  url.searchParams.set("method", "crypto");
  url.searchParams.set("session", sessionId);
  window.history.replaceState(null, "", url);
}

function clearSessionFromUrl() {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (!url.searchParams.has("session") && !url.searchParams.has("method")) return;
  url.searchParams.delete("session");
  url.searchParams.delete("method");
  window.history.replaceState(null, "", url);
}
