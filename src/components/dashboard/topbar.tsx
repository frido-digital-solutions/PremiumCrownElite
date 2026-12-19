import { NotificationBell } from "@/components/dashboard/notification-bell";
import type { Notification } from "@/lib/types";

/** Compact desktop header for the customer dashboard. */
export function DashboardTopbar({
  unreadNotifications = 0,
  notifications = [],
  title,
}: {
  unreadNotifications?: number;
  notifications?: Notification[];
  title?: string;
}) {
  return (
    <div className="sticky top-0 z-20 hidden h-14 items-center justify-between border-b border-line bg-surface/90 px-6 backdrop-blur lg:flex lg:px-8">
      <p className="text-[13px] font-medium text-muted">
        {title ?? "Your account"}
      </p>

      <div className="flex items-center gap-2">
        <NotificationBell notifications={notifications} unread={unreadNotifications} />
      </div>
    </div>
  );
}
