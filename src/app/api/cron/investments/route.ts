import { assertCronSecret, cronOk } from "@/lib/cron/guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendTemplatedEmail } from "@/lib/email/send";
import { env } from "@/lib/env";
import { jsonError } from "@/lib/api";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Scheduled investment processing.
 *
 * Runs on the server — never in a browser tab. Investments whose term has
 * ended are matured, and settled when automatic settlement is enabled in the
 * platform settings. Maturity and settlement are deliberately separate steps:
 * maturing records the outcome, settling moves the money.
 */
export async function GET(request: Request) {
  const denied = assertCronSecret(request);
  if (denied) return denied;

  const supabase = createAdminClient();

  // Investments that are due before the job runs.
  const { data: due } = await supabase
    .from("investments")
    .select(
      "id, reference, user_id, amount, currency, plan_id, status, expected_maturity_date, plan:investment_plans(name)",
    )
    .eq("status", "active")
    .lte("expected_maturity_date", new Date().toISOString())
    .limit(200);

  const candidates = due ?? [];
  if (!candidates.length) {
    return cronOk({ processed: 0, matured: 0, settled: 0, notified: 0 });
  }

  const { data: result, error } = await supabase.rpc("fn_process_due_investments");

  if (error) {
    console.error("[cron] investment processing failed:", error.message);
    return jsonError(error.message, 500);
  }

  // Market-linked investments (stocks, ETFs, crypto, forex, commodities,
  // indices, bonds, real estate) mature and settle on their own schedule.
  await supabase.rpc("fn_process_due_market_investments");

  let matured = 0;
  let settled = 0;
  let notified = 0;

  for (const investment of candidates) {
    const { data: fresh } = await supabase
      .from("investments")
      .select(
        "id, reference, status, amount, currency, realized_return_amount, user_id, plan:investment_plans(name)",
      )
      .eq("id", investment.id)
      .maybeSingle();

    if (!fresh) continue;

    let status = fresh.status;

    // Maturity always credits the customer. If the investment was matured but
    // not settled (for example automatic settlement was switched off), settle
    // it now so the principal and return reach the available balance.
    if (status === "matured") {
      const { data: settledTx, error: settleError } = await supabase.rpc(
        "fn_settle_investment",
        { p_investment_id: investment.id, p_admin_id: null },
      );

      if (settleError) {
        console.error(
          `[cron] settlement failed for ${investment.id}:`,
          settleError.message,
        );
      } else {
        status = "completed";
      }
      void settledTx;
    }

    if (status === "matured") matured += 1;
    if (status === "completed") settled += 1;

    const templateKey =
      status === "completed"
        ? "investment_completed"
        : status === "matured"
          ? "investment_matured"
          : null;

    if (!templateKey) continue;

    const plan = fresh.plan as unknown as { name?: string } | null;
    const planName = plan?.name ?? "your investment";

    const { data: profile } = await supabase
      .from("profiles")
      .select("email, first_name")
      .eq("id", fresh.user_id)
      .maybeSingle();

    if (!profile?.email) continue;

    await sendTemplatedEmail({
      key: templateKey,
      to: profile.email,
      userId: fresh.user_id,
      vars: {
        reference: fresh.reference,
        amount: Number(fresh.amount).toLocaleString("en-US"),
        return: Number(fresh.realized_return_amount ?? 0).toLocaleString("en-US"),
        currency: fresh.currency,
        date: new Date().toLocaleString("en-US"),
        plan_name: planName,
        maturity: new Date().toLocaleDateString("en-US"),
        investment_link: `${env.appUrl}/dashboard/investments/${fresh.id}`,
        transactions_link: `${env.appUrl}/dashboard/transactions`,
        first_name: profile.first_name ?? "there",
      },
    });

    notified += 1;
  }

  return cronOk({
    processed: Number(result ?? 0),
    matured,
    settled,
    notified,
  });
}
