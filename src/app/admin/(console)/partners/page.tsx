import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/dashboard/page-header";
import {
  ContentManager,
  type ContentTableConfig,
} from "@/components/admin/content-manager";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Partnerships",
  description: "The organisations listed in the partnerships section of the public site.",
};

const TABS = [{ value: "partnerships", label: "Partners" }];

const PARTNERSHIP_CONFIG: ContentTableConfig = {
  table: "partnerships",
  title: "Partnerships",
  description:
    "Only real, verified organisations should be listed here. Logos are uploaded by administrators.",
  newLabel: "Add partner",
  columns: [
    { name: "name", label: "Organisation" },
    { name: "logo_url", label: "Logo" },
    { name: "website_url", label: "Website" },
    { name: "description", label: "Description" },
    { name: "display_order", label: "Order", format: "number" },
    { name: "is_active", label: "Visible", format: "boolean" },
  ],
  fields: [
    { name: "name", label: "Organisation name", type: "text", required: true },
    {
      name: "logo_url",
      label: "Logo URL",
      type: "text",
      hint: "Upload the logo to /public/brands and reference the path.",
    },
    { name: "website_url", label: "Website URL", type: "text" },
    { name: "description", label: "Description", type: "textarea", full: true },
    { name: "display_order", label: "Display order", type: "number" },
    { name: "is_active", label: "Visible on the website", type: "boolean" },
  ],
};

export default async function AdminPartnersPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const params = await searchParams;
  const tab =
    params.tab && TABS.some((entry) => entry.value === params.tab)
      ? params.tab
      : "partnerships";

  const config = PARTNERSHIP_CONFIG;
  const supabase = createAdminClient();

  const { data } = await supabase
    .from(config.table)
    .select("*")
    .order("display_order", { ascending: true });

  return (
    <>
      <PageHeader
        eyebrow="Platform management"
        title="Partnerships"
        description="Manage the organisations listed in the partnerships section."
      />

      <nav className="mb-5 flex flex-wrap gap-1 border-b border-line" aria-label="Sections">
        {TABS.map((entry) => (
          <Link
            key={entry.value}
            href={`/admin/partners?tab=${entry.value}`}
            className={
              entry.value === tab
                ? "relative px-3.5 pb-2.5 pt-2 text-[13px] font-medium text-body after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-brand"
                : "px-3.5 pb-2.5 pt-2 text-[13px] font-medium text-muted transition-colors hover:text-body"
            }
          >
            {entry.label}
          </Link>
        ))}
        <Link
          href="/admin/announcements"
          className="px-3.5 pb-2.5 pt-2 text-[13px] font-medium text-muted transition-colors hover:text-body"
        >
          Announcements
        </Link>
      </nav>

      <ContentManager config={config} rows={(data ?? []) as Record<string, unknown>[]} />
    </>
  );
}
