import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Record an administrator action in the activity log.
 * Failures here never break the action being logged.
 */
export async function fn_logActivity({
  adminId,
  action,
  entityType,
  entityId,
  description,
  meta,
}: {
  adminId: string | null;
  action: string;
  entityType?: string | null;
  entityId?: string | null;
  description?: string | null;
  meta?: Record<string, unknown>;
}) {
  try {
    const supabase = createAdminClient();

    let adminEmail: string | null = null;
    if (adminId) {
      const { data } = await supabase
        .from("admin_users")
        .select("email")
        .eq("id", adminId)
        .maybeSingle();
      adminEmail = data?.email ?? null;
    }

    await supabase.from("activity_logs").insert({
      admin_id: adminId,
      admin_email: adminEmail,
      action,
      entity_type: entityType ?? null,
      entity_id: entityId ?? null,
      description: description ?? null,
      meta: meta ?? {},
    });
  } catch (error) {
    console.error("[audit] failed to record activity:", error);
  }
}
