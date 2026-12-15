import "server-only";

import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

let cached: SupabaseClient | null = null;

/**
 * Service-role Supabase client.
 *
 * BYPASSES Row Level Security — only ever use inside server-side code that
 * has already validated the caller (admin session + permission check, or a
 * verified Supabase JWT). Never import this into a client component.
 */
export function createAdminClient(): SupabaseClient {
  if (cached) return cached;

  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    throw new Error(
      "Supabase service role is not configured. Add SUPABASE_SERVICE_ROLE_KEY to .env.local",
    );
  }

  cached = createSupabaseClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  return cached;
}
