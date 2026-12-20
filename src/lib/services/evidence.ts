import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

const SIGNED_URL_TTL_SECONDS = 60 * 60;

/**
 * Turn stored evidence paths into temporary signed URLs so administrators can
 * open the actual screenshots and documents in the console. Returns a map of
 * path -> signed URL; a failure never blocks the page.
 */
export async function signEvidencePaths(
  bucket: string,
  paths: string[],
): Promise<Record<string, string>> {
  const unique = [...new Set(paths.filter(Boolean))];
  if (!unique.length) return {};

  try {
    const supabase = createAdminClient();
    const { data } = await supabase.storage
      .from(bucket)
      .createSignedUrls(unique, SIGNED_URL_TTL_SECONDS);

    const links: Record<string, string> = {};
    for (const entry of data ?? []) {
      if (entry.path && entry.signedUrl) {
        links[entry.path] = entry.signedUrl;
      }
    }
    return links;
  } catch (error) {
    console.error("[evidence] signing failed:", error);
    return {};
  }
}
