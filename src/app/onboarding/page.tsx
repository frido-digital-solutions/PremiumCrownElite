import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Complete your account setup",
  description:
    "Finish setting up your Premium Crown Elite account so we can tailor your investment mandate.",
};

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/onboarding");

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select(
      "first_name, phone, country, date_of_birth, employment_status, employer_name, occupation, industry, annual_income_band, net_worth_band, liquid_net_worth_band, source_of_funds, investment_objective, risk_tolerance, investment_horizon, investing_experience, intended_investment_band, referral_source, referral_detail, marketing_opt_in, onboarding_step, onboarding_updated_at, onboarding_completed_at",
    )
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.onboarding_completed_at) redirect("/dashboard");

  // A customer who has already answered part of the questionnaire picks up
  // where they left off rather than starting again.
  const savedStep = profile?.onboarding_updated_at
    ? Math.min((profile.onboarding_step ?? 0) + 1, 5)
    : 0;

  return (
    <OnboardingWizard
      firstName={profile?.first_name ?? ""}
      initialStep={savedStep}
      initial={{
        phone: profile?.phone ?? "",
        country: profile?.country ?? "",
        dateOfBirth: profile?.date_of_birth ?? "",
        employmentStatus: profile?.employment_status ?? "",
        employerName: profile?.employer_name ?? "",
        occupation: profile?.occupation ?? "",
        industry: profile?.industry ?? "",
        annualIncomeBand: profile?.annual_income_band ?? "",
        netWorthBand: profile?.net_worth_band ?? "",
        liquidNetWorthBand: profile?.liquid_net_worth_band ?? "",
        sourceOfFunds: profile?.source_of_funds ?? [],
        investmentObjective: profile?.investment_objective ?? "",
        riskTolerance: profile?.risk_tolerance ?? "",
        investmentHorizon: profile?.investment_horizon ?? "",
        investingExperience: profile?.investing_experience ?? "",
        intendedInvestmentBand: profile?.intended_investment_band ?? "",
        referralSource: profile?.referral_source ?? "",
        referralDetail: profile?.referral_detail ?? "",
        marketingOptIn: profile?.marketing_opt_in ?? false,
      }}
    />
  );
}
