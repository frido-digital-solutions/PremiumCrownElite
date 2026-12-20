import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  DepositWizard,
  type WizardCurrency,
} from "@/components/dashboard/deposit-wizard";
import { Alert } from "@/components/ui/alert";
import { getSessionProfile } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSetting } from "@/lib/services/settings";
import { hasTransactionPin } from "@/lib/services/transaction-pin";
import type {
  BankAccount,
  CryptoNetwork,
  CryptoPaymentSession,
} from "@/lib/types";

export const metadata: Metadata = {
  title: "Deposit",
  description: "Fund your account by bank transfer or cryptocurrency.",
};

export default async function DepositPage({
  searchParams,
}: {
  searchParams: Promise<{ method?: string; session?: string }>;
}) {
  const { user, profile } = await getSessionProfile();
  if (!user) return null;

  const params = await searchParams;
  const supabase = createAdminClient();

  const [banksRes, networksRes, currencyRes, minAmount, maxAmount, hasPin] =
    await Promise.all([
      supabase
        .from("bank_accounts")
        .select("*")
        .eq("is_active", true)
        .order("display_order"),
      // A network without a published receiving address is never offered to a
      // customer, so an empty address can never be shown or copied.
      supabase
        .from("crypto_networks")
        .select("*")
        .eq("is_active", true)
        .order("display_order"),
      supabase
        .from("currencies")
        .select("code, name, symbol, decimals, rate_to_base, is_base")
        .eq("is_active", true)
        .order("display_order"),
      getSetting<number>("deposit_min_amount", 10),
      getSetting<number>("deposit_max_amount", 1_000_000),
      hasTransactionPin(user.id),
    ]);

  const bankAccounts = (banksRes.data ?? []) as BankAccount[];
  const cryptoNetworks = (
    (networksRes.data ?? []) as CryptoNetwork[]
  ).filter((network) => network.wallet_address?.trim());
  const currencies = (currencyRes.data ?? []) as WizardCurrency[];

  // An open payment session is kept in the address bar, so a customer who
  // refreshes the page comes back to the same address and the same countdown.
  let session: CryptoPaymentSession | null = null;
  if (params.session) {
    const { data: request } = await supabase
      .from("deposit_requests")
      .select("*")
      .eq("id", params.session)
      .eq("user_id", user.id)
      .eq("method_type", "crypto")
      .eq("status", "pending")
      .maybeSingle();

    // A payment window that has already passed is closed for good, so it
    // can never be resumed.
    const windowPassed =
      request?.expires_at &&
      !String(request.payment_reference ?? "").trim() &&
      new Date(request.expires_at).getTime() <= Date.now();
    if (request && windowPassed) {
      await supabase
        .from("deposit_requests")
        .update({ status: "expired", updated_at: new Date().toISOString() })
        .eq("id", request.id)
        .eq("status", "pending");
    }

    if (
      request &&
      !windowPassed &&
      request.crypto_network_id &&
      !String(request.payment_reference ?? "").trim()
    ) {
      const { data: network } = await supabase
        .from("crypto_networks")
        .select("*")
        .eq("id", request.crypto_network_id)
        .maybeSingle();

      const walletAddress = String(network?.wallet_address ?? "").trim();
      if (network && walletAddress) {
        session = {
          id: request.id,
          reference: request.reference,
          amount: Number(request.amount),
          currency: request.currency,
          asset: network.asset,
          network: network.network,
          walletAddress,
          expiresAt: request.expires_at ?? new Date().toISOString(),
          confirmations: network.confirmations ?? 1,
          instructions: network.instructions ?? null,
          minAmount: Number(network.min_amount ?? 10),
          maxAmount: Number(network.max_amount ?? 1_000_000),
          logoUrl: network.logo_url ?? null,
          brandColor: network.brand_color ?? null,
        };
      }
    }
  }

  // One deposit at a time. A pending deposit is shown clearly and blocks a
  // second deposit until it is approved, declined or expired.
  const { data: pendingRows } = await supabase
    .from("deposit_requests")
    .select(
      "id, reference, amount, currency, method_type, status, created_at, expires_at, payment_reference",
    )
    .eq("user_id", user.id)
    .in("status", ["pending", "under_review", "info_requested"])
    .order("created_at", { ascending: false })
    .limit(5);

  const pendingDeposit =
    (pendingRows ?? []).find((row) => row.id !== session?.id) ?? null;
  const canResume = Boolean(
    pendingDeposit &&
      pendingDeposit.method_type === "crypto" &&
      pendingDeposit.status === "pending" &&
      !String(pendingDeposit.payment_reference ?? "").trim() &&
      (!pendingDeposit.expires_at ||
        new Date(pendingDeposit.expires_at).getTime() > Date.now()),
  );

  if (pendingDeposit && !session) {
    return (
      <>
        <PageHeader
          eyebrow="Deposit"
          title="Fund your account"
          description="Choose a rail, send the funds independently, then submit your request. Your balance is credited once the payment has been verified."
        />

        <div className="max-w-xl rounded-card border border-line bg-surface p-5 shadow-card sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                Pending deposit
              </p>
              <h2 className="mt-1 text-[17px] font-semibold tracking-tight text-body">
                You already have a deposit in progress
              </h2>
            </div>
            <StatusBadge status={pendingDeposit.status} />
          </div>

          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            Finish or wait for this deposit before you start another one. You
            can start a new deposit once this one is approved, declined or
            expired.
          </p>

          <dl className="mt-4 grid gap-x-6 gap-y-3 rounded-xl bg-surface-2 p-4 sm:grid-cols-2">
            <div>
              <dt className="text-[11.5px] uppercase tracking-[0.05em] text-muted">
                Reference
              </dt>
              <dd className="mt-0.5 text-[13px] font-medium text-body tabular">
                {pendingDeposit.reference}
              </dd>
            </div>
            <div>
              <dt className="text-[11.5px] uppercase tracking-[0.05em] text-muted">
                Amount
              </dt>
              <dd className="mt-0.5 text-[13px] font-semibold text-body tabular">
                {formatCurrency(Number(pendingDeposit.amount), pendingDeposit.currency)}
              </dd>
            </div>
            <div>
              <dt className="text-[11.5px] uppercase tracking-[0.05em] text-muted">
                Method
              </dt>
              <dd className="mt-0.5 text-[13px] font-medium text-body">
                {pendingDeposit.method_type === "crypto"
                  ? "Cryptocurrency"
                  : "Bank transfer"}
              </dd>
            </div>
            <div>
              <dt className="text-[11.5px] uppercase tracking-[0.05em] text-muted">
                Submitted
              </dt>
              <dd className="mt-0.5 text-[13px] font-medium text-body">
                {formatDate(pendingDeposit.created_at)}
              </dd>
            </div>
          </dl>

          <div className="mt-5 flex flex-wrap gap-2">
            {canResume ? (
              <Link
                href={`/dashboard/deposit?method=crypto&session=${pendingDeposit.id}`}
                className="inline-flex h-10 items-center justify-center rounded-lg bg-brand px-4 text-[13px] font-semibold text-ink transition-colors hover:bg-brand-strong"
              >
                Resume deposit
              </Link>
            ) : null}
            <Link
              href="/dashboard/transactions"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-line bg-surface px-4 text-[13px] font-semibold text-body transition-colors hover:bg-surface-2"
            >
              View transactions
            </Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Deposit"
        title="Fund your account"
        description="Choose a rail, send the funds independently, then submit your request. Your balance is credited once the payment has been verified."
      />

      <Alert tone="info" className="mb-6" title="How a deposit works">
        You make the transfer yourself using the details we publish. We never
        ask you to send money to an address we have not shown you here, and we
        never credit a balance from a screenshot alone.
      </Alert>

      <DepositWizard
        bankAccounts={bankAccounts}
        cryptoNetworks={cryptoNetworks}
        currencies={currencies}
        customer={{
          firstName: profile?.first_name ?? "",
          lastName: profile?.last_name ?? "",
          email: profile?.email ?? user.email ?? "",
          accountNumber: profile?.account_number ?? "",
        }}
        initialSession={session}
        minAmount={Number(minAmount)}
        maxAmount={Number(maxAmount)}
        hasPin={hasPin}
        initialRail={params.method === "crypto" ? "crypto" : "bank"}
      />
    </>
  );
}
