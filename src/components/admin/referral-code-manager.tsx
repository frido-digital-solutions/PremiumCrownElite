"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  CheckCircle2,
  KeyRound,
  Plus,
  Send,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/input";
import { CopyRow } from "@/components/dashboard/copy-row";
import {
  generateReferralInvitationAction,
  resendReferralInvitationAction,
  revokeReferralInvitationAction,
} from "@/app/actions/referral-codes";
import { formatDateTime, formatRelative } from "@/lib/utils";
import type {
  AdminReferralInvitation,
  GeneratedInvitation,
} from "@/lib/referral";

type Notice = { tone: "success" | "error"; text: string };

function statusOf(invitation: AdminReferralInvitation) {
  if (invitation.usedAt) return { tone: "muted" as const, label: "Used" };
  if (invitation.revokedAt) return { tone: "negative" as const, label: "Revoked" };
  return { tone: "positive" as const, label: "Active" };
}

function buildInviteLink(baseUrl: string, invitation: AdminReferralInvitation) {
  const params = new URLSearchParams({
    code: invitation.code,
    account: invitation.accountId,
  });
  return `${baseUrl}?${params.toString()}`;
}

export function ReferralCodeManager({
  invitations,
  inviteBaseUrl,
}: {
  invitations: AdminReferralInvitation[];
  inviteBaseUrl: string;
}) {
  const router = useRouter();

  // Generate form
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  // Result + list feedback
  const [result, setResult] = useState<GeneratedInvitation | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<AdminReferralInvitation | null>(null);
  const [revokeBusy, setRevokeBusy] = useState(false);

  const requestGenerate = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (fullName.trim().length < 2) {
      setFormError("Enter the recipient's full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError("Enter a valid email address for the recipient.");
      return;
    }
    setConfirmOpen(true);
  };

  const runGenerate = async () => {
    if (busy) return;
    setBusy(true);
    setNotice(null);

    const formData = new FormData();
    formData.set("fullName", fullName);
    formData.set("email", email);
    formData.set("note", note);

    const response = await generateReferralInvitationAction(null, formData);
    setBusy(false);
    setConfirmOpen(false);

    if (!response.success) {
      setFormError(response.error);
      setFieldErrors(response.fieldErrors ?? {});
      return;
    }

    setResult(response.data ?? null);
    setNotice({ tone: "success", text: response.message });
    setFullName("");
    setEmail("");
    setNote("");
    router.refresh();
  };

  const handleResend = async (invitation: AdminReferralInvitation) => {
    if (resendingId) return;
    setResendingId(invitation.id);
    setNotice(null);

    const formData = new FormData();
    formData.set("id", invitation.id);
    const response = await resendReferralInvitationAction(null, formData);

    setResendingId(null);
    if (response.success) {
      setNotice({ tone: "success", text: response.message });
      router.refresh();
    } else {
      setNotice({ tone: "error", text: response.error });
    }
  };

  const runRevoke = async () => {
    if (!revoking || revokeBusy) return;
    setRevokeBusy(true);
    setNotice(null);

    const formData = new FormData();
    formData.set("id", revoking.id);
    const response = await revokeReferralInvitationAction(null, formData);

    setRevokeBusy(false);
    setRevoking(null);
    if (response.success) {
      setNotice({ tone: "success", text: response.message });
      router.refresh();
    } else {
      setNotice({ tone: "error", text: response.error });
    }
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[380px_1fr]">
      {/* Generate */}
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <KeyRound className="size-4 text-brand-strong" aria-hidden />
                New invitation
              </CardTitle>
              <p className="mt-0.5 text-[12.5px] text-muted">
                One invitation, one person, one registration.
              </p>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={requestGenerate} noValidate className="space-y-4">
              {formError ? (
                <p
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-rose-900"
                >
                  {formError}
                </p>
              ) : null}

              <Field
                label="Recipient full name"
                required
                htmlFor="fullName"
                hint="Shown in the invitation email and pre-filled on the registration form."
              >
                <Input
                  id="fullName"
                  name="fullName"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="e.g. Adaeze Okafor"
                  autoComplete="off"
                  invalid={Boolean(fieldErrors.fullName?.[0])}
                  required
                />
                {fieldErrors.fullName?.[0] ? (
                  <p className="mt-1.5 text-[12.5px] font-medium text-danger">
                    {fieldErrors.fullName[0]}
                  </p>
                ) : null}
              </Field>

              <Field
                label="Recipient email address"
                required
                htmlFor="inviteEmail"
                hint="The invitation is emailed here, and the registration email is locked to this address."
              >
                <Input
                  id="inviteEmail"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@example.com"
                  autoComplete="off"
                  invalid={Boolean(fieldErrors.email?.[0])}
                  required
                />
                {fieldErrors.email?.[0] ? (
                  <p className="mt-1.5 text-[12.5px] font-medium text-danger">
                    {fieldErrors.email[0]}
                  </p>
                ) : null}
              </Field>

              <Field
                label="Internal note"
                htmlFor="inviteNote"
                hint="Optional. Only administrators can see this."
              >
                <Textarea
                  id="inviteNote"
                  name="note"
                  rows={2}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="e.g. Referred by the private client desk"
                  invalid={Boolean(fieldErrors.note?.[0])}
                />
                {fieldErrors.note?.[0] ? (
                  <p className="mt-1.5 text-[12.5px] font-medium text-danger">
                    {fieldErrors.note[0]}
                  </p>
                ) : null}
              </Field>

              <Button type="submit" fullWidth>
                <Plus className="size-4" aria-hidden />
                Generate invitation
              </Button>

              <p className="text-[11.5px] leading-relaxed text-muted">
                You will be asked to confirm before the invitation is
                generated. A unique referral code and account ID are created,
                and the invitation email is sent straight away.
              </p>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Result + list */}
      <div className="space-y-4">
        {result ? (
          <Card className="border-emerald-200">
            <CardHeader className="border-emerald-100 bg-emerald-50/60">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle2
                    className="size-4 text-accent-strong"
                    aria-hidden
                  />
                  Invitation generated
                </CardTitle>
                <p className="mt-0.5 text-[12.5px] text-muted">
                  One-time invitation for {result.fullName} ({result.email})
                </p>
              </div>
              <Badge tone={result.emailSent ? "positive" : "warning"} dot>
                {result.emailSent ? "Email sent" : "Email not sent"}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <CopyRow label="Referral code" value={result.code} />
              <CopyRow label="Account ID" value={result.accountId} />
              <p className="text-[12px] leading-relaxed text-muted">
                Both values are in the invitation email. The invited person can
                select the button in the email, or enter both values on the
                Join page, reachable from the sign-in page.
              </p>
              {!result.emailSent ? (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] leading-relaxed text-amber-800">
                  The invitation was saved, but the email could not be sent
                  {result.emailError ? ` (${result.emailError})` : ""}. Use
                  “Resend email” on the invitation below to try again.
                </p>
              ) : null}
            </CardContent>
          </Card>
        ) : null}

        {notice ? (
          <p
            role="status"
            className={
              notice.tone === "success"
                ? "rounded-card border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-900"
                : "rounded-card border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-900"
            }
          >
            {notice.text}
          </p>
        ) : null}

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Invitations</CardTitle>
              <p className="mt-0.5 text-[12.5px] text-muted">
                {invitations.length} invitation
                {invitations.length === 1 ? "" : "s"} recorded. Each referral
                code and account ID pair can be used once.
              </p>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {invitations.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-line bg-surface-2">
                      {[
                        "Recipient",
                        "Credentials",
                        "Status",
                        "Invited",
                        "Actions",
                      ].map((header) => (
                        <th
                          key={header}
                          scope="col"
                          className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.06em] text-muted"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {invitations.map((invitation) => {
                      const status = statusOf(invitation);
                      const active = !invitation.usedAt && !invitation.revokedAt;

                      return (
                        <tr
                          key={invitation.id}
                          className="align-top transition-colors hover:bg-surface-2"
                        >
                          <td className="px-4 py-3">
                            <p className="text-[13px] font-medium text-body">
                              {invitation.fullName}
                            </p>
                            <p className="text-[11.5px] text-muted">
                              {invitation.email}
                            </p>
                            {invitation.note ? (
                              <p className="mt-1 max-w-[220px] text-[11px] leading-relaxed text-muted">
                                {invitation.note}
                              </p>
                            ) : null}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-mono text-[11.5px] font-semibold tracking-[0.04em] text-body">
                              {invitation.code}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] tracking-[0.04em] text-muted">
                              {invitation.accountId}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <Badge tone={status.tone} dot>
                              {status.label}
                            </Badge>
                            {invitation.usedAt ? (
                              <p className="mt-1 text-[11px] text-muted">
                                Used {formatRelative(invitation.usedAt)}
                              </p>
                            ) : null}
                            {invitation.revokedAt ? (
                              <p className="mt-1 text-[11px] text-muted">
                                Withdrawn {formatRelative(invitation.revokedAt)}
                              </p>
                            ) : null}
                          </td>
                          <td className="px-4 py-3 text-[12px] text-muted">
                            <p>{formatDateTime(invitation.createdAt)}</p>
                            <p className="mt-0.5 text-[11px]">
                              {invitation.emailSentAt
                                ? `Email sent${
                                    invitation.emailLastSentAt
                                      ? ` · last ${formatRelative(invitation.emailLastSentAt)}`
                                      : ""
                                  }`
                                : "Email not sent"}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            {active ? (
                              <div className="flex flex-col gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleResend(invitation)}
                                  disabled={resendingId === invitation.id}
                                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11.5px] font-medium text-body transition-colors hover:border-brand/50 hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-55"
                                >
                                  <Send className="size-3" aria-hidden />
                                  {resendingId === invitation.id
                                    ? "Sending…"
                                    : "Resend email"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRevoking(invitation)}
                                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11.5px] font-medium text-danger transition-colors hover:bg-rose-100"
                                >
                                  <Ban className="size-3" aria-hidden />
                                  Revoke
                                </button>
                              </div>
                            ) : (
                              <span className="text-[12px] text-muted">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="px-5 py-10 text-center text-[13px] text-muted">
                No invitations yet. Generate the first invitation with the form
                on the left.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Confirmation before generating */}
      <ConfirmDialog
        open={confirmOpen}
        onClose={() => {
          if (!busy) setConfirmOpen(false);
        }}
        onConfirm={runGenerate}
        loading={busy}
        title="Generate this invitation?"
        description={
          <div className="space-y-3">
            <p>
              A new referral code and account ID will be created for this
              person and the invitation email will be sent straight away. The
              invitation works once.
            </p>
            <dl className="space-y-1.5 rounded-lg border border-line bg-surface-2 p-3 text-[12.5px]">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Recipient</dt>
                <dd className="text-right font-medium text-body">
                  {fullName.trim()}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Email</dt>
                <dd className="break-all text-right font-medium text-body">
                  {email.trim().toLowerCase()}
                </dd>
              </div>
              {note.trim() ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Internal note</dt>
                  <dd className="max-w-[220px] text-right font-medium text-body">
                    {note.trim()}
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>
        }
        confirmLabel="Generate and send"
        cancelLabel="Go back"
      />

      {/* Confirmation before revoking */}
      <ConfirmDialog
        open={Boolean(revoking)}
        onClose={() => {
          if (!revokeBusy) setRevoking(null);
        }}
        onConfirm={runRevoke}
        loading={revokeBusy}
        destructive
        title="Revoke this invitation?"
        description={
          revoking
            ? `The referral code and account ID for ${revoking.fullName} (${revoking.email}) will stop working immediately. This cannot be undone. To invite this person again, generate a new invitation.`
            : ""
        }
        confirmLabel="Revoke invitation"
        cancelLabel="Keep invitation"
      />
    </div>
  );
}
