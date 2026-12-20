import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { sendTemplatedEmail } from "@/lib/email/send";
import { env } from "@/lib/env";

/**
 * Matures and settles any due investment for one customer.
 *
 * The scheduled job does the same work for every customer, but it runs once a
 * day. This makes the credit happen as soon as the customer opens their
 * account after maturity, with no wait for manual settlement.
 */
export async function settleDueInvestmentsForUser(userId: string) {
  const supabase = createAdminClient();
  const now = new Date().toISOString();

  const { data: activeDue } = await supabase
    .from("investments")
    .select("id, asset_id")
    .eq("user_id", userId)
    .eq("status", "active")
    .lte("expected_maturity_date", now)
    .limit(20);

  for (const row of activeDue ?? []) {
    const rpc = row.asset_id
      ? "fn_mature_market_investment"
      : "fn_mature_investment";
    const { error } = await supabase.rpc(rpc, {
      p_investment_id: row.id,
      p_admin_id: null,
    });
    if (error) {
      console.error(`[investments] maturity failed for ${row.id}:`, error.message);
    }
  }

  const { data: matured } = await supabase
    .from("investments")
    .select(
      "id, reference, amount, currency, realized_return_amount, plan:investment_plans(name)",
    )
    .eq("user_id", userId)
    .eq("status", "matured")
    .limit(20);

  if (!matured?.length) return;

  const { data: profile } = await supabase
    .from("profiles")
    .select("email, first_name")
    .eq("id", userId)
    .maybeSingle();

  for (const inv of matured) {
    const { error } = await supabase.rpc("fn_settle_investment", {
      p_investment_id: inv.id,
      p_admin_id: null,
    });

    if (error) {
      console.error(`[investments] settlement failed for ${inv.id}:`, error.message);
      continue;
    }

    if (!profile?.email) continue;

    const plan = inv.plan as unknown as { name?: string } | null;
    const planName = plan?.name ?? "your investment";

    await sendTemplatedEmail({
      key: "investment_completed",
      to: profile.email,
      userId,
      vars: {
        reference: inv.reference,
        amount: Number(inv.amount).toLocaleString("en-US"),
        return: Number(inv.realized_return_amount ?? 0).toLocaleString("en-US"),
        currency: inv.currency,
        date: new Date().toLocaleString("en-US"),
        plan_name: planName,
        maturity: new Date().toLocaleDateString("en-US"),
        investment_link: `${env.appUrl}/dashboard/investments/${inv.id}`,
        transactions_link: `${env.appUrl}/dashboard/transactions`,
        first_name: profile.first_name ?? "there",
      },
    });
  }
}
