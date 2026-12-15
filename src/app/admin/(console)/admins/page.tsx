import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/dashboard/page-header";
import {
  AdminUserManager,
  RoleManager,
  type AdminRow,
  type RoleRow,
} from "@/components/admin/team-manager";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Administrators & roles",
  description: "Console access, roles and permissions.",
};

const TABS = [
  { value: "admins", label: "Administrators" },
  { value: "roles", label: "Roles & permissions" },
];

export default async function AdminAdminsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const params = await searchParams;
  const tab = params.tab === "roles" ? "roles" : "admins";
  const supabase = createAdminClient();

  const [{ data: admins }, { data: roles }] = await Promise.all([
    supabase.from("admin_users").select("*").order("created_at", { ascending: true }),
    supabase.from("admin_roles").select("*").order("name", { ascending: true }),
  ]);

  const roleRows = (roles ?? []) as RoleRow[];
  const adminRows = (admins ?? []) as AdminRow[];

  return (
    <>
      <PageHeader
        eyebrow="System"
        title="Administrators & roles"
        description="Who can access this console, and exactly what each of them is allowed to do. Every permission is checked on the server before an action runs."
      />

      <nav className="mb-5 flex flex-wrap gap-1 border-b border-line" aria-label="Sections">
        {TABS.map((entry) => (
          <Link
            key={entry.value}
            href={`/admin/admins?tab=${entry.value}`}
            className={
              entry.value === tab
                ? "relative px-3.5 pb-2.5 pt-2 text-[13px] font-medium text-body after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-brand"
                : "px-3.5 pb-2.5 pt-2 text-[13px] font-medium text-muted transition-colors hover:text-body"
            }
          >
            {entry.label}
          </Link>
        ))}
      </nav>

      {tab === "roles" ? (
        <RoleManager roles={roleRows} />
      ) : (
        <AdminUserManager admins={adminRows} roles={roleRows} />
      )}
    </>
  );
}
