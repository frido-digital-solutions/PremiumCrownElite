"use client";

import { useState } from "react";
import { CheckCircle2, LineChart } from "lucide-react";
import { FieldErrorText } from "@/components/auth/form-parts";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { TransactionPinSheet } from "@/components/dashboard/transaction-pin";
import { createMarketInvestmentAction } from "@/app/actions/financial";
import { setTransactionPinAction } from "@/app/actions/transaction-pin";
import type { MarketAsset } from "@/lib/types";
import { formatCurrency, formatDuration } from "@/lib/utils";

type Step = "amount" | "review" | "success";

export function AssetInvestDialog({
  asset,
  availableBalance,
  hasPin = true,
}: {
  asset: MarketAsset;
  availableBalance: number;
  hasPin?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("amount");
  const [amount, setAmount] = useState(String(asset.min_amount));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinOpen, setPinOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const value = Number(amount) || 0;
  const minRate = Number(asset.min_return_rate);
  const maxRate = Number(asset.max_return_rate);
  const minReturn = (value * minRate) / 100;
  const maxReturn = (value * maxRate) / 100;

  const tooLow = value > 0 && value < Number(asset.min_amount);
  const tooHigh = Boolean(asset.max_amount) && value > Number(asset.max_amount ?? 0);
  const tooLarge = value > availableBalance;
  const blocked = tooLow || tooHigh || tooLarge || value <= 0;

  const close = () => {
    setOpen(false);
    setStep("amount");
    setError(null);
    setPinError(null);
    setPinOpen(false);
    setMessage(null);
    setAmount(String(asset.min_amount));
  };

  const review = () => {
    setError(null);
    if (blocked) {
      setError(
        tooLow
          ? `The minimum for ${asset.name} is ${formatCurrency(asset.min_amount)}.`
          : tooHigh
            ? `The maximum for ${asset.name} is ${formatCurrency(asset.max_amount)}.`
            : tooLarge
              ? "That is more than your available balance."
              : "Enter an amount to continue.",
      );
      return;
    }
    setStep("review");
  };

  const confirm = async (pin: string) => {
    setBusy(true);
    setPinError(null);

    const formData = new FormData();
    formData.set("assetId", asset.id);
    formData.set("amount", String(value));
    formData.set("pin", pin);

    const result = await createMarketInvestmentAction(null, formData);
    setBusy(false);

    if (result.success) {
      setMessage(result.message);
      setPinOpen(false);
      setStep("success");
      return;
    }
    setPinError(result.error);
  };

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <LineChart className="size-3.5" aria-hidden />
        Invest
      </Button>

      <Dialog
        open={open}
        onClose={close}
        title={
          step === "success"
            ? "Investment created"
            : step === "review"
              ? `Review your investment in ${asset.name}`
              : `Invest in ${asset.name}`
        }
        description={
          step === "success"
            ? undefined
            : step === "review"
              ? "Check the figures below before you authorise the investment."
              : `${asset.symbol} · ${asset.category.replace("_", " ")}`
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
                  label: `Quoted return (${minRate}% – ${maxRate}%)`,
                  value: "Set at purchase",
                },
                {
                  label: `Guaranteed minimum return (${minRate}%)`,
                  value: `${formatCurrency(minReturn)} – ${formatCurrency(maxReturn)}`,
                },
                {
                  label: "Committed for",
                  value: formatDuration(asset.duration_days),
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-baseline justify-between gap-4 border-b border-line pb-2.5 last:border-b-0 last:pb-0"
                >
                  <dt className="text-[13px] text-muted">{row.label}</dt>
                  <dd className="text-right text-[13.5px] font-semibold text-body tabular">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>

            <p className="rounded-lg border-l-2 border-brand bg-surface-2 p-3.5 text-[12px] leading-relaxed text-muted">
              The quoted return is set from market conditions between{" "}
              {minRate}% and {maxRate}% when you confirm. If the market
              underperforms, the platform covers the difference up to the
              guaranteed minimum of {minRate}%. Your capital is committed for
              the full duration.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {error ? (
              <p
                role="alert"
                className="rounded-card border border-rose-200 bg-rose-50 p-3.5 text-[12.5px] leading-relaxed text-rose-700"
              >
                {error}
              </p>
            ) : null}

            <Field label="Amount to invest (USD)" required htmlFor={`asset-amount-${asset.id}`}>
              <Input
                id={`asset-amount-${asset.id}`}
                type="number"
                min={0}
                step="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                autoFocus
              />
              <FieldErrorText errors={undefined} name="amount" />
            </Field>

            <div className="flex flex-wrap gap-2">
              {[asset.min_amount, Math.round(Number(asset.min_amount) * 2), Math.round(availableBalance)]
                .filter((preset, index, list) => preset > 0 && list.indexOf(preset) === index)
                .map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmount(String(preset))}
                    className="rounded-full border border-line bg-surface-2 px-3 py-1 text-[11.5px] font-medium text-body transition-colors hover:border-brand/50"
                  >
                    {formatCurrency(preset)}
                  </button>
                ))}
            </div>

            <dl className="space-y-2.5 rounded-xl bg-surface-2 p-4 text-[13px]">
              {[
                { label: "Available balance", value: formatCurrency(availableBalance) },
                {
                  label: "Return band",
                  value: `${minRate}% – ${maxRate}% (min ${minRate}% guaranteed)`,
                },
                {
                  label: "Potential return",
                  value: `${formatCurrency(minReturn)} – ${formatCurrency(maxReturn)}`,
                },
                { label: "Duration", value: formatDuration(asset.duration_days) },
                {
                  label: "Limits",
                  value: `${formatCurrency(asset.min_amount)} – ${
                    asset.max_amount ? formatCurrency(asset.max_amount) : "No maximum"
                  }`,
                },
              ].map((row) => (
                <div key={row.label} className="flex items-baseline justify-between gap-4">
                  <dt className="text-muted">{row.label}</dt>
                  <dd className="text-right font-semibold text-body tabular">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>

            {!hasPin ? (
              <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[12px] leading-relaxed text-amber-800">
                Set your transaction PIN in Settings before you invest.
              </p>
            ) : null}
          </div>
        )}
      </Dialog>

      <TransactionPinSheet
        open={pinOpen}
        onClose={() => setPinOpen(false)}
        title="Authorise your investment"
        description={`Enter your 4-digit PIN to invest ${formatCurrency(value)} in ${asset.name}.`}
        summary={{
          title: asset.name,
          rows: [
            { label: "Amount invested", value: formatCurrency(value) },
            {
              label: "Return band",
              value: `${minRate}% – ${maxRate}%`,
            },
            { label: "Guaranteed minimum", value: `${minRate}%` },
          ],
        }}
        confirmLabel="Confirm investment"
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
        busy={busy}
        error={pinError}
        hasPin={hasPin}
      />
    </>
  );
}
