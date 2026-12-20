"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ActionFeedback,
  SubmitButton,
} from "@/components/auth/form-parts";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import type { ActionResult } from "@/lib/api";
import {
  processDepositAction,
  processGiftCardAction,
  processInvestmentAction,
  processWithdrawalAction,
} from "@/app/actions/admin";

/* -------------------------------------------------------------------------- */
/* Shared wrapper                                                             */
/* -------------------------------------------------------------------------- */

export function AdminActionForm({
  action,
  children,
  submitLabel,
  variant = "primary",
  className,
}: {
  action: (state: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  children?: React.ReactNode;
  submitLabel: string;
  variant?: "primary" | "secondary" | "danger";
  className?: string;
}) {
  const [state, formAction] = useActionState(action, null);

  return (
    <form action={formAction} className={className} noValidate>
      <ActionFeedback state={state} />
      {children}
      <SubmitButton pendingLabel="Working…" variant={variant} className="w-auto" fullWidth={false}>
        {submitLabel}
      </SubmitButton>
    </form>
  );
}

type Decision = "approve" | "info" | "decline";

function DecisionButtons({
  decision,
  onChange,
  approveDisabled,
}: {
  decision: Decision;
  onChange: (next: Decision) => void;
  approveDisabled?: boolean;
}) {
  const options: { value: Decision; label: string }[] = [
    { value: "approve", label: "Approve" },
    { value: "info", label: "Request info" },
    { value: "decline", label: "Decline" },
  ];

  return (
    <Field label="Decision" required>
      <div className="grid grid-cols-3 gap-2">
        {options.map((option) => (
          <Button
            key={option.value}
            type="button"
            size="sm"
            variant={
              decision === option.value
                ? option.value === "decline"
                  ? "danger"
                  : option.value === "approve"
                    ? "success"
                    : "primary"
                : "secondary"
            }
            disabled={option.value === "approve" && approveDisabled}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </Button>
        ))}
      </div>
    </Field>
  );
}

function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12.5px] text-rose-900"
    >
      {message}
    </p>
  );
}

/* -------------------------------------------------------------------------- */
/* Deposit processing                                                          */
/* -------------------------------------------------------------------------- */

