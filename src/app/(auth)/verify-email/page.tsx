import type { Metadata } from "next";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { buttonStyles } from "@/components/ui/button-styles";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Verify your email",
  description: "Confirm your email address to activate your Premium Crown Elite account.",
};

export default function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string }>;
}) {
  return (
    <div className="text-center">
      <span className="mx-auto mb-5 flex size-12 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
        <MailCheck className="size-6" aria-hidden />
      </span>

      <h1 className="text-[24px] font-semibold tracking-tight text-body">
        Verify your email address
      </h1>

      <p className="mx-auto mt-2.5 max-w-sm text-[13.5px] leading-relaxed text-muted">
        We have sent a confirmation link to your email address. Open it to
        activate your account, then sign in to complete your profile.
      </p>

      <Card className="mt-7 text-left">
        <CardContent className="space-y-2.5 text-[13px] leading-relaxed text-muted">
          <p className="font-medium text-body">Can&apos;t find the email?</p>
          <ul className="list-disc space-y-1.5 pl-4">
            <li>Check your spam or junk folder.</li>
            <li>Confirm you entered the same address you registered with.</li>
            <li>
              Request a new link from the sign-in page — it only takes a moment.
            </li>
          </ul>
        </CardContent>
      </Card>

      <div className="mt-7 flex flex-col items-center gap-2.5">
        <Link href="/login" className={buttonStyles({ variant: "primary" })}>
          Back to sign in
        </Link>
        <Link
          href="/"
          className="text-[13px] font-medium text-muted transition-colors hover:text-body"
        >
          Return to the homepage
        </Link>
      </div>
    </div>
  );
}
