import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/services/admin-session";
import { createAdminClient } from "@/lib/supabase/admin";
import { AdminSidebar } from "@/components/admin/sidebar";
import { adminLogoutAction } from "@/app/actions/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminConsoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await getAdminSession();

  if (!admin) redirect("/admin/login");

  const supabase = createAdminClient();

  const [deposits, giftCards, withdrawals, tickets] = await Promise.all([
    supabase
      .from("deposit_requests")
      .select("id", { count: "exact", head: true })
      .in("status", ["pending", "under_review", "info_requested"]),
    supabase
      .from("gift_card_exchange_requests")
      .select("id", { count: "exact", head: true })
      .in("status", ["pending", "under_review", "info_requested"]),
    supabase
      .from("withdrawal_requests")
      .select("id", { count: "exact", head: true })
      .in("status", ["pending", "approved", "processing"]),
    supabase
      .from("support_tickets")
      .select("id", { count: "exact", head: true })
      .in("status", ["open", "awaiting_admin"]),
  ]);

  const pendingCounts: Record<string, number> = {
    "/admin/deposits": deposits.count ?? 0,
    "/admin/gift-cards": giftCards.count ?? 0,
    "/admin/withdrawals": withdrawals.count ?? 0,
    "/admin/support": tickets.count ?? 0,
  };

  return (
    <div className="min-h-screen bg-canvas">
      <AdminSidebar
        admin={{
          name: admin.full_name,
          email: admin.email,
          role: admin.role?.name ?? null,
        }}
        logoutAction={adminLogoutAction}
        pendingCounts={pendingCounts}
      />

      <div className="lg:pl-[248px]">
        <main className="px-4 pb-16 pt-5 sm:px-6 lg:px-8 lg:pt-7">
          <div className="mx-auto max-w-[1360px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
