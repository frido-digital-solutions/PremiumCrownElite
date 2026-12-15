import { assertCronSecret, cronOk } from "@/lib/cron/guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonError } from "@/lib/api";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Scheduled housekeeping.
 *
 * Removes rows that are no longer useful: expired console sessions, email log
 * entries older than the audit window, and notifications the customer has
 * already read long ago. Financial records are never touched.
 */
export async function GET(request: Request) {
  const denied = assertCronSecret(request);
  if (denied) return denied;

  const supabase = createAdminClient();
  const now = new Date();
  const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString();
  const oneYearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000).toISOString();

  try {
    const { error: sessionError } = await supabase
      .from("admin_sessions")
      .delete()
      .lt("expires_at", now.toISOString());

    if (sessionError) throw sessionError;

    const { error: emailError } = await supabase
      .from("email_logs")
      .delete()
      .lt("created_at", ninetyDaysAgo);

    if (emailError) throw emailError;

    const { error: notificationError } = await supabase
      .from("notifications")
      .delete()
      .lt("created_at", oneYearAgo)
      .not("read_at", "is", null);

    if (notificationError) throw notificationError;

    return cronOk({
      expiredSessionsCleared: true,
      emailLogRetentionDays: 90,
      notificationRetentionDays: 365,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "The housekeeping job failed.";
    console.error("[cron] maintenance failed:", message);
    return jsonError(message, 500);
  }
}
