import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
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

    if (request && !windowPassed && request.crypto_network_id) {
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
