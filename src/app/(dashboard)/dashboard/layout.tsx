import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/supabase/server";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardTopbar } from "@/components/dashboard/topbar";
import { DashboardBottomNav } from "@/components/dashboard/bottom-nav";
import { getNotifications, getUnreadNotificationCount } from "@/lib/services/user";
import { logoutAction } from "@/app/actions/auth";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, profile } = await getSessionProfile();

  if (!user) redirect("/login?next=/dashboard");

  const [unread, recentNotifications] = await Promise.all([
    getUnreadNotificationCount(user.id),
    getNotifications(user.id, 5),
  ]);

  return (
    <div className="min-h-screen bg-canvas">
      <DashboardSidebar
        user={{
          firstName: profile?.first_name ?? "",
          lastName: profile?.last_name ?? "",
          email: user.email ?? "",
          avatarUrl: profile?.avatar_url ?? null,
        }}
        unreadNotifications={unread}
        notifications={recentNotifications}
        logoutAction={logoutAction}
      />

      <div className="lg:pl-[248px]">
        <DashboardTopbar unreadNotifications={unread} notifications={recentNotifications} />
        <main className="px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-16 lg:pt-7">
          <div className="mx-auto max-w-[1180px]">{children}</div>
        </main>
      </div>

      <DashboardBottomNav />
    </div>
  );
}