export function DepositProcessing({
  requestId,
  amount,
  currency,
  approveDisabledReason,
  onDone,
}: {
  requestId: string;
  amount: number;
  currency: string;
  approveDisabledReason?: string | null;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [decision, setDecision] = useState<Decision>("approve");
  const [confirmedAmount, setConfirmedAmount] = useState(String(amount));
  const [note, setNote] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestSubmit = () => {
    setError(null);
    if (decision === "approve") {
      if (approveDisabledReason) return;
      if (!Number(confirmedAmount) || Number(confirmedAmount) <= 0) {
        setError("Enter the amount that was actually received.");
        return;
      }
    }
    if (decision === "decline" && !note.trim()) {
      setError("Give the customer a reason for declining.");
      return;
    }
    if (decision === "info" && !note.trim()) {
      setError("Tell the customer what information you need.");
      return;
    }
    setConfirmOpen(true);
  };

  const run = async () => {
    if (busy) return;
    setBusy(true);
    const fd = new FormData();
    fd.set("requestId", requestId);
    fd.set("decision", decision);
    if (decision === "approve") fd.set("amount", confirmedAmount);
    if (decision !== "approve") fd.set("note", note.trim());

    const result = await processDepositAction(null, fd);
    setBusy(false);
    setConfirmOpen(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    router.refresh();
    onDone?.();
  };

  return (
    <div className="space-y-4">
      {approveDisabledReason ? (
        <Alert tone="warning" title="There is nothing to credit yet">
          {approveDisabledReason}
        </Alert>
      ) : null}

      <DecisionButtons
        decision={decision}
        onChange={(next) => {
          setDecision(next);
          setError(null);
        }}
        approveDisabled={Boolean(approveDisabledReason)}
      />

      {decision === "approve" ? (
        <Field
          label="Confirmed amount received"
          required
          htmlFor="approvedAmount"
          hint={`The amount actually received (${currency}), which may differ from the requested amount.`}
        >
          <Input
            id="approvedAmount"
            type="number"
            step="0.01"
            min="0"
            value={confirmedAmount}
            onChange={(event) => setConfirmedAmount(event.target.value)}
            required
          />
        </Field>
      ) : null}

      {decision === "info" ? (
        <Field
          label="What do you need from the customer?"
          required
          htmlFor="depositInfoNote"
          hint="This message is sent to the customer."
        >
          <Textarea
            id="depositInfoNote"
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </Field>
      ) : null}

      {decision === "decline" ? (
        <Field
          label="Reason for declining"
          required
          htmlFor="depositReason"
          hint="The customer sees this reason."
        >
          <Textarea
            id="depositReason"
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </Field>
      ) : null}

      <ErrorText message={error} />

      <Button
        type="button"
        variant={decision === "decline" ? "danger" : "primary"}
        onClick={requestSubmit}
        disabled={decision === "approve" && Boolean(approveDisabledReason)}
      >
        {decision === "approve"
          ? "Approve deposit"
          : decision === "decline"
            ? "Decline deposit"
            : "Request info"}
      </Button>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => {
          if (!busy) setConfirmOpen(false);
        }}
        onConfirm={run}
        loading={busy}
        destructive={decision === "decline"}
        title={
          decision === "approve"
            ? "Approve this deposit?"
            : decision === "decline"
              ? "Decline this deposit?"
              : "Request more information?"
        }
        description={
          decision === "approve"
            ? `Credit ${currency} ${Number(confirmedAmount).toLocaleString("en-US", { maximumFractionDigits: 2 })} to the customer's available balance. This cannot be undone.`
            : decision === "decline"
              ? "The deposit will be declined and the customer will get your reason. This cannot be undone."
              : "The customer will get your message and the request is marked as info requested."
        }
        confirmLabel={
          decision === "approve"
            ? "Yes, approve"
            : decision === "decline"
              ? "Yes, decline"
              : "Send request"
        }
        cancelLabel="Go back"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Gift card processing                                                        */
/* -------------------------------------------------------------------------- */

export function GiftCardProcessing({
  requestId,
  cardValue,
  currency,
  exchangeRate,
  onDone,
}: {
  requestId: string;
  cardValue: number;
  currency: string;
  exchangeRate: number;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [decision, setDecision] = useState<Decision>("approve");
  const [approvedValue, setApprovedValue] = useState(
    (cardValue * exchangeRate).toFixed(2),
  );
  const [note, setNote] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestSubmit = () => {
    setError(null);
    if (decision === "approve") {
      if (!Number(approvedValue) || Number(approvedValue) <= 0) {
        setError("Enter the value you are approving.");
        return;
      }
    }
    if (decision === "decline" && !note.trim()) {
      setError("Give the customer a reason for declining.");
      return;
    }
    if (decision === "info" && !note.trim()) {
      setError("Tell the customer what information you need.");
      return;
    }
    setConfirmOpen(true);
  };

  const run = async () => {
    if (busy) return;
    setBusy(true);
    const fd = new FormData();
    fd.set("requestId", requestId);
    fd.set("decision", decision);
    if (decision === "approve") fd.set("approvedValue", approvedValue);
    if (decision !== "approve") fd.set("note", note.trim());

    const result = await processGiftCardAction(null, fd);
    setBusy(false);
    setConfirmOpen(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    router.refresh();
    onDone?.();
  };

  return (
    <div className="space-y-4">
      <DecisionButtons
        decision={decision}
        onChange={(next) => {
          setDecision(next);
          setError(null);
        }}
      />

      {decision === "approve" ? (
        <Field
          label="Approved value to credit"
          required
          htmlFor="approvedValue"
          hint={`Published rate ${exchangeRate.toFixed(2)} — the amount you enter is what is credited (${currency}).`}
        >
          <Input
            id="approvedValue"
            type="number"
            step="0.01"
            min="0"
            value={approvedValue}
            onChange={(event) => setApprovedValue(event.target.value)}
            required
          />
        </Field>
      ) : null}

      {decision === "info" ? (
        <Field
          label="What do you need from the customer?"
          required
          htmlFor="giftInfoNote"
          hint="This message is sent to the customer."
        >
          <Textarea
            id="giftInfoNote"
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </Field>
      ) : null}

      {decision === "decline" ? (
        <Field
          label="Reason for declining"
          required
          htmlFor="giftReason"
          hint="The customer sees this reason."
        >
          <Textarea
            id="giftReason"
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </Field>
      ) : null}

      <ErrorText message={error} />

      <Button
        type="button"
        variant={decision === "decline" ? "danger" : "primary"}
        onClick={requestSubmit}
      >
        {decision === "approve"
          ? "Approve exchange"
          : decision === "decline"
            ? "Decline exchange"
            : "Request info"}
      </Button>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => {
          if (!busy) setConfirmOpen(false);
        }}
        onConfirm={run}
        loading={busy}
        destructive={decision === "decline"}
        title={
          decision === "approve"
            ? "Approve this exchange?"
            : decision === "decline"
              ? "Decline this exchange?"
              : "Request more information?"
        }
        description={
          decision === "approve"
            ? `Credit ${currency} ${Number(approvedValue).toLocaleString("en-US", { maximumFractionDigits: 2 })} to the customer's available balance. This cannot be undone.`
            : decision === "decline"
              ? "The exchange will be declined and the customer will get your reason. This cannot be undone."
              : "The customer will get your message and the request is marked as info requested."
        }
        confirmLabel={
          decision === "approve"
            ? "Yes, approve"
            : decision === "decline"
              ? "Yes, decline"
              : "Send request"
        }
        cancelLabel="Go back"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Withdrawal processing                                                       */
/* -------------------------------------------------------------------------- */

export function WithdrawalProcessing({
  requestId,
  netAmount,
  currency,
  status,
  onDone,
}: {
  requestId: string;
  netAmount: number;
  currency: string;
  status: string;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [decision, setDecision] = useState<Decision>("approve");
  const [paymentReference, setPaymentReference] = useState("");
  const [note, setNote] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const paysOnApprove = status === "approved" || status === "processing";

  const requestSubmit = () => {
    setError(null);
    if (decision === "approve" && paysOnApprove && !paymentReference.trim()) {
      setError("Record the payment reference before approving this payout.");
      return;
    }
    if (decision === "decline" && !note.trim()) {
      setError("Give the customer a reason for declining.");
      return;
    }
    if (decision === "info" && !note.trim()) {
      setError("Tell the customer what information you need.");
      return;
    }
    setConfirmOpen(true);
  };

  const run = async () => {
    if (busy) return;
    setBusy(true);
    const fd = new FormData();
    fd.set("requestId", requestId);
    fd.set(
      "decision",
      decision === "approve" ? (paysOnApprove ? "paid" : "approve") : decision,
    );
    if (decision === "approve" && paysOnApprove) {
      fd.set("paymentReference", paymentReference.trim());
    }
    if (decision !== "approve") fd.set("note", note.trim());

    const result = await processWithdrawalAction(null, fd);
    setBusy(false);
    setConfirmOpen(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    router.refresh();
    onDone?.();
  };

  return (
    <div className="space-y-4">
      <DecisionButtons
        decision={decision}
        onChange={(next) => {
          setDecision(next);
          setError(null);
        }}
      />

      {decision === "approve" && paysOnApprove ? (
        <Field
          label="Payment reference"
          required
          htmlFor="paymentReference"
          hint="The reference from the bank or blockchain transfer."
        >
          <Input
            id="paymentReference"
            value={paymentReference}
            onChange={(event) => setPaymentReference(event.target.value)}
            placeholder="e.g. TXN-88213-0042"
            required
          />
        </Field>
      ) : null}

      {decision === "approve" && paysOnApprove ? (
        <Alert tone="warning" title="This settles the funds">
          Marking this payout as paid removes the reserved amount from the
          customer&apos;s balance. Only do this once the payout has been sent.
        </Alert>
      ) : null}

      {decision === "decline" ? (
        <Alert tone="info" title="The reserved amount will be returned">
          Declining releases the reserved principal and the fee back to the
          customer&apos;s available balance.
        </Alert>
      ) : null}

      {decision === "info" ? (
        <Field
          label="What do you need from the customer?"
          required
          htmlFor="withdrawalInfoNote"
          hint="This message is sent to the customer."
        >
          <Textarea
            id="withdrawalInfoNote"
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </Field>
      ) : null}

      {decision === "decline" ? (
        <Field
          label="Reason for declining"
          required
          htmlFor="withdrawalReason"
          hint="The customer sees this reason."
        >
          <Textarea
            id="withdrawalReason"
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </Field>
      ) : null}

      <ErrorText message={error} />

      <Button
        type="button"
        variant={decision === "decline" ? "danger" : "primary"}
        onClick={requestSubmit}
      >
        {decision === "approve"
          ? paysOnApprove
            ? "Approve and mark paid"
            : "Approve withdrawal"
          : decision === "decline"
            ? "Decline withdrawal"
            : "Request info"}
      </Button>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => {
          if (!busy) setConfirmOpen(false);
        }}
        onConfirm={run}
        loading={busy}
        destructive={decision === "decline" || (decision === "approve" && paysOnApprove)}
        title={
          decision === "approve"
            ? paysOnApprove
              ? "Mark this withdrawal as paid?"
              : "Approve this withdrawal?"
            : decision === "decline"
              ? "Decline this withdrawal?"
              : "Request more information?"
        }
        description={
          decision === "approve"
            ? paysOnApprove
              ? `Mark ${currency} ${netAmount.toLocaleString("en-US", { maximumFractionDigits: 2 })} as paid? The reserved amount is removed from the customer's balance. This cannot be undone.`
              : "Approve this withdrawal so the payout can be arranged?"
            : decision === "decline"
              ? "The withdrawal will be declined and the reserved funds returned to the customer. This cannot be undone."
              : "The customer will get your message and the request is marked as info requested."
        }
        confirmLabel={
          decision === "approve"
            ? paysOnApprove
              ? "Yes, mark paid"
              : "Yes, approve"
            : decision === "decline"
              ? "Yes, decline"
              : "Send request"
        }
        cancelLabel="Go back"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Investment processing                                                       */
/* -------------------------------------------------------------------------- */

export function InvestmentProcessing({
  investmentId,
  status,
}: {
  investmentId: string;
  status: string;
}) {
  const allowed: Record<string, string[]> = {
    pending: ["activate", "cancel"],
    active: ["mature", "cancel"],
    matured: ["settle", "cancel"],
    completed: [],
    cancelled: [],
  };
  const options = allowed[status] ?? [];

  const labels: Record<string, string> = {
    activate: "Activate investment",
    mature: "Mark as matured",
    settle: "Settle and credit the customer",
    cancel: "Cancel and return principal",
  };

  if (!options.length) {
    return (
      <p className="text-[13px] text-muted">
        This investment is {status} and needs no further action.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <Field label="Decision" required>
        <div className="flex flex-wrap gap-2">
          {options.map((option) => (
            <Button
              key={option}
              type="button"
              size="sm"
              variant={
                option === "cancel"
                  ? "secondary"
                  : option === "settle"
                    ? "success"
                    : "primary"
              }
              onClick={() => {
                const input = document.getElementById(
                  `investment-decision-${investmentId}`,
                ) as HTMLInputElement | null;
                if (input) input.value = option;
              }}
            >
              {labels[option]}
            </Button>
          ))}
        </div>
      </Field>

      <AdminActionForm
        action={processInvestmentAction}
        submitLabel="Apply decision"
        className="space-y-4"
      >
        <input type="hidden" name="investmentId" value={investmentId} />
        <input
          id={`investment-decision-${investmentId}`}
          type="hidden"
          name="decision"
          defaultValue={options[0]}
        />

        <Field label="Note" htmlFor="investmentNote">
          <Textarea id="investmentNote" name="note" rows={3} />
        </Field>
      </AdminActionForm>
    </div>
  );
}
