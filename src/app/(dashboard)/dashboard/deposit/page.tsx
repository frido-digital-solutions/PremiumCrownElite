import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
import { DepositForm } from "@/components/dashboard/deposit-form";
import { Alert } from "@/components/ui/alert";
import { getSessionProfile } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSetting } from "@/lib/services/settings";
import type {
  BankAccount,
  CryptoNetwork,
  DepositMethod,
  GiftCardBrand,
} from "@/lib/types";

export const metadata: Metadata = {
  title: "Deposit",
  description: "Fund your account by bank transfer or cryptocurrency.",
};

export default async function DepositPage() {
  const { user } = await getSessionProfile();
  if (!user) return null;

  const supabase = createAdminClient();

  const [methodsRes, banksRes, networksRes, brandsRes, minAmount, maxAmount] =
    await Promise.all([
      supabase
        .from("deposit_methods")
        .select("*")
        .eq("is_active", true)
        .order("display_order"),
      supabase
        .from("bank_accounts")
        .select("*")
        .eq("is_active", true)
        .order("display_order"),
      supabase
        .from("crypto_networks")
        .select("*")
        .eq("is_active", true)
        .order("display_order"),
      supabase
        .from("gift_card_brands")
        .select("*")
        .eq("is_active", true)
        .order("display_order"),
      getSetting<number>("deposit_min_amount", 10),
      getSetting<number>("deposit_max_amount", 1_000_000),
    ]);

  const depositMethods = (methodsRes.data ?? []) as DepositMethod[];
  const bankAccounts = (banksRes.data ?? []) as BankAccount[];
  const cryptoNetworks = (networksRes.data ?? []) as CryptoNetwork[];
  const brands = (brandsRes.data ?? []) as GiftCardBrand[];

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

      <DepositForm
        depositMethods={depositMethods}
        bankAccounts={bankAccounts}
        cryptoNetworks={cryptoNetworks}
        brands={brands}
        minAmount={Number(minAmount)}
        maxAmount={Number(maxAmount)}
      />
    </>
  );
}
