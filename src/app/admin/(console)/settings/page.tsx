import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/dashboard/page-header";
import {
  ContentManager,
  type ContentTableConfig,
} from "@/components/admin/content-manager";
import { SettingsEditor } from "@/components/admin/settings-editor";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAllSettings } from "@/lib/services/settings";

export const metadata: Metadata = {
  title: "Platform settings",
  description: "Company information, appearance, financial configuration and payment rails.",
};

const TABS = [
  { value: "settings", label: "General" },
  { value: "gift_card_brands", label: "Gift cards" },
  { value: "bank_accounts", label: "Bank accounts" },
  { value: "crypto_networks", label: "Crypto networks" },
  { value: "withdrawal_methods", label: "Withdrawal methods" },
  { value: "fee_settings", label: "Fees" },
  { value: "currencies", label: "Currencies" },
];

const CONFIGS: Record<string, ContentTableConfig> = {
  gift_card_brands: {
    table: "gift_card_brands",
    title: "Gift card brands",
    description: "The brands customers can exchange, with rates, limits and instructions.",
    newLabel: "Add brand",
    columns: [
      { name: "name", label: "Brand" },
      { name: "exchange_rate", label: "Rate", format: "number" },
      { name: "min_value", label: "Minimum", format: "currency" },
      { name: "max_value", label: "Maximum", format: "currency" },
      { name: "is_active", label: "Enabled", format: "boolean" },
    ],
    fields: [
      { name: "name", label: "Brand name", type: "text", required: true },
      {
        name: "slug",
        label: "Slug",
        type: "text",
        required: true,
        hint: "Lowercase letters, numbers and hyphens.",
      },
      { name: "logo_url", label: "Logo URL", type: "text" },
      { name: "description", label: "Description", type: "textarea", full: true },
      { name: "countries", label: "Supported countries", type: "json", full: true },
      { name: "currencies", label: "Currencies", type: "json", full: true },
      { name: "denominations", label: "Denominations", type: "json", full: true },
      { name: "card_types", label: "Card types", type: "json", full: true },
      { name: "exchange_rate", label: "Exchange rate", type: "number", required: true },
      { name: "min_value", label: "Minimum card value", type: "number" },
      { name: "max_value", label: "Maximum card value", type: "number" },
      { name: "required_images", label: "Images required", type: "number" },
      { name: "processing_instructions", label: "Processing instructions", type: "textarea", full: true },
      { name: "requires_code", label: "Card code required", type: "boolean" },
      { name: "requires_pin", label: "PIN required", type: "boolean" },
      { name: "is_active", label: "Enabled", type: "boolean" },
      { name: "display_order", label: "Display order", type: "number" },
    ],
  },
  bank_accounts: {
    table: "bank_accounts",
    title: "Bank accounts",
    description: "Receiving accounts customers transfer to.",
    newLabel: "Add account",
    columns: [
      { name: "bank_name", label: "Bank" },
      { name: "account_name", label: "Account name" },
      { name: "account_number", label: "Account number" },
      { name: "currency", label: "Currency" },
      { name: "is_active", label: "Enabled", format: "boolean" },
    ],
    fields: [
      {
        name: "deposit_method_id",
        label: "Deposit method",
        type: "text",
        required: true,
        hint: "UUID of the bank transfer deposit method.",
      },
      { name: "bank_name", label: "Bank name", type: "text", required: true },
      { name: "account_name", label: "Account name", type: "text", required: true },
      { name: "account_number", label: "Account number", type: "text", required: true },
      { name: "routing_number", label: "Routing number", type: "text" },
      { name: "swift_code", label: "SWIFT code", type: "text" },
      { name: "iban", label: "IBAN", type: "text" },
      { name: "currency", label: "Currency", type: "text" },
      { name: "country", label: "Country", type: "text" },
      { name: "instructions", label: "Instructions", type: "textarea", full: true },
      { name: "is_active", label: "Enabled", type: "boolean" },
      { name: "display_order", label: "Display order", type: "number" },
    ],
  },
  crypto_networks: {
    table: "crypto_networks",
    title: "Cryptocurrency networks",
    description: "Receiving addresses for each supported asset and network.",
    newLabel: "Add network",
    columns: [
      { name: "asset", label: "Asset" },
      { name: "network", label: "Network" },
      { name: "wallet_address", label: "Wallet address" },
      { name: "confirmations", label: "Confirmations", format: "number" },
      { name: "is_active", label: "Enabled", format: "boolean" },
    ],
    fields: [
      {
        name: "deposit_method_id",
        label: "Deposit method",
        type: "text",
        required: true,
        hint: "UUID of the cryptocurrency deposit method.",
      },
      { name: "asset", label: "Asset", type: "text", required: true },
      { name: "network", label: "Network", type: "text", required: true },
      { name: "wallet_address", label: "Wallet address", type: "text", required: true },
      { name: "qr_code_url", label: "QR code URL", type: "text" },
      { name: "explorer_url", label: "Explorer URL", type: "text" },
      { name: "min_amount", label: "Minimum amount", type: "number" },
      { name: "max_amount", label: "Maximum amount", type: "number" },
      { name: "confirmations", label: "Confirmations required", type: "number" },
      { name: "session_ttl_minutes", label: "Session window (minutes)", type: "number" },
      { name: "instructions", label: "Instructions", type: "textarea", full: true },
      { name: "is_active", label: "Enabled", type: "boolean" },
      { name: "display_order", label: "Display order", type: "number" },
    ],
  },
  withdrawal_methods: {
    table: "withdrawal_methods",
    title: "Withdrawal methods",
    description: "Payout rails, limits and fees available to customers.",
    newLabel: "Add method",
    columns: [
      { name: "name", label: "Method" },
      { name: "currency", label: "Currency" },
      { name: "min_amount", label: "Minimum", format: "currency" },
      { name: "charge_value", label: "Fee", format: "number" },
      { name: "is_active", label: "Enabled", format: "boolean" },
    ],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      {
        name: "slug",
        label: "Slug",
        type: "text",
        required: true,
        hint: "Lowercase letters, numbers and hyphens.",
      },
      {
        name: "method_type",
        label: "Type",
        type: "select",
        options: [
          { value: "bank", label: "Bank transfer" },
          { value: "crypto", label: "Cryptocurrency" },
        ],
      },
      { name: "network", label: "Network", type: "text" },
      { name: "currency", label: "Currency", type: "text" },
      { name: "min_amount", label: "Minimum amount", type: "number" },
      { name: "max_amount", label: "Maximum amount", type: "number" },
      {
        name: "charge_type",
        label: "Fee type",
        type: "select",
        options: [
          { value: "fixed", label: "Fixed amount" },
          { value: "percent", label: "Percentage" },
        ],
      },
      { name: "charge_value", label: "Fee value", type: "number" },
      { name: "processing_info", label: "Processing information", type: "textarea", full: true },
      { name: "address_label", label: "Destination field label", type: "text" },
      { name: "requires_address", label: "Requires destination details", type: "boolean" },
      { name: "is_active", label: "Enabled", type: "boolean" },
      { name: "display_order", label: "Display order", type: "number" },
    ],
  },
  fee_settings: {
    table: "fee_settings",
    title: "Fees and charges",
    description: "Platform fees applied to deposits, withdrawals and exchanges.",
    newLabel: "Add fee",
    columns: [
      { name: "name", label: "Fee" },
      { name: "scope", label: "Scope" },
      { name: "charge_type", label: "Type" },
      { name: "value", label: "Value", format: "number" },
      { name: "is_active", label: "Enabled", format: "boolean" },
    ],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      {
        name: "scope",
        label: "Scope",
        type: "select",
        options: [
          { value: "deposit", label: "Deposit" },
          { value: "withdrawal", label: "Withdrawal" },
          { value: "investment", label: "Investment" },
          { value: "gift_card", label: "Gift card" },
          { value: "flat", label: "Flat" },
        ],
      },
      {
        name: "charge_type",
        label: "Charge type",
        type: "select",
        options: [
          { value: "fixed", label: "Fixed" },
          { value: "percent", label: "Percent" },
        ],
      },
      { name: "value", label: "Value", type: "number", required: true },
      { name: "currency", label: "Currency", type: "text" },
      { name: "description", label: "Description", type: "textarea", full: true },
      { name: "is_active", label: "Enabled", type: "boolean" },
    ],
  },
  currencies: {
    table: "currencies",
    title: "Currencies",
    description: "Currencies the platform accepts and displays.",
    newLabel: "Add currency",
    columns: [
      { name: "code", label: "Code" },
      { name: "name", label: "Name" },
      { name: "rate_to_base", label: "Rate", format: "number" },
      { name: "is_base", label: "Base", format: "boolean" },
      { name: "is_active", label: "Enabled", format: "boolean" },
    ],
    fields: [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "symbol", label: "Symbol", type: "text" },
      { name: "decimals", label: "Decimal places", type: "number" },
      { name: "rate_to_base", label: "Rate to base", type: "number" },
      { name: "is_base", label: "Base currency", type: "boolean" },
      { name: "is_active", label: "Enabled", type: "boolean" },
      { name: "display_order", label: "Display order", type: "number" },
    ],
  },
};

