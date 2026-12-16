"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Info,
  Send,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { TransactionPinSheet } from "@/components/dashboard/transaction-pin";
import { submitWithdrawalAction } from "@/app/actions/financial";
import { setTransactionPinAction } from "@/app/actions/transaction-pin";
import type { WithdrawalMethod } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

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
  const [note, setNote] = useState("");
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
    formData.set("note", note);
    formData.set("pin", pin);

    const result = await submitWithdrawalAction(null, formData);
    setBusy(false);

    if (result.success) {
      setConfirmation(result.message);
      setPinOpen(false);
      setStep("success");
      return;
    }

    // The PIN was refused, or the request could not be created: the sheet says
    // why, so the customer knows what to do next.
    setPinError(result.error);
  };

  const restart = () => {
    setStep("details");
    setAmount("");
    setDestination({});
    setNote("");
    setError(null);
    setPinError(null);
    setConfirmation(null);
  };

  return (
    <>
      <div className="space-y-5">
        {step === "success" ? (
          <div className="rounded-card border border-line bg-surface p-8 text-center shadow-card">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-accent-strong">
              <CheckCircle2 className="size-7" aria-hidden />
            </span>
            <h2 className="mt-5 text-[16px] font-semibold text-body">
              Withdrawal requested
            </h2>
            <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-muted">
              {confirmation}
            </p>
            <p className="mx-auto mt-3 max-w-md text-[13px] leading-relaxed text-muted">
              The amount is reserved while it is processed. We confirm the
              payment reference once the payout has actually been made.
            </p>
            <Button className="mt-6" onClick={restart}>
              Make another withdrawal
            </Button>
          </div>
        ) : step === "review" ? (
          <div className="rounded-card border border-line bg-surface p-5 shadow-card sm:p-6">
            <h3 className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-body">
              <Send className="size-4 text-brand-strong" aria-hidden />
              Review this withdrawal
            </h3>
            <p className="mt-1 text-[13px] text-muted">
              Check the details below. Nothing is requested until you confirm
              with your transaction PIN.
            </p>

            <dl className="mt-5 space-y-2.5">
              {[
                { label: "Method", value: method?.name ?? "—" },
                { label: "Available balance", value: formatCurrency(availableBalance) },
                { label: "Amount", value: formatCurrency(value) },
                { label: "Fee", value: formatCurrency(fee) },
                { label: "Total debited", value: formatCurrency(total), emphasis: true },
                ...fields.map((field) => ({
                  label: field.label,
                  value: (destination[field.key] ?? "").trim() || "—",
                })),
                { label: "Note", value: note.trim() || "—" },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-start justify-between gap-4 border-b border-line pb-2.5 last:border-b-0 last:pb-0"
                >
                  <dt className="text-[12.5px] text-muted">{row.label}</dt>
                  <dd
                    className={`max-w-[60%] text-right text-[13px] font-medium tabular ${
                      row.emphasis ? "text-brand-strong" : "text-body"
                    }`}
                  >
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-4 flex gap-2.5 rounded-lg border border-sky-200 bg-sky-50 p-3.5">
              <Info className="mt-0.5 size-4 shrink-0 text-sky-600" aria-hidden />
              <p className="text-[12px] leading-relaxed text-sky-900">
                The amount is moved into a reserved state as soon as you
                confirm, so the same balance cannot be committed twice while
                your withdrawal is processed.
              </p>
            </div>

            {method?.processing_info ? (
              <p className="mt-3 rounded-lg border-l-2 border-brand bg-surface-2 p-3.5 text-[12.5px] leading-relaxed text-muted">
                {method.processing_info}
              </p>
            ) : null}

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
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
          <div className="rounded-card border border-line bg-surface p-5 shadow-card sm:p-6">
            <h3 className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-body">
              <Send className="size-4 text-brand-strong" aria-hidden />
              Withdrawal details
            </h3>

            {error ? (
              <p
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-card border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-900"
              >
                {error}
              </p>
            ) : null}

            <div className="mt-5 grid gap-5 lg:grid-cols-[1.15fr_1fr]">
              <div className="space-y-5">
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
                        }.`
                      : undefined
                  }
                >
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
                    required
                  />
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

                <div className="space-y-4 rounded-card border border-line bg-surface-2 p-5">
                  <p className="text-[13px] font-semibold text-body">
                    Destination details
                  </p>

                  {fields.map((field) => (
                    <Field
                      key={field.key}
                      label={field.label}
                      required={
                        field.key !== "routing_number" && field.key !== "network"
                      }
                      htmlFor={`destination-${field.key}`}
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

                <Field label="Note for our team" htmlFor="note">
                  <Textarea
                    id="note"
                    name="note"
                    rows={3}
                    placeholder="Optional"
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                  />
                </Field>

                <Button onClick={review} className="w-full sm:w-auto">
                  Review this withdrawal
                  <ArrowRight className="size-4" aria-hidden />
                </Button>
              </div>

              <aside className="lg:sticky lg:top-24 lg:self-start">
                <div className="rounded-card border border-line bg-surface p-5 shadow-card">
                  <h4 className="text-[13.5px] font-semibold text-body">
                    What will happen
                  </h4>
                  <dl className="mt-4 space-y-2.5">
                    {[
                      {
                        label: "Available balance",
                        value: formatCurrency(availableBalance),
                      },
                      {
                        label: "Amount",
                        value: value ? formatCurrency(value) : "—",
                      },
                      { label: "Fee", value: formatCurrency(fee) },
                      {
                        label: "Total debited",
                        value: total ? formatCurrency(total) : "—",
                      },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between gap-3 border-b border-line pb-2.5 last:border-0 last:pb-0"
                      >
                        <dt className="text-[12.5px] text-muted">{row.label}</dt>
                        <dd className="text-[13px] font-medium text-body tabular">
                          {row.value}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <div className="mt-4 flex gap-2.5">
                    <ShieldCheck
                      className="mt-0.5 size-4 shrink-0 text-brand-strong"
                      aria-hidden
                    />
                    <p className="text-[12px] leading-relaxed text-muted">
                      We confirm the payment reference once the payout has
                      actually been made. An approved request is not the same as
                      a paid one.
                    </p>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        )}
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
