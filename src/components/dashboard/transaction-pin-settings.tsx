"use client";

import { useCallback, useEffect, useState } from "react";
import { KeyRound, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { PinKeypad } from "@/components/dashboard/transaction-pin";
import { setTransactionPinAction } from "@/app/actions/transaction-pin";
import { cn } from "@/lib/utils";

/**
 * The customer's transaction PIN, from the account settings.
 *
 * Every customer can open this card, see whether a PIN is on file, and set or
 * change it. Accounts that were registered before the PIN existed therefore
 * have a way in: the card says plainly that no PIN is set and opens the same
 * keypad the transaction sheets use.
 */

type Step = "current" | "new" | "confirm";

const STEP_COPY: Record<Step, { title: string; description: string; cta: string }> =
  {
    current: {
      title: "Enter your current PIN",
      description:
        "Confirm the PIN you use today before you choose a new one.",
      cta: "Continue",
    },
    new: {
      title: "Choose a transaction PIN",
      description:
        "Four digits you will remember. It is never displayed to anyone, including us.",
      cta: "Continue",
    },
    confirm: {
      title: "Confirm your new PIN",
      description: "Enter the same four digits once more.",
      cta: "Save transaction PIN",
    },
  };

export function TransactionPinSettings({ hasPin: initialHasPin }: { hasPin: boolean }) {
  const [hasPin, setHasPin] = useState(initialHasPin);
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [step, setStep] = useState<Step>(initialHasPin ? "current" : "new");
  const [digits, setDigits] = useState("");
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);
  const [busy, setBusy] = useState(false);

  // The shake ends on its own.
  useEffect(() => {
    if (!shaking) return;
    const timer = window.setTimeout(() => setShaking(false), 500);
    return () => window.clearTimeout(timer);
  }, [shaking]);

  const refuse = useCallback((message: string) => {
    setError(message);
    setDigits("");
    setShaking(true);
  }, []);

  const start = useCallback(() => {
    setOpen(true);
    setDone(false);
    setStep(hasPin ? "current" : "new");
    setDigits("");
    setCurrentPin("");
    setNewPin("");
    setError(null);
  }, [hasPin]);

  const save = useCallback(
    async (pin: string) => {
      setBusy(true);
      const formData = new FormData();
      formData.set("pin", pin);
      formData.set("confirmPin", pin);
      if (hasPin) formData.set("currentPin", currentPin);

      const result = await setTransactionPinAction(null, formData);
      setBusy(false);

      if (!result.success) {
        // The server refused the current PIN — it is wrong, or the PIN is
        // locked after too many attempts. Both are fixed by starting again
        // from the current-PIN step.
        if (result.fieldErrors?.currentPin) {
          setHasPin(true);
          setStep("current");
          setCurrentPin("");
          refuse(result.error);
          return;
        }
        refuse(result.error);
        return;
      }

      setHasPin(true);
      setOpen(false);
      setDone(true);
    },
    [currentPin, hasPin, refuse],
  );

  const confirm = useCallback(async () => {
    if (digits.length !== 4 || busy) return;

    if (step === "current") {
      setCurrentPin(digits);
      setDigits("");
      setStep("new");
      setError(null);
      return;
    }

    if (step === "new") {
      setNewPin(digits);
      setDigits("");
      setStep("confirm");
      setError(null);
      return;
    }

    if (digits !== newPin) {
      refuse("The two PINs do not match. Enter them again.");
      return;
    }

    await save(digits);
  }, [busy, digits, newPin, refuse, save, step]);

  const copy = STEP_COPY[step];

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Transaction PIN</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-3">
            <span
              className={cn(
                "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full",
                hasPin
                  ? "border border-emerald-200 bg-emerald-50 text-accent-strong"
                  : "border border-amber-200 bg-amber-50 text-amber-700",
              )}
            >
              {hasPin ? (
                <ShieldCheck className="size-4.5" aria-hidden />
              ) : (
                <KeyRound className="size-4.5" aria-hidden />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-[13.5px] font-semibold text-body">
                {hasPin
                  ? "A transaction PIN is set"
                  : "No transaction PIN yet"}
              </p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                {hasPin
                  ? "Your PIN authorises every withdrawal, investment and deposit. We never display it again, so keep it somewhere safe."
                  : "Set a 4-digit PIN so you can authorise withdrawals, investments and deposits. It is the last step of every transaction and it is never shown again."}
              </p>
            </div>
          </div>

          <Button
            variant={hasPin ? "secondary" : "primary"}
            onClick={start}
            fullWidth
          >
            {hasPin ? "Change transaction PIN" : "Set a transaction PIN"}
          </Button>
        </CardContent>
      </Card>

      <Dialog
        open={open}
        onClose={() => {
          if (!busy) setOpen(false);
        }}
        title={copy.title}
        description={copy.description}
        size="sm"
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
              disabled={busy}
              className="text-[13px]"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={confirm}
              disabled={digits.length !== 4 || busy}
              loading={busy}
              className="w-full sm:w-auto"
            >
              {busy ? "Saving…" : copy.cta}
            </Button>
          </div>
        }
      >
        <PinKeypad
          value={digits}
          onChange={(next) => {
            setDigits(next);
            setError(null);
          }}
          disabled={busy}
          shaking={shaking}
        />

        <p
          role="alert"
          aria-live="assertive"
          className={cn(
            "mt-4 min-h-[18px] text-center text-[12.5px] font-medium text-danger transition-opacity",
            error ? "opacity-100" : "opacity-0",
          )}
        >
          {error ?? ""}
        </p>
      </Dialog>

      <Dialog
        open={done}
        onClose={() => setDone(false)}
        title="Your transaction PIN is set"
        description="You can now authorise withdrawals, investments and deposits from your account."
        size="sm"
        footer={
          <Button type="button" onClick={() => setDone(false)} fullWidth>
            Okay
          </Button>
        }
      >
        <div className="flex flex-col items-center py-4 text-center">
          <span className="flex size-14 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-accent-strong">
            <ShieldCheck className="size-7" aria-hidden />
          </span>
          <p className="mt-4 max-w-sm text-[13.5px] leading-relaxed text-muted">
            Keep your PIN somewhere safe — we never show it again. If you ever
            forget it, contact support and we will help you reset it.
          </p>
        </div>
      </Dialog>
    </>
  );
}
