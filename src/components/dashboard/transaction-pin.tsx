"use client";

import { useCallback, useEffect, useState } from "react";
import { Delete, ShieldCheck } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * The customer's transaction PIN.
 *
 * A four-digit PIN authorises a withdrawal, an investment or a deposit — the
 * same way a bank asks for one before it pays out. The keypad is drawn here
 * rather than borrowed from the operating system, so the entry looks the same
 * on every device and a wrong PIN can be rejected with a shake before the
 * digits are cleared.
 */

export interface PinSheetSummary {
  title: string;
  rows: { label: string; value: string }[];
}

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "back"];

function keyLabel(key: string) {
  if (key === "back") return "Delete the last digit";
  if (key === "clear") return "Clear the PIN";
  return `Digit ${key}`;
}

/**
 * A custom numeric keypad. There is no system keyboard: the customer taps
 * their PIN, and the dots show what they have entered so far.
 */
export function PinKeypad({
  value,
  onChange,
  disabled = false,
  shaking = false,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  shaking?: boolean;
}) {
  const press = useCallback(
    (key: string) => {
      if (disabled) return;
      if (key === "back") {
        onChange(value.slice(0, -1));
        return;
      }
      if (key === "clear") {
        onChange("");
        return;
      }
      if (value.length >= 4) return;
      onChange(value + key);
    },
    [disabled, onChange, value],
  );

  return (
    <div className={cn("select-none", shaking && "animate-pin-shake")}>
      <div className="mb-4 flex items-center justify-center gap-3">
        {[0, 1, 2, 3].map((index) => (
          <span
            key={index}
            aria-hidden
            className={cn(
              "size-3.5 rounded-full transition-colors",
              value.length > index ? "bg-brand" : "bg-line",
            )}
          />
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {KEYS.map((key) => {
          const isAction = key === "back" || key === "clear";
          return (
            <button
              key={key}
              type="button"
              disabled={disabled}
              onClick={() => press(key)}
              aria-label={keyLabel(key)}
              className={cn(
                "flex h-12 items-center justify-center rounded-xl border border-line bg-surface text-[15px] font-semibold text-body transition-colors",
                "hover:border-brand/40 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                "disabled:pointer-events-none disabled:opacity-55",
                isAction && "text-[12.5px] font-medium text-muted",
              )}
            >
              {key === "back" ? (
                <Delete className="size-5" aria-hidden />
              ) : key === "clear" ? (
                "Clear"
              ) : (
                key
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * The confirmation sheet for a financial transaction.
 *
 * It is a bottom sheet on a phone and a centred dialog on a desktop. The
 * customer sees what they are about to do, enters their PIN, and only then
 * is the transaction carried out. A PIN that is refused shakes and clears so
 * they can enter it again straight away.
 */
export function TransactionPinSheet({
  open,
  onClose,
  title,
  description,
  summary,
  confirmLabel,
  busy = false,
  error,
  hasPin = true,
  onConfirm,
  onSetPin,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  summary?: PinSheetSummary;
  confirmLabel: string;
  busy?: boolean;
  error?: string | null;
  hasPin?: boolean;
  /** Called with the 4-digit PIN once the customer confirms. */
  onConfirm: (pin: string) => void | Promise<void>;
  /** Called when the customer has no PIN on file and chooses to set one. */
  onSetPin?: (pin: string) => void | Promise<void>;
}) {
  const [digits, setDigits] = useState("");
  const [firstEntry, setFirstEntry] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);

  // A fresh sheet starts with an empty keypad, and a refused PIN shakes it and
  // clears the digits. The state is adjusted as the sheet opens or as the
  // error arrives, rather than in an effect.
  const [seenOpen, setSeenOpen] = useState(open);
  const [seenError, setSeenError] = useState<string | null | undefined>(error);

  if (open !== seenOpen) {
    setSeenOpen(open);
    setDigits("");
    setFirstEntry(null);
    setConfirming(false);
    setLocalError(null);
    setShaking(false);
  }

  if (error !== seenError) {
    setSeenError(error);
    if (error) {
      setLocalError(error);
      setDigits("");
      setFirstEntry(null);
      setConfirming(false);
      setShaking(true);
    }
  }

  // The shake ends on its own.
  useEffect(() => {
    if (!shaking) return;
    const timer = window.setTimeout(() => setShaking(false), 500);
    return () => window.clearTimeout(timer);
  }, [shaking]);

  const message = localError;

  const handleConfirm = useCallback(async () => {
    if (digits.length !== 4 || busy) return;

    // A customer without a PIN chooses one first, and confirms it twice.
    if (!hasPin) {
      if (firstEntry === null) {
        setFirstEntry(digits);
        setDigits("");
        setConfirming(true);
        setLocalError(null);
        return;
      }
      if (firstEntry !== digits) {
        setLocalError("The two PINs do not match. Enter them again.");
        setDigits("");
        setFirstEntry(null);
        setConfirming(false);
        setShaking(true);
        const timer = window.setTimeout(() => setShaking(false), 500);
        return;
      }
      if (onSetPin) {
        await onSetPin(digits);
      }
      return;
    }

    await onConfirm(digits);
  }, [busy, digits, firstEntry, hasPin, onConfirm, onSetPin]);

  const heading = !hasPin
    ? confirming
      ? "Confirm your new PIN"
      : "Choose a transaction PIN"
    : title;

  const subheading = !hasPin
    ? confirming
      ? "Enter the same four digits once more."
      : "Choose four digits you will remember. You will use them to authorise transactions."
    : description;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={heading}
      description={subheading}
      size="sm"
      footer={
        <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={busy}
            className="text-[13px]"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            disabled={digits.length !== 4 || busy}
            loading={busy}
            className="w-full sm:w-auto"
          >
            {busy
              ? "Processing…"
              : !hasPin && firstEntry === null
                ? "Continue"
                : confirmLabel}
          </Button>
        </div>
      }
    >
      {summary ? (
        <div className="mb-5 rounded-card border border-line bg-surface-2 p-4">
          <p className="text-[13px] font-semibold text-body">{summary.title}</p>
          <dl className="mt-3 space-y-2">
            {summary.rows.map((row) => (
              <div
                key={row.label}
                className="flex items-baseline justify-between gap-4 text-[13px]"
              >
                <dt className="text-muted">{row.label}</dt>
                <dd className="font-semibold text-body tabular">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}

      {!hasPin ? (
        <p className="mb-4 flex items-start gap-2 rounded-card border border-amber-200 bg-amber-50 px-3.5 py-3 text-[12.5px] leading-relaxed text-amber-900">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            You have not set a transaction PIN yet. Choose one now — it stays
            with you and is never shown again.
          </span>
        </p>
      ) : null}

      <PinKeypad
        value={digits}
        onChange={(next) => {
          setDigits(next);
          setLocalError(null);
        }}
        disabled={busy}
        shaking={shaking}
      />

      <p
        role="alert"
        aria-live="assertive"
        className={cn(
          "mt-4 min-h-[18px] text-center text-[12.5px] font-medium text-danger transition-opacity",
          message ? "opacity-100" : "opacity-0",
        )}
      >
        {message ?? ""}
      </p>
    </Dialog>
  );
}
