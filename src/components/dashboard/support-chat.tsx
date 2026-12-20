"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCheck,
  FileText,
  LifeBuoy,
  Lock,
  MessageSquare,
  Send,
  ShieldCheck,
} from "lucide-react";
import { FieldErrorText, SubmitButton } from "@/components/auth/form-parts";
import { FileUpload, type UploadedFile } from "@/components/ui/file-upload";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { createClient } from "@/lib/supabase/client";
import { markTicketReadAction } from "@/app/actions/support";
import type { ActionResult } from "@/lib/api";
import type { SupportMessage } from "@/lib/types";
import { cn, formatDateTime, formatRelative } from "@/lib/utils";

/** Signature shared by the customer and administrator reply actions. */
type ReplyAction = (
  state: ActionResult | null,
  formData: FormData,
) => Promise<ActionResult>;

export function SupportChat({
  ticketId,
  initialMessages,
  canReply,
  viewerRole,
  replyAction,
  allowInternalNotes = false,
  markReadAction,
  fetchMessages,
}: {
  ticketId: string;
  initialMessages: SupportMessage[];
  canReply: boolean;
  viewerRole: "user" | "admin";
  /** The action that sends the message — customer or administrator. */
  replyAction: ReplyAction;
  /** Administrators can file a note that the customer never sees. */
  allowInternalNotes?: boolean;
  /** Marks the conversation as read once it is on screen. */
  markReadAction?: (ticketId: string) => Promise<unknown>;
  /** Loads the current conversation so new replies appear without a refresh. */
  fetchMessages?: (ticketId: string) => Promise<ActionResult<SupportMessage[]>>;
}) {
  const [messages, setMessages] = useState<SupportMessage[]>(initialMessages);
  const [attachments, setAttachments] = useState<UploadedFile[]>([]);
  const [state, formAction] = useActionState(replyAction, null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const seenRef = useRef(new Set(initialMessages.map((message) => message.id)));
  const router = useRouter();

  // Poll for new replies so the chat is instant on every browser, even when
  // Realtime is not available. The server signs attachment links each time.
  const loadMessagesRef = useRef<(() => Promise<void>) | null>(null);

  useEffect(() => {
    if (!fetchMessages) {
      loadMessagesRef.current = null;
      return;
    }
    let stopped = false;
    let busy = false;

    const load = async () => {
      if (busy) return;
      busy = true;
      try {
        const result = await fetchMessages(ticketId);
        if (stopped || !result.success || !result.data) return;
        const fresh = result.data.filter(
          (message) => viewerRole === "admin" || !message.is_internal_note,
        );
        setMessages((current) => {
          for (const message of fresh) seenRef.current.add(message.id);
          return JSON.stringify(current) === JSON.stringify(fresh)
            ? current
            : fresh;
        });
      } catch {
        // Keep the conversation readable; the next tick retries.
      } finally {
        busy = false;
      }
    };

    loadMessagesRef.current = load;
    void load();
    const timer = window.setInterval(load, 2000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      loadMessagesRef.current = null;
    };
  }, [ticketId, viewerRole, fetchMessages]);

  // The customer reading the conversation is what clears the unread flag.
  const readAction =
    markReadAction ?? (viewerRole === "user" ? markTicketReadAction : undefined);

  // Realtime updates for this conversation.
  //
  // Live updates are a convenience, not a requirement: the conversation is
  // fully readable and replyable without them, so a browser that cannot reach
  // Supabase — because the public Supabase keys are not set on this
  // deployment — must never take the page down with it.
  useEffect(() => {
    let remove: (() => void) | null = null;

    try {
      const supabase = createClient();
      const channel = supabase
        .channel(`ticket:${ticketId}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "support_messages",
            filter: `ticket_id=eq.${ticketId}`,
          },
          (payload: { new: Record<string, unknown> }) => {
            const message = payload.new as unknown as SupportMessage;
            // Defence in depth: the database policy already withholds
            // internal notes from customers.
            if (message.is_internal_note && viewerRole === "user") return;
            if (seenRef.current.has(message.id)) return;
            seenRef.current.add(message.id);
            setMessages((current) =>
              current.some((entry) => entry.id === message.id)
                ? current
                : [...current, message],
            );

            // Files are saved just after the message, so reload the page
            // data shortly after to pick up their signed links.
            if (message.sender_type === "user") {
              setTimeout(() => router.refresh(), 1500);
            }

            // The conversation is on screen, so a new reply counts as read.
            if (message.sender_type === "admin" && viewerRole === "user") {
              void markTicketReadAction(ticketId);
            }
          },
        )
        .subscribe();

      remove = () => {
        void supabase.removeChannel(channel);
      };
    } catch (error) {
      console.warn(
        "[support] live updates are unavailable, the page still works:",
        error,
      );
    }

    return () => {
      remove?.();
    };
  }, [ticketId, viewerRole, router]);

  // Opening the conversation marks it as read. This runs in the browser so
  // the page itself only ever reads from the database.
  const markedReadRef = useRef(false);
  useEffect(() => {
    if (!readAction || markedReadRef.current) return;
    markedReadRef.current = true;

    void Promise.resolve(readAction(ticketId)).catch((error) => {
      console.error("[support] mark read failed:", error);
    });
  }, [readAction, ticketId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  // Clear the attachment tray after a successful send. Adjusting the state
  // during render keeps the reset in step with the action result without
  // triggering a second render pass.
  const [lastResult, setLastResult] = useState(state);
  if (state !== lastResult) {
    setLastResult(state);
    if (state?.success) setAttachments([]);
  }

  // A message was just sent: pull the conversation straight away.
  useEffect(() => {
    if (state?.success) void loadMessagesRef.current?.();
  }, [state]);

  return (
    <div className="flex flex-col">
      <div className="space-y-4 p-5">
        {messages.length ? (
          messages.map((message) => {
            const fromStaff = message.sender_type === "admin";
            const isMine =
              viewerRole === "user"
                ? message.sender_type === "user"
                : message.sender_type === "admin";

            if (message.is_internal_note && viewerRole === "user") return null;

            return (
              <div
                key={message.id}
                className={cn(
                  "flex",
                  isMine ? "justify-end" : "justify-start",
                )}
              >
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[75%]",
                    message.is_internal_note
                      ? "border border-dashed border-amber-300 bg-amber-50"
                      : isMine
                        ? "rounded-br-md bg-ink text-white"
                        : "rounded-bl-md border border-line bg-surface-2 text-body",
                  )}
                >
                  <div
                    className={cn(
                      "flex items-center gap-2 text-[11px] font-semibold",
                      isMine && !message.is_internal_note
                        ? "text-slate-400"
                        : "text-muted",
                    )}
                  >
                    {fromStaff ? (
                      <ShieldCheck className="size-3.5 text-brand" aria-hidden />
                    ) : (
                      <LifeBuoy className="size-3.5" aria-hidden />
                    )}
                    {message.sender_name || (fromStaff ? "Support" : "You")}
                    {message.is_internal_note ? (
                      <span className="rounded-full bg-amber-200 px-1.5 py-0.5 text-[9.5px] uppercase tracking-wide text-amber-900">
                        Internal note
                      </span>
                    ) : null}
                    <span
                      className={cn(
                        "ml-1 font-normal",
                        isMine && !message.is_internal_note
                          ? "text-slate-500"
                          : "text-muted",
                      )}
                    >
                      {formatRelative(message.created_at)}
                    </span>
                  </div>

                  <p
                    className={cn(
                      "mt-1.5 whitespace-pre-line text-[13.5px] leading-relaxed",
                      isMine && !message.is_internal_note
                        ? "text-white"
                        : "text-body",
                    )}
                  >
                    {message.body}
                  </p>

                  {(() => {
                    const files = message.attachments ?? [];
                    if (!files.length) return null;

                    return (
                      <ul
                        className="mt-2.5 space-y-1.5"
                        aria-label="Attachments"
                      >
                        {files.map((file) => {
                          const isImage = file.mime_type
                            ? file.mime_type.startsWith("image/")
                            : /\.(png|jpe?g|webp|gif|heic)$/i.test(
                                file.file_name,
                              );
                          const rowClass =
                            "flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium";
                          const tone =
                            isMine && !message.is_internal_note
                              ? "border-white/20 text-white"
                              : "border-line bg-surface text-body";

                          return (
                            <li key={file.id}>
                              {file.signed_url ? (
                                <a
                                  href={file.signed_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={cn(
                                    rowClass,
                                    tone,
                                    "transition-opacity hover:opacity-80",
                                  )}
                                >
                                  {isImage ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={file.signed_url}
                                      alt=""
                                      loading="lazy"
                                      className="size-10 shrink-0 rounded object-cover"
                                    />
                                  ) : (
                                    <FileText
                                      className="size-4 shrink-0"
                                      aria-hidden
                                    />
                                  )}
                                  <span className="min-w-0 truncate">
                                    {file.file_name}
                                  </span>
                                  <span className="sr-only">
                                    (opens in a new tab)
                                  </span>
                                </a>
                              ) : (
                                <span className={cn(rowClass, tone, "opacity-70")}>
                                  <FileText
                                    className="size-4 shrink-0"
                                    aria-hidden
                                  />
                                  <span className="min-w-0 truncate">
                                    {file.file_name}
                                  </span>
                                  <span className="text-[11px] font-normal">
                                    unavailable
                                  </span>
                                </span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    );
                  })()}

                  <p
                    className={cn(
                      "mt-1.5 text-[10.5px]",
                      isMine && !message.is_internal_note
                        ? "text-slate-500"
                        : "text-muted",
                    )}
                  >
                    {formatDateTime(message.created_at)}
                    {isMine && !message.is_internal_note ? (
                      <span className="ml-1.5 inline-flex items-center gap-0.5">
                        <CheckCheck className="size-3" aria-hidden />
                        Sent
                      </span>
                    ) : null}
                  </p>
                </div>
              </div>
            );
          })
        ) : (
          <div className="py-10 text-center">
            <span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-surface-2 text-muted">
              <MessageSquare className="size-5" aria-hidden />
            </span>
            <p className="mt-3 text-[13.5px] font-medium text-body">
              No messages yet
            </p>
            <p className="mt-1 text-[12.5px] text-muted">
              Start the conversation below and we will pick it up.
            </p>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {canReply ? (
        <div className="border-t border-line bg-surface-2 p-4">
          <form action={formAction} className="space-y-3">
            <input type="hidden" name="ticketId" value={ticketId} />

            {state ? (
              state.success ? (
                <p className="text-[12.5px] font-medium text-accent-strong">
                  {state.message}
                </p>
              ) : (
                <p className="text-[12.5px] font-medium text-danger">
                  {state.error}
                </p>
              )
            ) : null}

            <textarea
              name="body"
              rows={3}
              placeholder={
                viewerRole === "admin"
                  ? "Reply to the customer…"
                  : "Write your reply…"
              }
              required
              className="w-full resize-y rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-[13.5px] leading-relaxed text-body placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />

            <FieldErrorText
              errors={state?.success === false ? state.fieldErrors : undefined}
              name="body"
            />

            {allowInternalNotes ? (
              <Checkbox
                name="internal"
                value="on"
                label="Internal note only"
                description="Only the support team can read this note. The customer is not notified."
              />
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-[200px] flex-1">
                {viewerRole === "user" ? (
                  <FileUpload
                    folder="support"
                    name="attachments"
                    files={attachments}
                    onChange={setAttachments}
                    max={3}
                    accept="image/*,.pdf,.txt,.csv,.doc,.docx,.xls,.xlsx"
                    label="Attach files"
                    hint="Images, PDF or documents, 10 MB each"
                  />
                ) : (
                  <p className="flex items-center gap-1.5 text-[11.5px] text-muted">
                    <Lock className="size-3.5" aria-hidden />
                    Administrator replies are emailed to the customer as they are
                    sent.
                  </p>
                )}
              </div>

              <SubmitButton
                pendingLabel="Sending…"
                className="w-auto"
                fullWidth={false}
              >
                <Send className="size-3.5" aria-hidden />
                Send message
              </SubmitButton>
            </div>
          </form>
        </div>
      ) : (
        <div className="border-t border-line bg-surface-2 px-5 py-4">
          <p className="text-[13px] text-muted">
            {viewerRole === "admin"
              ? "This ticket is closed. Set the status back to Open to reply again."
              : "This conversation is closed. Reopen the ticket if you need more help."}
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * "Close ticket" control for the customer thread.
 *
 * Closing a ticket is permanent for the customer, so it always goes through
 * the shared confirmation dialog and reports the outcome.
 */
export function TicketCloseControl({
  ticketId,
  closeAction,
}: {
  ticketId: string;
  closeAction: (ticketId: string) => Promise<ActionResult>;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const toast = useToast();

  const handleConfirm = async () => {
    setPending(true);

    try {
      const result = await closeAction(ticketId);

      if (result.success) {
        setOpen(false);
        toast.success("Ticket closed", result.message);
        router.refresh();
      } else {
        toast.error("The ticket could not be closed", result.error);
      }
    } catch (error) {
      console.error("[support] close ticket failed:", error);
      toast.error(
        "The ticket could not be closed",
        "Something went wrong. Please try again in a moment.",
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={() => setOpen(true)}
      >
        <Lock className="size-3.5" aria-hidden />
        Close ticket
      </Button>

      <ConfirmDialog
        open={open}
        onClose={() => {
          if (!pending) setOpen(false);
        }}
        onConfirm={handleConfirm}
        title="Close this ticket?"
        description="Closing the ticket ends the conversation and stops any further replies. You can reopen it later if you still need help."
        confirmLabel="Close ticket"
        cancelLabel="Keep it open"
        destructive
        loading={pending}
      />
    </>
  );
}
