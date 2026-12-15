"use client";

import { useActionState } from "react";
import { AlertTriangle, CheckCircle2, ExternalLink, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Field, Input } from "@/components/ui/input";
import { ActionFeedback, SubmitButton } from "@/components/auth/form-parts";
import { verifyCryptoDepositAction } from "@/app/actions/crypto";

export function CryptoVerification({
  requestId,
  txHash: initialTxHash,
  walletAddress,
  asset,
  network,
  requiredConfirmations,
}: {
  requestId: string;
  txHash: string | null;
  walletAddress: string | null;
  asset: string | null;
  network: string | null;
  requiredConfirmations: number;
}) {
  const [state, formAction] = useActionState(
    verifyCryptoDepositAction,
    null,
  );

  const outcome = state?.success ? state.data : null;

  return (
    <div className="rounded-xl border border-line p-4">
      <div className="flex items-start gap-2.5">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-strong" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-semibold text-body">
            Blockchain verification
          </p>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">
            {asset && network ? (
              <>
                {asset} on {network}. The transfer is checked against the
                receiving address configured for this network
                {walletAddress ? (
                  <>
                    {" "}
                    <span className="font-mono">{walletAddress.slice(0, 8)}…{walletAddress.slice(-6)}</span>
                  </>
                ) : null}
                . {requiredConfirmations} confirmation
                {requiredConfirmations === 1 ? " is" : "s are"} required before
                crediting.
              </>
            ) : (
              "The receiving address for this network is not configured."
            )}
          </p>
        </div>
      </div>

      <form action={formAction} className="mt-3 space-y-3" noValidate>
        <ActionFeedback state={state} />

        <input type="hidden" name="requestId" value={requestId} />

        <Field
          label="Transaction hash"
          htmlFor="cryptoTxHash"
          required
          hint="The hash returned by the customer's wallet or exchange."
        >
          <Input
            id="cryptoTxHash"
            name="txHash"
            defaultValue={initialTxHash ?? ""}
            placeholder="0x… or the base58 hash"
            className="font-mono text-[12px]"
            required
          />
        </Field>

        <SubmitButton pendingLabel="Checking the network…" fullWidth={false}>
          Check the blockchain
        </SubmitButton>
      </form>

      {outcome ? (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              tone={
                outcome.status === "verified"
                  ? "positive"
                  : outcome.status === "pending"
                    ? "warning"
                    : "negative"
              }
            >
              {outcome.status === "verified"
                ? "Verified on-chain"
                : outcome.status === "pending"
                  ? "Not yet confirmed"
                  : "Verification failed"}
            </Badge>
            <span className="text-[11.5px] text-muted">
              via {outcome.provider}
            </span>
          </div>

          <dl className="grid gap-x-6 gap-y-2 rounded-lg bg-surface-2 p-3 sm:grid-cols-2">
            {[
              {
                label: "Amount received",
                value:
                  outcome.receivedAmount !== null
                    ? `${outcome.receivedAmount} ${outcome.asset ?? ""}`.trim()
                    : "—",
              },
              {
                label: "Confirmations",
                value:
                  outcome.confirmations !== null
                    ? `${outcome.confirmations} / ${requiredConfirmations}`
                    : "—",
              },
              {
                label: "Recipient",
                value: outcome.recipient ?? "—",
              },
              { label: "Sender", value: outcome.sender ?? "—"},
            ].map((row) => (
              <div key={row.label} className="min-w-0">
                <dt className="text-[11px] uppercase tracking-[0.05em] text-muted">
                  {row.label}
                </dt>
                <dd className="mt-0.5 truncate font-mono text-[12px] text-body">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>

          {outcome.explorerUrl ? (
            <a
              href={outcome.explorerUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-brand hover:text-brand-strong"
            >
              Open the transaction on the explorer
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
          ) : null}

          {outcome.status === "verified" ? (
            <Alert tone="success" title="The network confirms this transfer">
              The amount recorded above is what the chain reports was received.
              Confirm it against the requested amount below, then approve the
              deposit to credit the customer.
            </Alert>
          ) : outcome.status === "pending" ? (
            <Alert tone="warning" title="Not settled yet">
              <span className="flex items-start gap-1.5">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                <span>
                  The transfer has not reached the required number of
                  confirmations. Check again shortly, or approve manually only if
                  you have verified the payment yourself on the explorer.
                </span>
              </span>
            </Alert>
          ) : (
            <Alert tone="danger" title="This deposit does not match">
              The network did not confirm a transfer to the configured address.
              Do not credit the customer. Ask them for the correct hash, or
              decline the request.
            </Alert>
          )}

          <p className="flex items-start gap-1.5 text-[11.5px] leading-relaxed text-muted">
            <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            <span>
              The check above records what the blockchain reported. The amount
              credited is always the one you confirm in the approval form, and
              an uploaded screenshot on its own is never accepted as proof.
            </span>
          </p>
        </div>
      ) : null}
    </div>
  );
}
