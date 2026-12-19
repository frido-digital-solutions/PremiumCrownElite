"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Send,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { TransactionPinSheet } from "@/components/dashboard/transaction-pin";
import { submitWithdrawalAction } from "@/app/actions/financial";
import { setTransactionPinAction } from "@/app/actions/transaction-pin";
import type { WithdrawalMethod } from "@/lib/types";
import { cn, formatCurrency } from "@/lib/utils";

const DESTINATION_FIELDS: Record<string, { key: string; label: string; placeholder: string }[]> = {
  bank: [
    {
      key: "account_name",
      label: "Account holder name",
      placeholder: "Name on the account",
    },
    {
      key: "account_number",
      label: "Account number / IBAN",
      placeholder: "Account number",
    },
    { key: "bank_name", label: "Bank name", placeholder: "Bank name" },
    {
      key: "routing_number",
      label: "Routing / SWIFT code",
      placeholder: "Optional",
    },
  ],
  crypto: [
    {
      key: "wallet_address",
      label: "Wallet address",
      placeholder: "The address we should send to",
    },
    { key: "network", label: "Network", placeholder: "e.g. TRC20" },
  ],
};

type Step = "details" | "review" | "success";

const STEPS: { id: Step; label: string }[] = [
  { id: "details", label: "Amount & destination" },
  { id: "review", label: "Review" },
];

/**
 * The withdrawal wizard.
 *
 * The customer enters the details, checks them on a review step of their own,
 * and then authorises the request with their transaction PIN. Nothing is
 * created by the review — the request only exists once the PIN has been
 * accepted.
 */
