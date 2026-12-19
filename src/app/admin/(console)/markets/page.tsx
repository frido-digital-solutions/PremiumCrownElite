import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
import {
  ContentManager,
  type ContentTableConfig,
} from "@/components/admin/content-manager";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Market assets",
  description:
    "Manage the stocks, ETFs, crypto, forex, commodities, indices, bonds and real estate offered to customers.",
};

const MARKET_CONFIG: ContentTableConfig = {
  table: "market_assets",
  title: "Market assets",
  description:
    "Each asset publishes a return band. The platform guarantees at least the minimum return on every purchase.",
  newLabel: "Add market asset",
  columns: [
    { name: "symbol", label: "Symbol" },
    { name: "name", label: "Name" },
    { name: "category", label: "Category" },
    { name: "min_amount", label: "Minimum", format: "currency" },
    { name: "duration_days", label: "Days", format: "number" },
    { name: "min_return_rate", label: "Min return", format: "percent" },
    { name: "max_return_rate", label: "Max return", format: "percent" },
    { name: "risk_level", label: "Risk" },
    { name: "is_active", label: "Active", format: "boolean" },
  ],
  fields: [
    { name: "symbol", label: "Symbol", type: "text", required: true, hint: "e.g. AAPL or BTC" },
    { name: "name", label: "Name", type: "text", required: true },
    { name: "slug", label: "Slug", type: "text", required: true, hint: "Lowercase letters, numbers and hyphens." },
    {
      name: "category",
      label: "Category",
      type: "select",
      required: true,
      options: [
        { value: "stocks", label: "Stocks" },
        { value: "etfs", label: "ETFs" },
        { value: "crypto", label: "Crypto" },
        { value: "forex", label: "Forex" },
        { value: "commodities", label: "Commodities" },
        { value: "indices", label: "Indices" },
        { value: "bonds", label: "Bonds" },
        { value: "real_estate", label: "Real Estate" },
      ],
    },
    { name: "logo_url", label: "Logo URL", type: "text" },
    { name: "accent_color", label: "Accent colour", type: "text" },
    { name: "description", label: "Short description", type: "textarea", full: true },
    { name: "long_description", label: "Full description", type: "textarea", full: true },
    { name: "min_amount", label: "Minimum investment", type: "number", required: true },
    { name: "max_amount", label: "Maximum investment", type: "number" },
    { name: "duration_days", label: "Duration (days)", type: "number", required: true },
    { name: "min_return_rate", label: "Minimum return (%)", type: "number", required: true },
    { name: "max_return_rate", label: "Maximum return (%)", type: "number", required: true },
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
    { name: "base_price", label: "Reference price (USD)", type: "number" },
    { name: "price_decimals", label: "Price decimals", type: "number" },
    { name: "display_order", label: "Display order", type: "number" },
    { name: "is_public", label: "Visible to customers", type: "boolean" },
    { name: "is_active", label: "Active", type: "boolean" },
  ],
};

export default async function AdminMarketsPage() {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("market_assets")
    .select("*")
    .order("display_order", { ascending: true });

  return (
    <>
      <PageHeader
        eyebrow="Investments"
        title="Market assets"
        description="Stocks, ETFs, crypto, forex, commodities, indices, bonds and real estate available to customers."
      />
      <ContentManager
        config={MARKET_CONFIG}
        rows={(data ?? []) as Record<string, unknown>[]}
      />
    </>
  );
}
