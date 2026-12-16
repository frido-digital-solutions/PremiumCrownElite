"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, ShieldAlert, TrendingUp } from "lucide-react";
import { FieldErrorText } from "@/components/auth/form-parts";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { TransactionPinSheet } from "@/components/dashboard/transaction-pin";
import { createInvestmentAction } from "@/app/actions/financial";
import { setTransactionPinAction } from "@/app/actions/transaction-pin";
import type { InvestmentPlan, InvestmentReturnSchedule } from "@/lib/types";
import { formatCurrency, formatDuration, formatPercent } from "@/lib/utils";

type Step = "amount" | "review" | "success";

/**
 * The return that applies to this amount.
 *
 * A tiered plan does not have one rate: it has a rate for each band, and the
 * band the amount falls into decides which one applies. The server resolves it
 * the same way, so the customer is shown the figure their investment will
 * actually carry.
 */
function resolveReturn(
  plan: InvestmentPlan,
  tiers: InvestmentReturnSchedule[],
  amount: number,
) {
  if (plan.return_type === "tiered") {
    const tier = tiers
      .filter(
        (entry) =>
          amount >= Number(entry.min_amount) &&
          (entry.max_amount === null || amount <= Number(entry.max_amount)),
      )
      .sort((a, b) => Number(b.min_amount) - Number(a.min_amount))[0];

    if (!tier) return null;

    return {
      rate: Number(tier.return_rate),
      days: tier.lock_period_days ?? plan.duration_days,
      label: tier.tier_label,
    };
  }

  return {
    rate: Number(plan.return_rate),
    days: plan.duration_days,
    label: null,
  };
}