export function WithdrawalForm({
  methods,
  availableBalance,
  hasPin = true,
}: {
  methods: WithdrawalMethod[];
  availableBalance: number;
  hasPin?: boolean;
}) {
  const [step, setStep] = useState<Step>("details");
  const [methodId, setMethodId] = useState(methods[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [destination, setDestination] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinOpen, setPinOpen] = useState(false);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const method = useMemo(
    () => methods.find((entry) => entry.id === methodId) ?? null,
    [methods, methodId],
  );

  const value = Number(amount) || 0;
  const fee =
    method?.charge_type === "percent"
      ? (value * Number(method.charge_value)) / 100
      : Number(method?.charge_value ?? 0);
  const total = value + fee;

  const belowMinimum =
    Boolean(method) && value > 0 && value < Number(method?.min_amount ?? 0);
  const aboveMaximum =
    Boolean(method?.max_amount) && value > Number(method?.max_amount ?? 0);
  const exceedsBalance = total > availableBalance;

  const fields = method
    ? (DESTINATION_FIELDS[method.method_type] ?? DESTINATION_FIELDS.crypto)
    : [];

  const requiredFields = fields.filter(
    (field) => field.key !== "routing_number" && field.key !== "network",
  );
  const destinationComplete = requiredFields.every(
    (field) => (destination[field.key] ?? "").trim().length > 0,
  );

  if (!methods.length) {
    return (
      <div className="rounded-card border border-line bg-surface p-6 text-center shadow-card">
        <p className="text-[14px] font-semibold text-body">
          No withdrawal methods are available right now
        </p>
        <p className="mt-1.5 text-[13px] text-muted">
          Our administrators have not enabled any payout methods at the moment.
          Please check back shortly.
        </p>
      </div>
    );
  }

  const review = () => {
    setError(null);

    if (!value) {
      setError("Enter the amount you would like to withdraw.");
      return;
    }
    if (belowMinimum) {
      setError(
        `The minimum for this method is ${formatCurrency(method?.min_amount)}.`,
      );
      return;
    }
    if (aboveMaximum) {
      setError(
        `The maximum for this method is ${formatCurrency(method?.max_amount)}.`,
      );
      return;
    }
    if (exceedsBalance) {
      setError(
        `That is more than your available balance of ${formatCurrency(availableBalance)}.`,
      );
      return;
    }
    if (!destinationComplete) {
      setError("Complete the destination details before continuing.");
      return;
    }

    setStep("review");
  };

  const submit = async (pin: string) => {
    setBusy(true);
    setPinError(null);

    const formData = new FormData();
    formData.set("withdrawalMethodId", methodId);
    formData.set("amount", String(value));
    formData.set("destination", JSON.stringify(destination));
    formData.set("pin", pin);

    const result = await submitWithdrawalAction(null, formData);
    setBusy(false);

    if (result.success) {
      setConfirmation(result.message);
      setPinOpen(false);
      setStep("success");
      return;
    }

    setPinError(result.error);
  };

  const restart = () => {
    setStep("details");
    setAmount("");
    setDestination({});
    setError(null);
    setPinError(null);
    setConfirmation(null);
  };

  const stepIndex = step === "success" ? STEPS.length : STEPS.findIndex((entry) => entry.id === step);

  return (
    <>
      <div className="overflow-hidden rounded-panel border border-line bg-surface shadow-card">
        {step !== "success" ? (
          <div className="border-b border-line bg-surface-2/60 px-5 py-4 sm:px-6">
            <ol className="flex items-center gap-2 sm:gap-3">
              {STEPS.map((entry, index) => {
                const done = index < stepIndex;
                const current = index === stepIndex;
                return (
                  <li key={entry.id} className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                    <span
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition-colors",
                        done
                          ? "bg-brand text-ink"
                          : current
                            ? "border-2 border-brand bg-surface text-brand-strong"
                            : "border border-line bg-surface text-muted",
                      )}
                    >
                      {done ? <Check className="size-3.5" aria-hidden /> : index + 1}
                    </span>
                    <span
                      className={cn(
                        "truncate text-[12px] sm:text-[12.5px]",
                        current ? "font-semibold text-body" : "font-medium text-muted",
                      )}
                    >
                      {entry.label}
                    </span>
                    {index < STEPS.length - 1 ? (
                      <span className="hidden h-px flex-1 bg-line sm:block" aria-hidden />
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </div>
        ) : null}

        <div className="p-5 sm:p-6">
          {step === "success" ? (
            <div className="py-6 text-center">
              <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-accent-strong">
                <CheckCircle2 className="size-7" aria-hidden />
              </span>
              <h2 className="mt-5 text-[17px] font-semibold tracking-tight text-body">
                Withdrawal requested
              </h2>
              <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-muted">
                {confirmation}
              </p>
              <p className="mx-auto mt-2 max-w-md text-[12.5px] leading-relaxed text-muted">
                The amount stays reserved while it is processed. The payment
                reference is confirmed once the payout has been made.
              </p>
              <Button className="mt-6" variant="secondary" onClick={restart}>
                Make another withdrawal
              </Button>
            </div>
          ) : step === "review" ? (
            <div>
              <h2 className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-body">
                <Send className="size-4 text-brand-strong" aria-hidden />
                Review your withdrawal
              </h2>
              <p className="mt-1 text-[12.5px] text-muted">
                Check the details below. Nothing is requested until you confirm
                with your transaction PIN.
              </p>

              <div className="mt-4 max-w-2xl rounded-card border border-line bg-surface-2 p-4">
                <dl className="divide-y divide-line">
                  {[
                    { label: "Method", value: method?.name ?? "—" },
                    { label: "Amount", value: formatCurrency(value) },
                    { label: "Fee", value: formatCurrency(fee) },
                    { label: "Total debited", value: formatCurrency(total), emphasis: true },
                    ...fields.map((field) => ({
                      label: field.label,
                      value: (destination[field.key] ?? "").trim() || "—",
                    })),
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-start justify-between gap-4 py-2.5 first:pt-0 last:pb-0"
                    >
                      <dt className="text-[12.5px] text-muted">{row.label}</dt>
                      <dd
                        className={`max-w-[60%] break-words text-right text-[13px] font-medium tabular ${
                          row.emphasis ? "text-brand-strong" : "text-body"
                        }`}
                      >
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="mt-4 flex max-w-2xl items-start gap-2.5">
                <ShieldCheck
                  className="mt-0.5 size-4 shrink-0 text-brand-strong"
                  aria-hidden
                />
                <p className="text-[12px] leading-relaxed text-muted">
                  The amount moves into a reserved state when you confirm, so the
                  same balance cannot be committed twice while it is processed.
                  {method?.processing_info ? ` ${method.processing_info}` : ""}
                </p>
              </div>

              <div className="mt-5 flex flex-col-reverse gap-2 border-t border-line pt-5 sm:flex-row sm:justify-between">
                <Button variant="secondary" onClick={() => setStep("details")}>
                  <ArrowLeft className="size-4" aria-hidden />
                  Back to details
                </Button>
                <Button
                  onClick={() => {
                    setPinError(null);
                    setPinOpen(true);
                  }}
                >
                  Confirm this withdrawal
                  <ArrowRight className="size-4" aria-hidden />
                </Button>
              </div>
            </div>
          ) : (
            <div>
              <h2 className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-body">
                <Send className="size-4 text-brand-strong" aria-hidden />
                Withdrawal details
              </h2>
              <p className="mt-1 text-[12.5px] text-muted">
                Choose a method, enter the amount and provide your destination
                details.
              </p>

              {error ? (
                <p
                  role="alert"
                  className="mt-4 flex max-w-2xl items-start gap-2.5 rounded-card border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-900"
                >
                  {error}
                </p>
              ) : null}

              <div className="mt-5 max-w-2xl space-y-4">
                <Field
                  label="Withdrawal method"
                  required
                  htmlFor="withdrawalMethodId"
                >
                  <Select
                    id="withdrawalMethodId"
                    name="withdrawalMethodId"
                    value={methodId}
                    onChange={(event) => setMethodId(event.target.value)}
                    options={methods.map((entry) => ({
                      value: entry.id,
                      label: entry.name,
                    }))}
                  />
                </Field>

                <Field
                  label="Amount to withdraw"
                  required
                  htmlFor="amount"
                  hint={
                    method
                      ? `Between ${formatCurrency(method.min_amount)} and ${
                          method.max_amount
                            ? formatCurrency(method.max_amount)
                            : "no limit"
                        }. Available: ${formatCurrency(availableBalance)}.`
                      : undefined
                  }
                >
                  <div className="relative">
                    <Input
                      id="amount"
                      name="amount"
                      type="number"
                      step="0.01"
                      min={method?.min_amount ?? 0}
                      max={method?.max_amount ?? undefined}
                      placeholder="0.00"
                      value={amount}
                      onChange={(event) => setAmount(event.target.value)}
                      className="pr-14"
                      required
                    />
                    <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] font-medium text-muted">
                      {method?.currency ?? "USD"}
                    </span>
                  </div>
                </Field>

                {belowMinimum ? (
                  <p className="text-[12px] font-medium text-danger">
                    The minimum for this method is{" "}
                    {formatCurrency(method?.min_amount)}.
                  </p>
                ) : null}
                {aboveMaximum ? (
                  <p className="text-[12px] font-medium text-danger">
                    The maximum for this method is{" "}
                    {formatCurrency(method?.max_amount)}.
                  </p>
                ) : null}
                {exceedsBalance ? (
                  <p className="text-[12px] font-medium text-danger">
                    That exceeds your available balance of{" "}
                    {formatCurrency(availableBalance)}.
                  </p>
                ) : null}

                <div className="space-y-4 rounded-card border border-line bg-surface-2 p-4 sm:p-5">
                  <p className="text-[13px] font-semibold text-body">
                    Destination details
                  </p>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {fields.map((field, index) => (
                      <Field
                        key={field.key}
                        label={field.label}
                        required={
                          field.key !== "routing_number" && field.key !== "network"
                        }
                        htmlFor={`destination-${field.key}`}
                        className={
                          fields.length % 2 === 1 && index === fields.length - 1
                            ? "sm:col-span-2"
                            : undefined
                        }
                      >
                        <Input
                          id={`destination-${field.key}`}
                          placeholder={field.placeholder}
                          value={destination[field.key] ?? ""}
                          onChange={(event) =>
                            setDestination((current) => ({
                              ...current,
                              [field.key]: event.target.value,
                            }))
                          }
                        />
                      </Field>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface px-4 py-3 text-[12.5px]">
                  <span className="text-muted">
                    Fee{" "}
                    <span className="font-semibold text-body tabular">
                      {formatCurrency(fee)}
                    </span>
                  </span>
                  <span className="text-muted">
                    Total debited{" "}
                    <span className="font-semibold text-brand-strong tabular">
                      {total ? formatCurrency(total) : "—"}
                    </span>
                  </span>
                </div>
              </div>

              <div className="mt-5 flex justify-end border-t border-line pt-5">
                <Button onClick={review} className="w-full sm:w-auto">
                  Review withdrawal
                  <ArrowRight className="size-4" aria-hidden />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      <TransactionPinSheet
        open={pinOpen}
        onClose={() => {
          setPinOpen(false);
          setPinError(null);
        }}
        title="Confirm this withdrawal"
        description="Enter your 4-digit transaction PIN to authorise the withdrawal."
        summary={{
          title: method?.name ?? "Withdrawal",
          rows: [
            { label: "Amount", value: formatCurrency(value) },
            { label: "Fee", value: formatCurrency(fee) },
            { label: "Total debited", value: formatCurrency(total) },
          ],
        }}
        confirmLabel="Confirm withdrawal"
        busy={busy}
        error={pinError}
        hasPin={hasPin}
        onConfirm={submit}
        onSetPin={async (pin) => {
          const formData = new FormData();
          formData.set("pin", pin);
          formData.set("confirmPin", pin);
          const saved = await setTransactionPinAction(null, formData);
          if (!saved.success) {
            setPinError(saved.error);
            return;
          }
          await submit(pin);
        }}
      />
    </>
  );
}
