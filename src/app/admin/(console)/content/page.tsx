import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/dashboard/page-header";
import {
  ContentManager,
  type ContentTableConfig,
} from "@/components/admin/content-manager";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Website content",
  description: "Manage the services, FAQs, testimonials and legal pages shown on the public site.",
};

const TABS = [
  { value: "services", label: "Services" },
  { value: "faqs", label: "FAQs" },
  { value: "testimonials", label: "Testimonials" },
  { value: "legal_pages", label: "Legal pages" },
  { value: "website_content", label: "Landing content" },
];

const CONFIGS: Record<string, ContentTableConfig> = {
  services: {
    table: "services",
    title: "Services",
    description: "The service cards shown on the landing page and the services page.",
    newLabel: "Add service",
    columns: [
      { name: "name", label: "Name" },
      { name: "short_name", label: "Short name" },
      { name: "description", label: "Description" },
      { name: "display_order", label: "Order", format: "number" },
      { name: "is_active", label: "Active", format: "boolean" },
    ],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "short_name", label: "Short name", type: "text" },
      {
        name: "slug",
        label: "Slug",
        type: "text",
        required: true,
        hint: "Lowercase letters, numbers and hyphens. Used in the page URL.",
      },
      { name: "description", label: "Short description", type: "textarea", full: true },
      { name: "long_description", label: "Full description", type: "textarea", full: true },
      { name: "icon", label: "Icon name", type: "text", hint: "Lucide icon name, e.g. Wallet." },
      { name: "features", label: "Feature list", type: "json", full: true },
      { name: "link", label: "Link", type: "text" },
      { name: "display_order", label: "Display order", type: "number" },
      { name: "is_active", label: "Visible on the website", type: "boolean" },
    ],
  },
  faqs: {
    table: "faqs",
    title: "FAQ entries",
    description: "Questions and answers published on the FAQ section.",
    newLabel: "Add question",
    columns: [
      { name: "question", label: "Question" },
      { name: "category", label: "Category" },
      { name: "display_order", label: "Order", format: "number" },
      { name: "is_active", label: "Published", format: "boolean" },
    ],
    fields: [
      { name: "question", label: "Question", type: "text", required: true, full: true },
      { name: "answer", label: "Answer", type: "textarea", required: true, full: true },
      { name: "category", label: "Category", type: "text" },
      { name: "display_order", label: "Display order", type: "number" },
      { name: "is_active", label: "Published", type: "boolean" },
    ],
  },
  testimonials: {
    table: "testimonials",
    title: "Testimonials",
    description: "Only approved testimonials appear on the public site.",
    newLabel: "Add testimonial",
    columns: [
      { name: "author_name", label: "Author" },
      { name: "author_role", label: "Role" },
      { name: "content", label: "Testimonial" },
      { name: "rating", label: "Rating", format: "number" },
      { name: "is_approved", label: "Approved", format: "boolean" },
    ],
    fields: [
      { name: "author_name", label: "Author name", type: "text", required: true },
      { name: "author_role", label: "Role or title", type: "text" },
      { name: "company", label: "Company", type: "text" },
      { name: "author_avatar", label: "Avatar URL", type: "text" },
      { name: "content", label: "Testimonial", type: "textarea", required: true, full: true },
      { name: "rating", label: "Rating (1-5)", type: "number" },
      { name: "is_approved", label: "Approved for the public site", type: "boolean" },
      { name: "is_featured", label: "Featured", type: "boolean" },
      { name: "display_order", label: "Display order", type: "number" },
    ],
  },
  legal_pages: {
    table: "legal_pages",
    title: "Legal pages",
    description: "The policy documents linked in the footer of the site.",
    newLabel: "Add page",
    columns: [
      { name: "title", label: "Title" },
      { name: "slug", label: "Slug" },
      { name: "status", label: "Status" },
      { name: "updated_at", label: "Updated", format: "date" },
    ],
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      {
        name: "slug",
        label: "Slug",
        type: "text",
        required: true,
        hint: "The page is served from /<slug>.",
      },
      {
        name: "status",
        label: "Status",
        type: "select",
        options: [
          { value: "published", label: "Published" },
          { value: "draft", label: "Draft" },
          { value: "archived", label: "Archived" },
        ],
      },
      { name: "content", label: "Content", type: "textarea", full: true },
    ],
  },
  website_content: {
    table: "website_content",
    title: "Landing content blocks",
    description: "Editable copy for the hero, statistics and other landing page sections.",
    newLabel: "Add block",
    columns: [
      { name: "key", label: "Key" },
      { name: "title", label: "Title" },
      { name: "page_key", label: "Page" },
      { name: "is_active", label: "Active", format: "boolean" },
    ],
    fields: [
      { name: "key", label: "Key", type: "text", required: true },
      { name: "page_key", label: "Page", type: "text" },
      { name: "title", label: "Title", type: "text" },
      { name: "subtitle", label: "Subtitle", type: "textarea", full: true },
      { name: "body", label: "Body", type: "textarea", full: true },
      { name: "meta", label: "Metadata", type: "json", full: true },
      { name: "is_active", label: "Active", type: "boolean" },
    ],
  },
};

export default async function AdminContentPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const params = await searchParams;
  const tab = params.tab && TABS.some((entry) => entry.value === params.tab)
    ? params.tab
    : "services";

  const config = CONFIGS[tab]!;
  const supabase = createAdminClient();

  const { data } = await supabase
    .from(config.table)
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <>
      <PageHeader
        eyebrow="Platform management"
        title="Website content"
        description="Everything published on the public site is edited here. Changes appear immediately after saving."
      />

      <nav className="mb-5 flex flex-wrap gap-1 border-b border-line" aria-label="Content sections">
        {TABS.map((entry) => (
          <Link
            key={entry.value}
            href={`/admin/content?tab=${entry.value}`}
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

      <ContentManager config={config} rows={(data ?? []) as Record<string, unknown>[]} />
    </>
  );
}