export function InvestmentDialog({
  plan,
  availableBalance,
  tiers = [],
  hasPin = true,
}: {
  plan: InvestmentPlan;
  availableBalance: number;
  tiers?: InvestmentReturnSchedule[];
  hasPin?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("amount");
  const [amount, setAmount] = useState(String(plan.min_amount));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinOpen, setPinOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const value = Number(amount) || 0;
  const terms = useMemo(
    () => resolveReturn(plan, tiers, value),
    [plan, tiers, value],
  );

  const interest = terms ? (value * terms.rate) / 100 : 0;
  const total = value + interest;

  const tooLow = value > 0 && value < Number(plan.min_amount);
  const tooHigh = Boolean(plan.max_amount) && value > Number(plan.max_amount ?? 0);
  const tooLarge = value > availableBalance;
  const blocked = tooLow || tooHigh || tooLarge || !terms;

  const close = () => {
    setOpen(false);
    setStep("amount");
    setError(null);
    setPinError(null);
    setPinOpen(false);
    setMessage(null);
    setAmount(String(plan.min_amount));
  };

  const review = () => {
    setError(null);
    if (blocked) {
      setError(
        tooLow
          ? `The minimum for this plan is ${formatCurrency(plan.min_amount)}.`
          : tooHigh
            ? `The maximum for this plan is ${formatCurrency(plan.max_amount)}.`
            : tooLarge
              ? "That is more than your available balance."
              : "There is no return tier covering this amount.",
      );
      return;
    }
    setStep("review");
  };

  const confirm = async (pin: string) => {
    setBusy(true);
    setPinError(null);

    const formData = new FormData();
    formData.set("planId", plan.id);
    formData.set("amount", String(value));
    formData.set("pin", pin);

    const result = await createInvestmentAction(null, formData);
    setBusy(false);

    if (result.success) {
      setMessage(result.message);
      setPinOpen(false);
      setStep("success");
      return;
    }

    // The PIN is refused, or the investment could not be created: the sheet
    // says why and the customer can try again.
    setPinError(result.error);
  };

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <TrendingUp className="size-3.5" aria-hidden />
        Invest
      </Button>

      <Dialog
        open={open}
        onClose={close}
        title={
          step === "success"
            ? "Investment created"
            : step === "review"
              ? `Review your investment in ${plan.name}`
              : `Invest in ${plan.name}`
        }
        description={
          step === "success"
            ? undefined
            : step === "review"
              ? "Check the figures below before you authorise the investment."
              : "Review the terms and confirm your subscription."
        }
        size="md"
        footer={
          step === "success" ? (
            <Button onClick={close}>Done</Button>
          ) : step === "review" ? (
            <>
              <Button variant="secondary" onClick={() => setStep("amount")}>
                Back
              </Button>
              <Button
                onClick={() => {
                  setPinError(null);
                  setPinOpen(true);
                }}
                disabled={busy}
              >
                Confirm investment
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" onClick={close}>
                Cancel
              </Button>
              <Button onClick={review} disabled={blocked}>
                Review this investment
              </Button>
            </>
          )
        }
      >
        {step === "success" ? (
          <div className="flex flex-col items-center py-4 text-center">
            <span className="flex size-12 items-center justify-center rounded-xl bg-emerald-50 text-accent-strong">
              <CheckCircle2 className="size-6" aria-hidden />
            </span>
            <p className="mt-4 text-[15px] font-semibold text-body">
              Investment created
            </p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
              {message}
            </p>
          </div>
        ) : step === "review" ? (
          <div className="space-y-4">
            <dl className="space-y-3 rounded-xl bg-surface-2 p-4">
              {[
                { label: "Amount invested", value: formatCurrency(value) },
                {
                  label: `Interest earned${terms ? ` (${formatPercent(terms.rate)})` : ""}`,
                  value: formatCurrency(interest),
                },
                {
                  label: "Total expected balance",
                  value: formatCurrency(total),
                  emphasis: true,
                },
                {
                  label: "Committed for",
                  value: formatDuration(terms?.days ?? plan.duration_days),
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-baseline justify-between gap-4 border-b border-line pb-2.5 last:border-b-0 last:pb-0"
                >
                  <dt className="text-[13px] text-muted">{row.label}</dt>
                  <dd
                    className={`text-[14px] font-semibold tabular ${
                      row.emphasis ? "text-brand-strong" : "text-body"
                    }`}
                  >
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>

            <p className="flex items-start gap-2 rounded-lg border-l-2 border-brand bg-surface-2 p-3.5 text-[12px] leading-relaxed text-muted">
              <ShieldAlert
                className="mt-0.5 size-3.5 shrink-0 text-muted"
                aria-hidden
              />
              The amount moves from your available balance into your invested
              balance and is committed for the full duration. Returns are not
              guaranteed.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {error ? (
              <p
                role="alert"
                className="flex items-start gap-2.5 rounded-card border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-900"
              >
                {error}
              </p>
            ) : null}

            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl bg-surface-2 p-4">
              {[
                { label: "Minimum", value: formatCurrency(plan.min_amount) },
                {
                  label: "Maximum",
                  value: plan.max_amount
                    ? formatCurrency(plan.max_amount)
                    : "No limit",
                },
                {
                  label: "Duration",
                  value: formatDuration(terms?.days ?? plan.duration_days),
                },
                {
                  label: "Applicable return",
                  value: terms ? formatPercent(terms.rate) : "—",
                },
              ].map((row) => (
                <div key={row.label}>
                  <dt className="text-[11.5px] uppercase tracking-[0.05em] text-muted">
                    {row.label}
                  </dt>
                  <dd className="mt-0.5 text-[13.5px] font-semibold text-body tabular">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>

            <Field
              label="Amount to invest"
              required
              htmlFor="investmentAmount"
              hint={`Your available balance is ${formatCurrency(availableBalance)}.`}
            >
              <Input
                id="investmentAmount"
                name="amount"
                type="number"
                step="0.01"
                min={plan.min_amount}
                max={plan.max_amount ?? undefined}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                required
              />
              <FieldErrorText errors={undefined} name="amount" />
            </Field>

            {tooLow ? (
              <p className="text-[12px] font-medium text-danger">
                The minimum for this plan is {formatCurrency(plan.min_amount)}.
              </p>
            ) : null}
            {tooHigh ? (
              <p className="text-[12px] font-medium text-danger">
                The maximum for this plan is {formatCurrency(plan.max_amount)}.
              </p>
            ) : null}
            {tooLarge ? (
              <p className="text-[12px] font-medium text-danger">
                That is more than your available balance.
              </p>
            ) : null}

            {/* The three figures, plainly labelled. */}
            <div className="space-y-2 rounded-xl border border-line bg-surface px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-muted">Amount invested</span>
                <span className="text-[14px] font-semibold text-body tabular">
                  {formatCurrency(value)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-muted">
                  Interest earned
                  {terms ? ` (${formatPercent(terms.rate)})` : ""}
                </span>
                <span className="text-[14px] font-semibold text-body tabular">
                  {formatCurrency(interest)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-line pt-2">
                <span className="text-[13px] font-medium text-body">
                  Total expected balance
                </span>
                <span className="text-[15px] font-semibold text-brand-strong tabular">
                  {formatCurrency(total)}
                </span>
              </div>
            </div>
          </div>
        )}
      </Dialog>

      <TransactionPinSheet
        open={pinOpen}
        onClose={() => {
          setPinOpen(false);
          setPinError(null);
        }}
        title="Confirm this investment"
        description="Enter your 4-digit transaction PIN to authorise the investment."
        summary={{
          title: plan.name,
          rows: [
            { label: "Amount invested", value: formatCurrency(value) },
            { label: "Interest earned", value: formatCurrency(interest) },
            {
              label: "Total expected balance",
              value: formatCurrency(total),
            },
          ],
        }}
        confirmLabel="Confirm investment"
        busy={busy}
        error={pinError}
        hasPin={hasPin}
        onConfirm={confirm}
        onSetPin={async (pin) => {
          // The customer is setting a PIN for the first time: save it, then
          // carry on with the same PIN.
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
