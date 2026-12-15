import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Handles the links the platform emails to the customer.
 *
 * Premium Crown Elite never uses Supabase's own email templates: the
 * platform mints the token, delivers the link through Brevo and lands the
 * customer here. Supports the `?code=` (PKCE) and `?token_hash=&type=`
 * flows.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = searchParams.get("next") ?? "/dashboard";
  const errorDescription = searchParams.get("error_description");

  if (errorDescription) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(errorDescription)}`,
    );
  }

  // Password recovery never establishes a session here — the customer lands
  // on the platform's own reset page and sets a new password there.
  if (tokenHash && type === "recovery") {
    return NextResponse.redirect(
      `${origin}/reset-password?token_hash=${encodeURIComponent(tokenHash)}`,
    );
  }

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const safeNext = next.startsWith("/") ? next : "/dashboard";
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
  }

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type: type as "email" | "recovery" | "signup" | "invite" | "magiclink",
      token_hash: tokenHash,
    });
    if (!error) {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;

      // A customer who has not finished the account setup questionnaire is
      // sent to the wizard; everyone else continues to their dashboard.
      if (userId) {
        const admin = createAdminClient();
        const { data: profile } = await admin
          .from("profiles")
          .select("onboarding_completed_at")
          .eq("id", userId)
          .maybeSingle();

        if (!profile?.onboarding_completed_at) {
          return NextResponse.redirect(`${origin}/onboarding`);
        }
      }

      const safeNext = next.startsWith("/") ? next : "/dashboard";
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
  }

  return NextResponse.redirect(
    `${origin}/login?error=${encodeURIComponent(
      "That link is invalid or has expired. Please request a new one.",
    )}`,
  );
}
