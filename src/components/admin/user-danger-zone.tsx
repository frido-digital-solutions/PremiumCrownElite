"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert, Trash2, UserX } from "lucide-react";
import {
  deactivateUserAccountAction,
  deleteUserAccountAction,
} from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

/**
 * Account removal controls for a customer record.
 *
 * Deactivation keeps every record and blocks sign-in; it can be reversed from
 * the account status panel. Permanent deletion removes the sign-in record, the
 * profile and all related rows, so the email can receive a new invitation.
 */
export function UserDangerZone({
  userId,
  email,
  fullName,
  status,
}: {
  userId: string;
  email: string;
  fullName: string;
  status: string;
}) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busy, setBusy] = useState<"deactivate" | "delete" | null>(null);
  const [message, setMessage] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const isDeactivated = status === "suspended" || status === "closed";

  const runDeactivate = async () => {
    if (busy) return;
    setBusy("deactivate");
    setMessage(null);

    const formData = new FormData();
    formData.set("userId", userId);
    formData.set("reason", reason.trim());

    const result = await deactivateUserAccountAction(null, formData);
    setBusy(null);
    setDeactivateOpen(false);

    if (!result.success) {
      setMessage({ tone: "error", text: result.error });
      return;
    }

    setMessage({ tone: "success", text: result.message });
    setReason("");
    router.refresh();
  };

  const requestDelete = () => {
    setDeleteError(null);
    if (confirmEmail.trim().toLowerCase() !== email.trim().toLowerCase()) {
      setDeleteError(`Type ${email} exactly to confirm.`);
      return;
    }
    setDeleteOpen(true);
  };

  const runDelete = async () => {
    if (busy) return;
    setBusy("delete");
    setMessage(null);

    const formData = new FormData();
    formData.set("userId", userId);
    formData.set("confirmEmail", confirmEmail.trim());

    const result = await deleteUserAccountAction(null, formData);
    setBusy(null);

    if (!result.success) {
      setDeleteOpen(false);
      setDeleteError(result.error);
      return;
    }

    setDeleteOpen(false);
    router.push("/admin/users");
    router.refresh();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldAlert className="size-4 text-danger" aria-hidden />
          Account removal
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {message ? (
          <p
            role={message.tone === "error" ? "alert" : "status"}
            className={
              message.tone === "error"
                ? "rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-[12.5px] leading-relaxed text-rose-900"
                : "rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[12.5px] leading-relaxed text-emerald-900"
            }
          >
            {message.text}
          </p>
        ) : null}

        <div className="space-y-2.5">
          <p className="text-[13px] font-semibold text-body">
            Deactivate account
          </p>
          <p className="text-[12px] leading-relaxed text-muted">
            The user can no longer sign in. Balances, history and records stay
            in place, and you can reactivate the account at any time from the
            account status panel above.
          </p>
          {isDeactivated ? (
            <p className="rounded-lg border border-line bg-surface-2 px-3 py-2 text-[12px] text-muted">
              This account is currently deactivated.
            </p>
          ) : (
            <div className="space-y-2">
              <Input
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Reason (optional, shown on the account record)"
                aria-label="Reason for deactivation"
              />
              <Button
                type="button"
                variant="secondary"
                loading={busy === "deactivate"}
                onClick={() => setDeactivateOpen(true)}
              >
                <UserX className="size-4" aria-hidden />
                Deactivate account
              </Button>
            </div>
          )}
        </div>

        <div className="space-y-2.5 border-t border-line pt-5">
          <p className="text-[13px] font-semibold text-body">
            Delete account permanently
          </p>
          <p className="text-[12px] leading-relaxed text-muted">
            Permanently removes the sign-in record, profile and all related
            data for{" "}
            <strong className="font-medium text-body">
              {fullName || email}
            </strong>{" "}
            ({email}). This cannot be undone. The email address can then receive
            a new invitation.
          </p>
          <div className="space-y-2">
            <Input
              value={confirmEmail}
              onChange={(event) => {
                setConfirmEmail(event.target.value);
                setDeleteError(null);
              }}
              placeholder={`Type ${email} to confirm`}
              aria-label="Confirm account email address"
              autoComplete="off"
              spellCheck={false}
              invalid={Boolean(deleteError)}
            />
            {deleteError ? (
              <p className="text-[12.5px] font-medium text-danger">
                {deleteError}
              </p>
            ) : null}
            <Button
              type="button"
              variant="danger"
              loading={busy === "delete"}
              onClick={requestDelete}
            >
              <Trash2 className="size-4" aria-hidden />
              Delete account permanently
            </Button>
          </div>
        </div>
      </CardContent>

      <ConfirmDialog
        open={deactivateOpen}
        onClose={() => {
          if (!busy) setDeactivateOpen(false);
        }}
        onConfirm={runDeactivate}
        loading={busy === "deactivate"}
        title="Deactivate this account?"
        description={`${fullName || email} will be signed out and will not be able to sign in again until an administrator reactivates the account. All records stay in place.`}
        confirmLabel="Yes, deactivate"
        cancelLabel="Go back"
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => {
          if (!busy) setDeleteOpen(false);
        }}
        onConfirm={runDelete}
        loading={busy === "delete"}
        destructive
        title="Delete this account permanently?"
        description={`This permanently deletes the account for ${email}, including its profile, balances, transactions, investments, requests and support history. This cannot be undone.`}
        confirmLabel="Yes, delete permanently"
        cancelLabel="Cancel"
      />
    </Card>
  );
}
