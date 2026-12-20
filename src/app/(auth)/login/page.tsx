import type { Metadata } from "next";
import { AuthModeToggle } from "@/components/auth/auth-mode-toggle";
import { LoginForm } from "@/components/auth/login-form";
import { getCompanyIdentity } from "@/lib/services/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Premium Crown Elite account.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string }>;
}) {
  const params = await searchParams;

  // The sign-in form must render even if platform settings are unavailable;
  // the help button then opens the contact page instead of an email link.
  let supportEmail = "";
  try {
    const identity = await getCompanyIdentity();
    supportEmail = identity.email;
  } catch {
    supportEmail = "";
  }

  return (
    <>
      <AuthModeToggle />
      <LoginForm
        passwordReset={params.reset === "success"}
        supportEmail={supportEmail}
      />
    </>
  );
}
