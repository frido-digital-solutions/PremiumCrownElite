import "server-only";

import { headers } from "next/headers";
import { env } from "@/lib/env";

/**
 * Resolves the public origin the customer is actually using.
 *
 * The configured `NEXT_PUBLIC_APP_URL` is only a fallback. A deployment can
 * have several hostnames at once — a Vercel preview URL, a custom domain, a
 * localhost port — and a link inside an email has to point at the one the
 * customer clicked. Every transactional link is therefore built from the host
 * of the request that produced it, so a password-reset link or a dashboard
 * link is never sent with a `localhost` origin.
 */
export async function requestOrigin(): Promise<string> {
  try {
    const headerList = await headers();
    const host = headerList.get("x-forwarded-host") ?? headerList.get("host");

    if (host) {
      const forwardedProto = headerList.get("x-forwarded-proto");
      const isLocal =
        host.startsWith("localhost") || host.startsWith("127.0.0.1");
      const protocol = forwardedProto ?? (isLocal ? "http" : "https");
      return `${protocol}://${host}`;
    }
  } catch {
    // Outside a request scope (cron route, scheduled task) there are no
    // headers to read, so the configured origin is used instead.
  }

  return env.appUrl;
}

/**
 * Builds an absolute platform URL for use inside an email.
 *
 * `appUrl("/dashboard")` returns the dashboard address on whichever origin
 * the current request came from.
 */
export async function appUrl(path = ""): Promise<string> {
  const origin = await requestOrigin();
  if (!path) return origin;
  return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
}
