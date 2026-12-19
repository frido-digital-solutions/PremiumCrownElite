"use client";

import Link from "next/link";
import { useState } from "react";
import { Bell } from "lucide-react";
import { cn, formatRelative } from "@/lib/utils";
import type { Notification } from "@/lib/types";

const TYPE_META: Record<string, { label: string; tone: string }> = {
  deposit: { label: "Deposit", tone: "bg-emerald-50 text-accent-strong" },
  gift_card: { label: "Gift card", tone: "bg-violet-50 text-violet-700" },
  investment: { label: "Investment", tone: "bg-sky-50 text-sky-700" },
  withdrawal: { label: "Withdrawal", tone: "bg-amber-50 text-amber-700" },
  support: { label: "Support", tone: "bg-brand-soft text-brand-strong" },
  security: { label: "Security", tone: "bg-rose-50 text-danger" },
  account: { label: "Account", tone: "bg-slate-100 text-slate-700" },
  info_requested: { label: "Action needed", tone: "bg-rose-50 text-danger" },
  announcement: { label: "Announcement", tone: "bg-slate-100 text-slate-700" },
  system: { label: "System", tone: "bg-slate-100 text-slate-700" },
};

/** Bell button with unread count and a compact recent-notifications card. */
export function NotificationBell({
  notifications,
  unread,
  className,
}: {
  notifications: Notification[];
  unread: number;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const recent = notifications.slice(0, 5);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={unread > 0 ? `${unread} unread notifications` : "Notifications"}
        aria-expanded={open}
        className={cn(
          "relative flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
          open && "bg-surface-2 text-body",
          className,
        )}
      >
        <Bell className="size-[18px]" aria-hidden />
        {unread > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-ink tabular ring-2 ring-surface">
            {unread > 99 ? "99+" : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div className="absolute right-0 top-full z-50 mt-2 w-[300px] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-card border border-line bg-surface shadow-panel">
            <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
              <p className="text-[13px] font-semibold text-body">Notifications</p>
              {unread > 0 ? (
                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10.5px] font-semibold text-brand-strong tabular">
                  {unread} unread
                </span>
              ) : null}
            </div>

            {recent.length ? (
              <ul className="max-h-[340px] divide-y divide-line overflow-y-auto">
                {recent.map((notification) => {
                  const meta = TYPE_META[notification.type] ?? TYPE_META.system!;
                  const isUnread = !notification.read_at;
                  const inner = (
                    <div
                      className={cn(
                        "flex gap-2.5 px-4 py-3 transition-colors hover:bg-surface-2",
                        isUnread && "bg-brand-soft/20",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg",
                          meta.tone,
                        )}
                      >
                        <Bell className="size-3.5" aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-[12.5px] font-medium text-body">
                            {notification.title}
                          </p>
                          {isUnread ? (
                            <span className="size-1.5 shrink-0 rounded-full bg-brand" />
                          ) : null}
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-relaxed text-muted">
                          {notification.body}
                        </p>
                        <p className="mt-1 text-[10.5px] text-muted">
                          {meta.label} · {formatRelative(notification.created_at)}
                        </p>
                      </div>
                    </div>
                  );
                  return (
                    <li key={notification.id}>
                      {notification.link ? (
                        <Link href={notification.link} onClick={() => setOpen(false)}>
                          {inner}
                        </Link>
                      ) : (
                        inner
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-4 py-6 text-center text-[12.5px] text-muted">
                No notifications yet.
              </p>
            )}

            <Link
              href="/dashboard/notifications"
              onClick={() => setOpen(false)}
              className="block border-t border-line bg-surface-2 px-4 py-2.5 text-center text-[12.5px] font-medium text-brand transition-colors hover:text-brand-strong"
            >
              View all notifications
            </Link>
          </div>
        </>
      ) : null}
    </div>
  );
}
