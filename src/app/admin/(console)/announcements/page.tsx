import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
import {
  ContentManager,
  type ContentTableConfig,
} from "@/components/admin/content-manager";
import { createAdminClient } from "@/lib/supabase/admin";
import { getActiveAnnouncements } from "@/lib/services/public-content";

export const metadata: Metadata = {
  title: "Announcements",
  description: "Site-wide banners and in-app announcements.",
};

const ANNOUNCEMENT_CONFIG: ContentTableConfig = {
  table: "announcements",
  title: "Announcements",
  description:
    "Banners shown on the public site and inside the customer application. Only publish information that is accurate.",
  newLabel: "Add announcement",
  columns: [
    { name: "title", label: "Title" },
    { name: "severity", label: "Severity" },
    { name: "audience", label: "Audience" },
    { name: "starts_at", label: "Starts", format: "date" },
    { name: "ends_at", label: "Ends", format: "date" },
    { name: "is_active", label: "Active", format: "boolean" },
  ],
  fields: [
    { name: "title", label: "Title", type: "text", required: true },
    { name: "body", label: "Body", type: "textarea", required: true, full: true },
    {
      name: "severity",
      label: "Severity",
      type: "select",
      options: [
        { value: "info", label: "Information" },
        { value: "success", label: "Success" },
        { value: "warning", label: "Warning" },
        { value: "danger", label: "Critical" },
      ],
    },
    {
      name: "audience",
      label: "Audience",
      type: "select",
      options: [
        { value: "all", label: "Everyone" },
        { value: "users", label: "Customers" },
        { value: "admins", label: "Administrators" },
      ],
    },
    {
      name: "link",
      label: "Link",
      type: "text",
      hint: "Optional in-app or public URL shown with the banner.",
    },
    { name: "starts_at", label: "Starts at", type: "date" },
    { name: "ends_at", label: "Ends at", type: "date" },
    { name: "is_active", label: "Active", type: "boolean" },
  ],
};

export default async function AdminAnnouncementsPage() {
  const supabase = createAdminClient();

  const [{ data }, live] = await Promise.all([
    supabase.from("announcements").select("*").order("created_at", { ascending: false }),
    getActiveAnnouncements(),
  ]);

  const rows = (data ?? []) as Record<string, unknown>[];
  const liveCount = live.length;

  return (
    <>
      <PageHeader
        eyebrow="Communication"
        title="Announcements"
        description="Banners shown across the public site and inside the customer application. The counter below shows how many are currently live."
      />

      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-card border border-line bg-surface px-4 py-3 shadow-card">
        <span className="text-[13px] text-muted">
          Currently live on the platform
        </span>
        <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-[13px] font-semibold text-brand tabular">
          {liveCount}
        </span>
        <span className="text-[12.5px] text-muted">
          {rows.length} announcement{rows.length === 1 ? "" : "s"} recorded in
          total.
        </span>
      </div>

      <ContentManager config={ANNOUNCEMENT_CONFIG} rows={rows} />
    </>
  );
}
