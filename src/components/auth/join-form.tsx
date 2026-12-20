"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, ShieldCheck } from "lucide-react";
import { validateInvitationAction } from "@/app/actions/auth";
import { ActionFeedback, FieldErrorText } from "@/components/auth/form-parts";
import { RegisterForm } from "@/components/auth/register-form";
import { BrandLoader } from "@/components/brand/brand-loader";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import type { ActionResult } from "@/lib/api";
import type { VerifiedInvitation } from "@/lib/referral";

/**
 * Step one of the invitation flow: verify the referral code and account ID
 * pair from the invitation email. When the pair is valid, the existing
 * registration form opens with the invited details locked in.
 *
 * The same form is used by the button in the invitation email: the link opens
 * `/join?code=...&account=...`, which verifies automatically on load.
 */
export function JoinForm() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const queryCode = searchParams.get("code") ?? "";
  const queryAccount = searchParams.get("account") ?? "";

  const [code, setCode] = useState(queryCode.toUpperCase());
  const [accountId, setAccountId] = useState(queryAccount.toUpperCase());
  const [state, setState] = useState<ActionResult<VerifiedInvitation> | null>(
    null,
  );
  const [invitation, setInvitation] = useState<VerifiedInvitation | null>(null);
  const [verifying, setVerifying] = useState(false);
  const autoRan = useRef(false);

  const verify = useCallback(async (nextCode: string, nextAccount: string) => {
    setVerifying(true);
    setState(null);

    const formData = new FormData();
    formData.set("code", nextCode);
    formData.set("accountId", nextAccount);

    const result = await validateInvitationAction(null, formData);
    setVerifying(false);

    if (result.success && result.data) {
      setInvitation(result.data);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setState(result);
  }, []);

  // A link from the invitation email carries both values. Verify them as soon
  // as the page opens so the customer lands straight on their registration.
  useEffect(() => {
    if (autoRan.current) return;
    if (!queryCode || !queryAccount) return;
    autoRan.current = true;
    void verify(queryCode, queryAccount);
  }, [queryCode, queryAccount, verify]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (verifying) return;
    void verify(code, accountId);
  };

  const useAnotherInvitation = () => {
    setInvitation(null);
    setState(null);
    setCode("");
    setAccountId("");
    router.replace("/join");
  };

  if (invitation) {
    return (
      <RegisterForm
        invitation={invitation}
        onChangeInvitation={useAnotherInvitation}
      />
    );
  }

  const errors = state?.success === false ? state.fieldErrors : undefined;

  return (
    <div>
      {verifying ? (
        <BrandLoader
          title="Verifying your invitation"
          message="We are checking your referral code and account ID against our private invitation list."
          steps={[
            "Checking your referral code",
            "Confirming your account ID",
            "Preparing your registration form",
          ]}
        />
      ) : null}

      <div className="mb-7">
        <p className="mb-3 inline-flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-gold-deep">
          <span className="size-1.5 rotate-45 bg-gold" aria-hidden />
          Invitation only
        </p>
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-body">
          Join with a referral code
        </h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
          Premium Crown Elite is open by invitation only. Enter the referral
          code and account ID from your invitation email. We will verify them
          and open your registration form.
        </p>
      </div>

      <ActionFeedback state={state} />

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Field
          label="Referral code"
          required
          htmlFor="code"
          hint="Shown in your invitation email, for example PCE-XXXX-XXXX."
        >
          <Input
            id="code"
            name="code"
            value={code}
            onChange={(event) => setCode(event.target.value.toUpperCase())}
            placeholder="PCE-XXXX-XXXX"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            leading={<KeyRound className="size-4" aria-hidden />}
            className="font-mono tracking-[0.06em] uppercase"
            invalid={Boolean(errors?.code?.[0])}
            required
          />
          <FieldErrorText errors={errors} name="code" />
        </Field>

        <Field
          label="Account ID"
          required
          htmlFor="accountId"
          hint="Paired with your referral code, for example PCE-AC-XXXX-XXXX."
        >
          <Input
            id="accountId"
            name="accountId"
            value={accountId}
            onChange={(event) => setAccountId(event.target.value.toUpperCase())}
            placeholder="PCE-AC-XXXX-XXXX"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            leading={<ShieldCheck className="size-4" aria-hidden />}
            className="font-mono tracking-[0.06em] uppercase"
            invalid={Boolean(errors?.accountId?.[0])}
            required
          />
          <FieldErrorText errors={errors} name="accountId" />
        </Field>

        <Button
          type="submit"
          loading={verifying}
          fullWidth
          className="mt-1"
        >
          {verifying ? "Verifying…" : "Verify invitation and continue"}
        </Button>
      </form>

      <div className="mt-6 rounded-card border border-line bg-surface-2 p-4">
        <p className="text-[13px] font-semibold text-body">
          Where do I find these details?
        </p>
        <ul className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-muted">
          <li className="flex gap-2">
            <span className="mt-1.5 size-1.5 shrink-0 rotate-45 bg-gold" aria-hidden />
            Both values are in the invitation email sent to you by Premium Crown
            Elite.
          </li>
          <li className="flex gap-2">
            <span className="mt-1.5 size-1.5 shrink-0 rotate-45 bg-gold" aria-hidden />
            Each invitation works once and is tied to the invited email address.
          </li>
          <li className="flex gap-2">
            <span className="mt-1.5 size-1.5 shrink-0 rotate-45 bg-gold" aria-hidden />
            You can also open your invitation email and select its registration
            button to come straight to this step.
          </li>
        </ul>
        <p className="mt-3 text-[12.5px] text-muted">
          Lost your details or need a new invitation?{" "}
          <Link
            href="/contact"
            className="font-semibold text-gold-deep transition-colors hover:text-gold"
          >
            Contact our client desk
          </Link>
          .
        </p>
      </div>

      <p className="mt-6 text-center text-[13px] text-muted">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-brand hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
