import "server-only";

import { NextResponse } from "next/server";
import { getUser, getSessionProfile } from "@/lib/supabase/server";
import { AdminAuthError, requireAdmin } from "@/lib/services/admin-session";
import type { FieldErrors } from "@/lib/validation/schemas";

/* -------------------------------------------------------------------------- */
/* Route handler helpers                                                       */
/* -------------------------------------------------------------------------- */

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function jsonError(
  message: string,
  status = 400,
  fieldErrors?: FieldErrors,
) {
  return NextResponse.json(
    { success: false, error: message, fieldErrors },
    { status },
  );
}

/**
 * Wrap a route handler so unexpected failures become a clean JSON error
 * instead of an unhandled exception.
 */
export function withRouteHandler<TContext = unknown>(
  handler: (request: Request, context?: TContext) => Promise<Response>,
) {
  return async (request: Request, context?: TContext): Promise<Response> => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (isRedirectError(error)) throw error;
      if (error instanceof AdminAuthError) {
        return jsonError(error.message, 403);
      }

      const message =
        error instanceof Error ? error.message : "Something went wrong";
      console.error("[api] unhandled error:", error);
      return jsonError(message, 500);
    }
  };
}

/**
 * Require a signed-in customer for a route handler.
 * Returns the user id, or throws a 401-shaped error.
 */
export async function requireUserId(): Promise<string> {
  const user = await getUser();
  if (!user) {
    throw new HttpError(401, "You need to sign in to continue.");
  }
  return user.id;
}

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

/* -------------------------------------------------------------------------- */
/* Server action helpers                                                       */
/* -------------------------------------------------------------------------- */

export type ActionResult<T = unknown> =
  | { success: true; data?: T; message: string }
  | { success: false; error: string; fieldErrors?: FieldErrors };

export function actionOk<T>(message: string, data?: T): ActionResult<T> {
  return { success: true, message, data };
}

export function actionFail(
  error: string,
  fieldErrors?: FieldErrors,
): ActionResult<never> {
  return { success: false, error, fieldErrors };
}

/**
 * Next.js signals a redirect by throwing an error whose digest begins with
 * NEXT_REDIRECT. The framework has to see that error, so it must never be
 * turned into a failed result — otherwise the customer is left on the page
 * they started from with an unexplained message instead of being taken to
 * the page they asked for.
 */
export function isRedirectError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const digest = (error as { digest?: unknown }).digest;
  return typeof digest === "string" && digest.startsWith("NEXT_REDIRECT");
}

/**
 * Run a server action body, converting thrown errors into a failed result.
 */
export async function runAction<T>(
  body: () => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  try {
    return await body();
  } catch (error) {
    if (isRedirectError(error)) throw error;
    if (error instanceof HttpError) {
      return actionFail(error.message);
    }
    const message =
      error instanceof Error ? error.message : "Something went wrong";
    console.error("[action] unhandled error:", error);
    return actionFail(message);
  }
}

/** Convenience wrapper that also resolves the signed-in customer. */
export async function requireCustomer() {
  const { user, profile } = await getSessionProfile();
  if (!user) {
    throw new HttpError(401, "You need to sign in to continue.");
  }
  return { user, profile };
}

export { requireAdmin };
