import "server-only";

import { NextResponse } from "next/server";
import { env } from "@/lib/env";

/**
 * Guard for the scheduled jobs.
 *
 * Vercel Cron sends `Authorization: Bearer <CRON_SECRET>`. The same secret can
 * be used to trigger a job manually from a terminal:
 *
 *   curl -H "Authorization: Bearer $CRON_SECRET" \
 *        http://localhost:3000/api/cron/investments
 */
export function assertCronSecret(request: Request): NextResponse | null {
  const secret = env.cronSecret;

  if (!secret) {
    return NextResponse.json(
      {
        success: false,
        error:
          "CRON_SECRET is not configured. Set it in .env.local before running scheduled jobs.",
      },
      { status: 503 },
    );
  }

  const header = request.headers.get("authorization") ?? "";
  const provided = header.startsWith("Bearer ")
    ? header.slice(7).trim()
    : request.headers.get("x-cron-secret")?.trim() ?? "";

  if (provided !== secret) {
    return NextResponse.json(
      { success: false, error: "Invalid credentials." },
      { status: 401 },
    );
  }

  return null;
}

export function cronOk(payload: Record<string, unknown>) {
  return NextResponse.json({ success: true, ...payload });
}
