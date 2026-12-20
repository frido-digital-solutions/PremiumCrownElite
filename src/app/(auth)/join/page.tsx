import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthModeToggle } from "@/components/auth/auth-mode-toggle";
import { JoinForm } from "@/components/auth/join-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Join with a referral code",
  description:
    "Premium Crown Elite is invitation only. Verify your referral code and account ID to open your registration form.",
};

export default function JoinPage() {
  return (
    <>
      <AuthModeToggle />
      <Suspense fallback={null}>
        <JoinForm />
      </Suspense>
    </>
  );
}
