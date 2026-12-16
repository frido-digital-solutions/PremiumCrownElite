"use client";

import { useActionState, useState } from "react";
import {
  ActionFeedback,
  SubmitButton,
} from "@/components/auth/form-parts";
import { Button } from "@/components/ui/button";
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

/* -------------------------------------------------------------------------- */
/* Deposit processing                                                          */
/* -------------------------------------------------------------------------- */

export function DepositProcessing({
  requestId,
  amount,
  currency,
  approveDisabledReason,
}: {
  requestId: string;
  amount: number;
  currency: string;
  /** Set when the deposit cannot be credited yet, with the reason. */
  approveDisabledReason?: string | null;
}) {
  const [decision, setDecision] = useState<"approve" | "decline" | "info">(
    "approve",
  );
  const [confirmedAmount, setConfirmedAmount] = useState(String(amount));

  return (
    <div className="space-y-4">
      {approveDisabledReason ? (
        <Alert tone="warning" title="There is nothing to credit yet">
          {approveDisabledReason}
        </Alert>
      ) : null}

      <Field label="Decision" required>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { value: "approve", label: "Approve and credit", tone: "success" },
              { value: "info", label: "Request information", tone: "secondary" },
              { value: "decline", label: "Decline", tone: "danger" },
            ] as const
          ).map((option) => (
            <Button
              key={option.value}
              type="button"
              size="sm"
              variant={
                decision === option.value
                  ? option.tone === "success"
                    ? "success"
                    : option.tone === "danger"
                      ? "danger"
                      : "primary"
                  : "secondary"
              }
              disabled={option.value === "approve" && Boolean(approveDisabledReason)}
              onClick={() => setDecision(option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>
      </Field>

      <AdminActionForm
        action={processDepositAction}
        submitLabel={
          decision === "approve"
            ? "Approve and credit"
            : decision === "decline"
              ? "Decline request"
              : "Request information"
        }
        variant={decision === "decline" ? "danger" : "primary"}
        className="space-y-4"
      >
        {/* Every field the action reads has to live inside the form. */}
        <input type="hidden" name="requestId" value={requestId} />
        <input type="hidden" name="decision" value={decision} />

        {decision === "approve" ? (
          <Field
            label="Confirmed amount received"
            required
            htmlFor="approvedAmount"
            hint={`The amount actually received (${currency}), which may differ from the requested amount.`}
          >
            <Input
              id="approvedAmount"
              name="amount"
              type="number"
              step="0.01"
              min="0"
              value={confirmedAmount}
              onChange={(event) => setConfirmedAmount(event.target.value)}
              required
            />
          </Field>
        ) : null}

        <Field
          label="Note"
          htmlFor="depositNote"
          hint="Included in the customer email. Internal notes stay on this page."
        >
          <Textarea id="depositNote" name="note" rows={3} />
        </Field>
      </AdminActionForm>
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
}: {
  requestId: string;
  cardValue: number;
  currency: string;
  exchangeRate: number;
}) {
  const [decision, setDecision] = useState<"approve" | "decline" | "info">(
    "approve",
  );
  const [approvedValue, setApprovedValue] = useState(
    (cardValue * exchangeRate).toFixed(2),
  );

  return (
    <div className="space-y-4">
      <Field label="Decision" required>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { value: "approve", label: "Approve and credit" },
              { value: "info", label: "Request information" },
              { value: "decline", label: "Decline" },
            ] as const
          ).map((option) => (
            <Button
              key={option.value}
              type="button"
              size="sm"
              variant={
                decision === option.value
                  ? option.value === "decline"
                    ? "danger"
                    : "primary"
                  : "secondary"
              }
              onClick={() => setDecision(option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>
      </Field>

      <AdminActionForm
        action={processGiftCardAction}
        submitLabel={
          decision === "approve"
            ? "Approve and credit"
            : decision === "decline"
              ? "Decline request"
              : "Request information"
        }
        variant={decision === "decline" ? "danger" : "primary"}
        className="space-y-4"
      >
        <input type="hidden" name="requestId" value={requestId} />
        <input type="hidden" name="decision" value={decision} />

        {decision === "approve" ? (
          <Field
            label="Approved value to credit"
            required
            htmlFor="approvedValue"
            hint={`Published rate ${exchangeRate.toFixed(2)} — the amount you enter is what is credited (${currency}).`}
          >
            <Input
              id="approvedValue"
              name="approvedValue"
              type="number"
              step="0.01"
              min="0"
              value={approvedValue}
              onChange={(event) => setApprovedValue(event.target.value)}
              required
            />
          </Field>
        ) : null}

        <Field
          label="Note to the customer"
          htmlFor="giftNote"
          hint="Shown on their exchange and included in the email."
        >
          <Textarea id="giftNote" name="note" rows={3} />
        </Field>
      </AdminActionForm>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Withdrawal processing                                                        */
/* -------------------------------------------------------------------------- */

export function WithdrawalProcessing({
  requestId,
  netAmount,
  currency,
  status,
}: {
  requestId: string;
  netAmount: number;
  currency: string;
  status: string;
}) {
  const [decision, setDecision] = useState(
    status === "approved" || status === "processing" ? "paid" : "approve",
  );
  const [paymentReference, setPaymentReference] = useState("");

  const allowed: Record<string, string[]> = {
    pending: ["approve", "decline"],
    under_review: ["approve", "decline"],
    info_requested: ["approve", "decline"],
    approved: ["processing", "paid", "decline"],
    processing: ["paid", "decline"],
  };
  const options = allowed[status] ?? ["approve", "decline"];

  const labels: Record<string, string> = {
    approve: "Approve",
    processing: "Mark as processing",
    paid: "Mark as paid",
    decline: "Decline and release funds",
  };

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
                decision === option
                  ? option === "decline"
                    ? "danger"
                    : option === "paid"
                      ? "success"
                      : "primary"
                  : "secondary"
              }
              onClick={() => setDecision(option)}
            >
              {labels[option]}
            </Button>
          ))}
        </div>
      </Field>

      <AdminActionForm
        action={processWithdrawalAction}
        submitLabel={labels[decision]}
        variant={decision === "decline" ? "danger" : "primary"}
        className="space-y-4"
      >
        <input type="hidden" name="requestId" value={requestId} />
        <input type="hidden" name="decision" value={decision} />

        {decision === "paid" ? (
          <>
            <Field
              label="Payment reference"
              required
              htmlFor="paymentReference"
              hint="The reference from the bank or blockchain transfer."
            >
              <Input
                id="paymentReference"
                name="paymentReference"
                value={paymentReference}
                onChange={(event) => setPaymentReference(event.target.value)}
                placeholder="e.g. TXN-88213-0042"
                required
              />
            </Field>
            <Alert tone="warning" title="This settles the funds">
              Marking a withdrawal as paid removes the reserved amount from the
              customer&apos;s balance. Only do this once the payout has actually
              been sent.
            </Alert>
          </>
        ) : null}

        {decision === "decline" ? (
          <Alert tone="info" title="The reserved amount will be returned">
            Declining releases the reserved principal and the fee back to the
            customer&apos;s available balance.
          </Alert>
        ) : null}

        <Field label="Note" htmlFor="withdrawalNote">
          <Textarea id="withdrawalNote" name="note" rows={3} />
        </Field>
      </AdminActionForm>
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