const SETTING_DEFINITIONS = [
  { key: "company_name", label: "Company name", type: "string", group: "company" },
  { key: "company_tagline", label: "Tagline", type: "string", group: "company" },
  { key: "company_description", label: "Description", type: "textarea", group: "company" },
  { key: "company_about", label: "About text", type: "textarea", group: "company" },
  { key: "company_mission", label: "Mission", type: "textarea", group: "company" },
  { key: "company_email", label: "Contact email", type: "string", group: "company" },
  { key: "company_phone", label: "Contact phone", type: "string", group: "company" },
  { key: "company_address", label: "Business address", type: "string", group: "company" },
  { key: "support_email", label: "Support inbox", type: "string", group: "company" },
  { key: "company_logo_url", label: "Logo path", type: "string", group: "company" },
  { key: "favicon_url", label: "Favicon path", type: "string", group: "company" },
  { key: "website_title", label: "Site title", type: "string", group: "company" },
  { key: "website_description", label: "Meta description", type: "textarea", group: "company" },
  { key: "social_links", label: "Social links", type: "json", group: "company" },

  { key: "primary_color", label: "Primary colour", type: "string", group: "appearance" },
  { key: "secondary_color", label: "Accent colour", type: "string", group: "appearance" },
  { key: "accent_color", label: "Success colour", type: "string", group: "appearance" },
  { key: "logo_variation", label: "Logo variation", type: "string", group: "appearance" },

  { key: "base_currency", label: "Base currency", type: "string", group: "financial" },
  { key: "supported_currencies", label: "Supported currencies", type: "json", group: "financial" },
  { key: "currency", label: "Display currency", type: "string", group: "financial" },
  { key: "deposit_min_amount", label: "Minimum deposit", type: "number", group: "financial" },
  { key: "deposit_max_amount", label: "Maximum deposit", type: "number", group: "financial" },
  { key: "withdrawal_min_amount", label: "Minimum withdrawal", type: "number", group: "financial" },
  { key: "withdrawal_max_amount", label: "Maximum withdrawal", type: "number", group: "financial" },
  { key: "investment_settings", label: "Investment automation", type: "json", group: "financial", hint: "auto_settle and auto_mature control scheduled processing." },
  { key: "deposit_settings", label: "Deposit settings", type: "json", group: "financial" },
  { key: "withdrawal_settings", label: "Withdrawal settings", type: "json", group: "financial" },

  { key: "email_from_name", label: "Sender name", type: "string", group: "communication" },
  { key: "email_from_address", label: "Sender address", type: "string", group: "communication" },
  { key: "email_enabled", label: "Transactional email enabled", type: "boolean", group: "communication" },
  { key: "support_reply_delay_minutes", label: "Support reminder delay (minutes)", type: "number", group: "communication" },

  { key: "hero_eyebrow", label: "Hero eyebrow", type: "string", group: "website" },
  { key: "hero_title", label: "Hero headline", type: "string", group: "website" },
  { key: "hero_subtitle", label: "Hero supporting text", type: "textarea", group: "website" },
  { key: "hero_cta_primary", label: "Primary button label", type: "string", group: "website" },
  { key: "hero_cta_secondary", label: "Secondary button label", type: "string", group: "website" },
  { key: "announcement_banner", label: "Announcement banner", type: "string", group: "website" },
  { key: "public_stats", label: "Public statistics", type: "json", group: "website", hint: "Only use figures you have verified. Leave empty to show live platform counters." },
] as const;

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const params = await searchParams;
  const tab =
    params.tab && TABS.some((entry) => entry.value === params.tab)
      ? params.tab
      : "settings";

  const supabase = createAdminClient();

  if (tab === "settings") {
    const settings = await getAllSettings();
    return (
      <>
        <PageHeader
          eyebrow="Configuration"
          title="Platform settings"
          description="Company information, appearance, financial configuration and communication. Every value here is read by the website and the application."
        />

        <nav className="mb-5 flex flex-wrap gap-1 border-b border-line" aria-label="Settings sections">
          {TABS.map((entry) => (
            <Link
              key={entry.value}
              href={`/admin/settings?tab=${entry.value}`}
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

        <SettingsEditor
          definitions={SETTING_DEFINITIONS.map((definition) => ({
            ...definition,
            type: definition.type,
          }))}
          values={settings}
        />
      </>
    );
  }

  const config = CONFIGS[tab]!;
  const { data } = await supabase
    .from(config.table)
    .select("*")
    .order("display_order", { ascending: true });

  return (
    <>
      <PageHeader
        eyebrow="Configuration"
        title="Platform settings"
        description="Payment rails, fees and currencies used by the deposit, exchange and withdrawal flows."
      />

      <nav className="mb-5 flex flex-wrap gap-1 border-b border-line" aria-label="Settings sections">
        {TABS.map((entry) => (
          <Link
            key={entry.value}
            href={`/admin/settings?tab=${entry.value}`}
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
