"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, ShieldAlert, TrendingUp } from "lucide-react";
import {
  ActionFeedback,
  FieldErrorText,
  SubmitButton,
} from "@/components/auth/form-parts";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { createInvestmentAction } from "@/app/actions/financial";
import type { InvestmentPlan } from "@/lib/types";
import { formatCurrency, formatDuration, formatPercent } from "@/lib/utils";

export function InvestmentDialog({
  plan,
  availableBalance,
}: {
  plan: InvestmentPlan;
  availableBalance: number;
}) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(String(plan.min_amount));
  const [state, formAction] = useActionState(createInvestmentAction, null);
  const errors = state?.success === false ? state.fieldErrors : undefined;

  const value = Number(amount) || 0;
  const expectedReturn = (value * Number(plan.return_rate)) / 100;
  const tooLow = value > 0 && value < Number(plan.min_amount);
  const tooHigh = Boolean(plan.max_amount) && value > Number(plan.max_amount ?? 0);
  const tooLarge = value > availableBalance;

  const close = () => {
    setOpen(false);
    if (state?.success) setAmount(String(plan.min_amount));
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
        title={`Invest in ${plan.name}`}
        description="Review the terms and confirm your subscription."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={close} disabled={state?.success}>
              {state?.success ? "Done" : "Cancel"}
            </Button>
            {!state?.success ? (
              <SubmitButton
                pendingLabel="Creating your investment…"
                className="w-auto"
                fullWidth={false}
              >
                Confirm investment
              </SubmitButton>
            ) : null}
          </>
        }
      >
        {state?.success ? (
          <div className="flex flex-col items-center py-4 text-center">
            <span className="flex size-12 items-center justify-center rounded-xl bg-emerald-50 text-accent-strong">
              <CheckCircle2 className="size-6" aria-hidden />
            </span>
            <p className="mt-4 text-[15px] font-semibold text-body">
              Investment created
            </p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
              {state.message}
            </p>
          </div>
        ) : (
          <form action={formAction} noValidate className="space-y-4">
            <ActionFeedback state={state} />

            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl bg-surface-2 p-4">
              {[
                { label: "Minimum", value: formatCurrency(plan.min_amount) },
                {
                  label: "Maximum",
                  value: plan.max_amount
                    ? formatCurrency(plan.max_amount)
                    : "No limit",
                },
                { label: "Duration", value: formatDuration(plan.duration_days) },
                {
                  label: "Applicable return",
                  value: formatPercent(plan.return_rate),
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
              <FieldErrorText errors={errors} name="amount" />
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

            <div className="flex items-center justify-between rounded-xl border border-line bg-surface px-4 py-3">
              <span className="text-[13px] text-muted">Expected return</span>
              <span className="text-[14px] font-semibold text-brand-strong tabular">
                {formatCurrency(expectedReturn)}
              </span>
            </div>

            <p className="flex items-start gap-2 rounded-lg border-l-2 border-brand bg-surface-2 p-3.5 text-[12px] leading-relaxed text-muted">
              <ShieldAlert
                className="mt-0.5 size-3.5 shrink-0 text-muted"
                aria-hidden
              />
              The amount moves from your available balance into your invested
              balance and is committed for the full duration. Returns are not
              guaranteed.
            </p>
          </form>
        )}
      </Dialog>
    </>
  );
}
