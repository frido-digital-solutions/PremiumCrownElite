"use client";

import { useActionState, useMemo, useState } from "react";
import { Info, Send, ShieldCheck } from "lucide-react";
import {
  ActionFeedback,
  FieldErrorText,
  SubmitButton,
} from "@/components/auth/form-parts";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { submitWithdrawalAction } from "@/app/actions/financial";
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

export function WithdrawalForm({
  methods,
  availableBalance,
}: {
  methods: WithdrawalMethod[];
  availableBalance: number;
}) {
  const [state, formAction] = useActionState(submitWithdrawalAction, null);
  const [methodId, setMethodId] = useState(methods[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [destination, setDestination] = useState<Record<string, string>>({});
  const errors = state?.success === false ? state.fieldErrors : undefined;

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

  const fields = method
    ? (DESTINATION_FIELDS[method.method_type] ?? DESTINATION_FIELDS.crypto)
    : [];

  return (
    <form action={formAction} noValidate className="space-y-5">
      <ActionFeedback state={state} />

      <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        <div className="space-y-5">
          <Field label="Withdrawal method" required htmlFor="withdrawalMethodId">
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
            <FieldErrorText errors={errors} name="withdrawalMethodId" />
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
            <FieldErrorText errors={errors} name="amount" />
          </Field>

          {belowMinimum ? (
            <p className="text-[12px] font-medium text-danger">
              The minimum for this method is {formatCurrency(method?.min_amount)}.
            </p>
          ) : null}
          {aboveMaximum ? (
            <p className="text-[12px] font-medium text-danger">
              The maximum for this method is {formatCurrency(method?.max_amount)}.
            </p>
          ) : null}
          {exceedsBalance ? (
            <p className="text-[12px] font-medium text-danger">
              That exceeds your available balance of {formatCurrency(availableBalance)}.
            </p>
          ) : null}

          <div className="space-y-4 rounded-card border border-line bg-surface p-5">
            <p className="text-[13px] font-semibold text-body">
              Destination details
            </p>

            {fields.map((field) => (
              <Field
                key={field.key}
                label={field.label}
                required={field.key !== "routing_number" && field.key !== "network"}
                htmlFor={`destination-${field.key}`}
              >
                <Input
                  id={`destination-${field.key}`}
                  value={destination[field.key] ?? ""}
                  placeholder={field.placeholder}
                  onChange={(event) =>
                    setDestination((current) => ({
                      ...current,
                      [field.key]: event.target.value,
                    }))
                  }
                />
              </Field>
            ))}

            <input
              type="hidden"
              name="destination"
              value={JSON.stringify(destination)}
            />
          </div>

          <Field label="Note for our team" htmlFor="note">
            <Textarea id="note" name="note" rows={3} placeholder="Optional" />
            <FieldErrorText errors={errors} name="note" />
          </Field>

          <SubmitButton pendingLabel="Submitting your withdrawal…">
            Review and submit
          </SubmitButton>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-card border border-line bg-surface p-5 shadow-card">
            <h3 className="flex items-center gap-2 text-[14px] font-semibold tracking-tight text-body">
              <Send className="size-4 text-brand-strong" aria-hidden />
              Review this withdrawal
            </h3>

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
                {
                  label: "Fee",
                  value: formatCurrency(fee),
                },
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

            <div className="mt-4 flex gap-2.5 rounded-lg border border-sky-200 bg-sky-50 p-3.5">
              <Info className="mt-0.5 size-4 shrink-0 text-sky-600" aria-hidden />
              <p className="text-[12px] leading-relaxed text-sky-900">
                The amount is moved into a reserved state as soon as you submit,
                so the same balance cannot be committed twice while your
                withdrawal is processed.
              </p>
            </div>

            {method?.processing_info ? (
              <p className="mt-3 rounded-lg border-l-2 border-brand bg-surface-2 p-3.5 text-[12.5px] leading-relaxed text-muted">
                {method.processing_info}
              </p>
            ) : null}

            <div className="mt-4 flex gap-2.5">
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0 text-brand-strong"
                aria-hidden
              />
              <p className="text-[12px] leading-relaxed text-muted">
                We confirm the payment reference once the payout has actually
                been made. An approved request is not the same as a paid one.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </form>
  );
}
