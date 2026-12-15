import type { Metadata } from "next";
import { Bell } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { getSessionProfile } from "@/lib/supabase/server";
import { getNotifications } from "@/lib/services/user";
import { markAllNotificationsReadAction } from "@/app/actions/profile";
import { formatRelative } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Notifications",
  description: "Updates on your deposits, investments, withdrawals and support.",
};

const TYPE_STYLE: Record<string, { label: string; tone: string }> = {
  deposit: { label: "Deposit", tone: "bg-emerald-50 text-accent-strong" },
  gift_card: { label: "Gift card", tone: "bg-violet-50 text-violet-700" },
  investment: { label: "Investment", tone: "bg-sky-50 text-sky-700" },
  withdrawal: { label: "Withdrawal", tone: "bg-amber-50 text-amber-700" },
  support: { label: "Support", tone: "bg-brand-soft text-brand-strong" },
  security: { label: "Security", tone: "bg-rose-50 text-danger" },
  account: { label: "Account", tone: "bg-slate-100 text-slate-700" },
  info_requested: {
    label: "Action needed",
    tone: "bg-rose-50 text-danger",
  },
  announcement: { label: "Announcement", tone: "bg-slate-100 text-slate-700" },
  system: { label: "System", tone: "bg-slate-100 text-slate-700" },
};

export default async function NotificationsPage() {
  const { user } = await getSessionProfile();
  if (!user) return null;

  const notifications = await getNotifications(user.id);
  const unread = notifications.filter((notification) => !notification.read_at).length;

  return (
    <>
      <PageHeader
        eyebrow="Notifications"
        title="Notification centre"
        description="Updates on your deposits, gift card exchanges, investments, withdrawals and support conversations."
        actions={
          unread > 0 ? (
            <form action={markAllNotificationsReadAction}>
              <Button type="submit" variant="secondary" size="md">
                Mark all as read
              </Button>
            </form>
          ) : null
        }
      />

      <Card>
        <CardContent className="p-0">
          {notifications.length ? (
            <ul className="divide-y divide-line">
              {notifications.map((notification) => {
                const style = TYPE_STYLE[notification.type] ?? TYPE_STYLE.system!;
                const isUnread = !notification.read_at;

                return (
                  <li
                    key={notification.id}
                    className={
                      isUnread ? "bg-brand-soft/25" : ""
                    }
                  >
                    <div className="flex gap-3.5 px-5 py-4">
                      <span
                        className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${style.tone}`}
                      >
                        <Bell className="size-4" aria-hidden />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${style.tone}`}
                          >
                            {style.label}
                          </span>
                          {isUnread ? (
                            <span className="size-1.5 rounded-full bg-brand" />
                          ) : null}
                          <span className="text-[11px] text-muted">
                            {formatRelative(notification.created_at)}
                          </span>
                        </div>

                        <p className="mt-1.5 text-[13.5px] font-medium text-body">
                          {notification.title}
                        </p>
                        <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">
                          {notification.body}
                        </p>

                        {notification.link ? (
                          <a
                            href={notification.link}
                            className="mt-2 inline-block text-[12.5px] font-medium text-brand transition-colors hover:text-brand-strong"
                          >
                            View details →
                          </a>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              icon={<Bell className="size-6" aria-hidden />}
              title="No notifications yet"
              description="Updates on your deposits, gift card exchanges, investments and withdrawals will appear here."
            />
          )}
        </CardContent>
      </Card>
    </>
  );
}
