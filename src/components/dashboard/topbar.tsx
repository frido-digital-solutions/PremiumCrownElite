import Link from "next/link";
import { Bell } from "lucide-react";
import { cn } from "@/lib/utils";

/** Compact desktop header for the customer dashboard. */
export function DashboardTopbar({
  unreadNotifications = 0,
  title,
}: {
  unreadNotifications?: number;
  title?: string;
}) {
  return (
    <div className="sticky top-0 z-20 hidden h-14 items-center justify-between border-b border-line bg-surface/90 px-6 backdrop-blur lg:flex lg:px-8">
      <p className="text-[13px] font-medium text-muted">
        {title ?? "Your account"}
      </p>

      <div className="flex items-center gap-2">
        <Link
          href="/dashboard/notifications"
          aria-label={
            unreadNotifications > 0
              ? `${unreadNotifications} unread notifications`
              : "Notifications"
          }
          className={cn(
            "relative flex size-9 items-center justify-center rounded-lg text-muted transition-colors",
            "hover:bg-surface-2 hover:text-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
          )}
        >
          <Bell className="size-[18px]" aria-hidden />
          {unreadNotifications > 0 ? (
            <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-brand text-[9.5px] font-bold text-ink tabular">
              {unreadNotifications > 9 ? "9+" : unreadNotifications}
            </span>
          ) : null}
        </Link>
      </div>
    </div>
  );
}
