import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

/**
 * Session refresh for every request.
 *
 * Next.js 16 renamed the `middleware` convention to `proxy`. The function keeps
 * the same responsibility: refresh the Supabase session cookie so the
 * signed-in state never goes stale, and redirect unauthenticated visitors away
 * from the customer application.
 */
export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Run the session refresh on every route except static assets and image
     * optimisation, so the Supabase session never goes stale.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff2?)$).*)",
  ],
};
