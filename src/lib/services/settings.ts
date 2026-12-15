import "server-only";

import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import type { PlatformSetting } from "@/lib/types";

export type SettingsMap = Record<string, unknown>;

function toMap(rows: PlatformSetting[]): SettingsMap {
  const map: SettingsMap = {};
  for (const row of rows) map[row.key] = row.value;
  return map;
}

/** All platform settings, read with the service role so nothing is hidden. */
export const getAllSettings = cache(async (): Promise<SettingsMap> => {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("platform_settings")
    .select("*")
    .order("group_name", { ascending: true });

  if (error) {
    console.error("[settings] failed to load platform_settings:", error.message);
    return {};
  }
  return toMap(data ?? []);
});

/** Settings that are safe to expose to the public website. */
export const getPublicSettings = cache(async (): Promise<SettingsMap> => {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("platform_settings")
    .select("*")
    .eq("is_public", true);

  if (error) {
    console.error("[settings] failed to load public settings:", error.message);
    return {};
  }
  return toMap(data ?? []);
});

/**
 * Read a setting with a typed default.
 * The default is used until an administrator saves a value.
 */
export async function getSetting<T>(
  key: string,
  fallback: T,
): Promise<T> {
  const map = await getAllSettings();
  const value = map[key];
  return (value === undefined || value === null ? fallback : value) as T;
}

/** Public variant — only reads publicly flagged settings. */
export async function getPublicSetting<T>(key: string, fallback: T): Promise<T> {
  const map = await getPublicSettings();
  const value = map[key];
  return (value === undefined || value === null ? fallback : value) as T;
}

/** Write (or create) a setting. */
export async function setSetting(
  key: string,
  value: unknown,
  options: { group?: string; label?: string; valueType?: string; adminId?: string } = {},
) {
  const supabase = createAdminClient();
  const { error } = await supabase.from("platform_settings").upsert(
    {
      key,
      value: value ?? {},
      group_name: options.group ?? "general",
      label: options.label ?? key,
      value_type: options.valueType ?? "string",
      updated_by: options.adminId ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" },
  );

  if (error) throw new Error(`Failed to save setting "${key}": ${error.message}`);
}

/** Company + brand identity used by the UI shell and emails. */
export async function getCompanyIdentity() {
  const settings = await getPublicSettings();

  return {
    name: (settings.company_name as string) ?? "Premium Crown Elite",
    tagline: (settings.company_tagline as string) ?? "",
    description: (settings.company_description as string) ?? "",
    about: (settings.company_about as string) ?? "",
    mission: (settings.company_mission as string) ?? "",
    email: (settings.company_email as string) ?? "fridaysimon57@gmail.com",
    phone: (settings.company_phone as string) ?? "",
    address: (settings.company_address as string) ?? "",
    logoUrl: (settings.company_logo_url as string) ?? "/logo.svg",
    siteTitle: (settings.website_title as string) ?? "Premium Crown Elite",
    siteDescription: (settings.website_description as string) ?? "",
    socialLinks: (settings.social_links as Record<string, string>) ?? {},
    primaryColor: (settings.primary_color as string) ?? "#0B1220",
    secondaryColor: (settings.secondary_color as string) ?? "#F59E0B",
    accentColor: (settings.accent_color as string) ?? "#10B981",
    settings,
  };
}

/** Read a JSON-typed setting safely. */
export function readJson<T>(value: unknown, fallback: T): T {
  if (value === undefined || value === null) return fallback;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}
