import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/dashboard/page-header";
import {
  ContentManager,
  type ContentTableConfig,
} from "@/components/admin/content-manager";
import { Card, CardContent } from "@/components/ui/card";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Investment plans",
  description: "Create, edit and publish the investment products offered to customers.",
};

const TABS = [
  { value: "plans", label: "Plans" },
  { value: "categories", label: "Categories" },
];

const PLAN_CONFIG: ContentTableConfig = {
  table: "investment_plans",
  title: "Investment plans",
  description:
    "Only plans that are active and publicly visible are offered to customers.",
  newLabel: "Add plan",
  columns: [
    { name: "name", label: "Plan" },
    { name: "min_amount", label: "Minimum", format: "currency" },
    { name: "max_amount", label: "Maximum", format: "currency" },
    { name: "duration_days", label: "Days", format: "number" },
    { name: "return_rate", label: "Return", format: "percent" },
    { name: "risk_level", label: "Risk" },
    { name: "status", label: "Status" },
    { name: "is_public", label: "Public", format: "boolean" },
  ],
  fields: [
    { name: "name", label: "Plan name", type: "text", required: true },
    {
      name: "slug",
      label: "Slug",
      type: "text",
      required: true,
      hint: "Lowercase letters, numbers and hyphens.",
    },
    { name: "description", label: "Short description", type: "textarea", full: true },
    { name: "long_description", label: "Full description", type: "textarea", full: true },
    { name: "min_amount", label: "Minimum investment", type: "number", required: true },
    { name: "max_amount", label: "Maximum investment", type: "number" },
    { name: "duration_days", label: "Duration (days)", type: "number", required: true },
    {
      name: "return_type",
      label: "Return type",
      type: "select",
      options: [
        { value: "fixed", label: "Fixed" },
        { value: "tiered", label: "Tiered" },
        { value: "variable", label: "Variable" },
      ],
    },
    { name: "return_rate", label: "Applicable return (%)", type: "number", required: true },
    {
      name: "return_schedule",
      label: "Return schedule",
      type: "select",
      options: [
        { value: "lump_sum", label: "Lump sum at maturity" },
        { value: "periodic", label: "Periodic" },
      ],
    },
    {
      name: "risk_level",
      label: "Risk level",
      type: "select",
      options: [
        { value: "low", label: "Low" },
        { value: "moderate", label: "Moderate" },
        { value: "high", label: "High" },
        { value: "speculative", label: "Speculative" },
      ],
    },
    {
      name: "category_id",
      label: "Category",
      type: "select",
      options: [],
      hint: "Choose a category on the Categories tab first, then paste its UUID.",
    },
    { name: "terms", label: "Terms", type: "textarea", full: true },
    { name: "risk_disclosure", label: "Risk disclosure", type: "textarea", full: true },
    { name: "eligibility", label: "Eligibility", type: "textarea", full: true },
    {
      name: "status",
      label: "Status",
      type: "select",
      options: [
        { value: "draft", label: "Draft" },
        { value: "active", label: "Active" },
        { value: "inactive", label: "Inactive" },
        { value: "archived", label: "Archived" },
      ],
    },
    { name: "is_public", label: "Visible to customers", type: "boolean" },
    { name: "requires_approval", label: "Reviewed before activation", type: "boolean" },
    { name: "display_order", label: "Display order", type: "number" },
  ],
};

const CATEGORY_CONFIG: ContentTableConfig = {
  table: "investment_categories",
  title: "Investment categories",
  description: "The categories a plan can belong to, such as Stocks or ETFs.",
  newLabel: "Add category",
  columns: [
    { name: "name", label: "Category" },
    { name: "slug", label: "Slug" },
    { name: "description", label: "Description" },
    { name: "display_order", label: "Order", format: "number" },
    { name: "is_active", label: "Enabled", format: "boolean" },
  ],
  fields: [
    { name: "name", label: "Name", type: "text", required: true },
    { name: "slug", label: "Slug", type: "text", required: true },
    { name: "description", label: "Description", type: "textarea", full: true },
    { name: "display_order", label: "Display order", type: "number" },
    { name: "is_active", label: "Enabled", type: "boolean" },
  ],
};

export default async function AdminPlansPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const params = await searchParams;
  const tab =
    params.tab && TABS.some((entry) => entry.value === params.tab)
      ? params.tab
      : "plans";

  const supabase = createAdminClient();
  const config = tab === "categories" ? CATEGORY_CONFIG : PLAN_CONFIG;

  const { data } = await supabase
    .from(config.table)
    .select("*")
    .order(
      config.table === "investment_plans" ? "display_order" : "display_order",
      { ascending: true },
    );

  const { data: categories } = await supabase
    .from("investment_categories")
    .select("id, name");

  const planConfig: ContentTableConfig = {
    ...PLAN_CONFIG,
    fields: PLAN_CONFIG.fields.map((field) =>
      field.name === "category_id"
        ? {
            ...field,
            options: (categories ?? []).map((category) => ({
              value: category.id,
              label: category.name,
            })),
          }
        : field,
    ),
  };

  return (
    <>
      <PageHeader
        eyebrow="Investments"
        title="Investment plans"
        description="Create additional plans, edit the terms of existing ones, and control which are offered to customers."
      />

      <nav className="mb-5 flex flex-wrap gap-1 border-b border-line" aria-label="Plan sections">
        {TABS.map((entry) => (
          <Link
            key={entry.value}
            href={`/admin/plans?tab=${entry.value}`}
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

      <ContentManager
        config={tab === "categories" ? config : planConfig}
        rows={(data ?? []) as Record<string, unknown>[]}
      />
    </>
  );
}
