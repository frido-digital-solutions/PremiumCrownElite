import { assertCronSecret, cronOk } from "@/lib/cron/guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonError } from "@/lib/api";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/**
 * Scheduled deposit session expiry.
 *
 * A deposit session is only valid inside the window published on the deposit
 * page. Once the window closes the request is marked as expired so it can no
 * longer be approved against a stale reference, and the customer sees an
 * accurate status in their dashboard.
 */
export async function GET(request: Request) {
  const denied = assertCronSecret(request);
  if (denied) return denied;

  const supabase = createAdminClient();
  const now = new Date().toISOString();

  // Capture the requests that are about to expire so only those are notified.
  const { data: expiring } = await supabase
    .from("deposit_requests")
    .select("id, reference, user_id")
    .in("status", ["pending", "under_review"])
    .not("expires_at", "is", null)
    .lt("expires_at", now)
    .limit(200);

  const { data, error } = await supabase.rpc("fn_expire_deposit_sessions");

  if (error) {
    console.error("[cron] deposit session expiry failed:", error.message);
    return jsonError(error.message, 500);
  }

  const expired = Number(data ?? 0);

  // Tell the customer whose session just closed.
  for (const request of expiring ?? []) {
    await supabase.from("notifications").insert({
      user_id: request.user_id,
      type: "deposit",
      title: `Deposit session ${request.reference} expired`,
      body:
        "The payment window for this deposit has closed. Submit a new deposit request to continue.",
      link: "/dashboard/deposit",
      meta: { reference: request.reference },
    });
  }

  return cronOk({ expired, notified: (expiring ?? []).length });
}
