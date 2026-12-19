import "server-only";

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  Faq,
  GiftCardBrand,
  InvestmentPlan,
  LegalPage,
  MarketAsset,
  Partnership,
  ServiceOffering,
  Testimonial,
} from "@/lib/types";

/**
 * Reads the public website content.
 *
 * Everything here is administered from the admin console, so the marketing
 * site always reflects the current configuration.
 */

export const getServices = cache(async (): Promise<ServiceOffering[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("services")
    .select("*")
    .eq("is_active", true)
    .order("display_order", { ascending: true });
  return (data ?? []) as ServiceOffering[];
});

export const getPublicPlans = cache(async (): Promise<InvestmentPlan[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("investment_plans")
    .select("*, category:investment_categories(*), return_schedules:investment_return_schedules(*)")
    .eq("is_public", true)
    .eq("status", "active")
    .order("display_order", { ascending: true });
  return (data ?? []) as InvestmentPlan[];
});

export const getMarketAssets = cache(async (): Promise<MarketAsset[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("market_assets")
    .select("*")
    .eq("is_public", true)
    .eq("is_active", true)
    .order("display_order", { ascending: true });
  return (data ?? []) as MarketAsset[];
});

export const getGiftCardBrands = cache(async (): Promise<GiftCardBrand[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("gift_card_brands")
    .select("*")
    .eq("is_active", true)
    .order("display_order", { ascending: true });
  return (data ?? []) as GiftCardBrand[];
});

export const getTestimonials = cache(async (): Promise<Testimonial[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("testimonials")
    .select("*")
    .eq("is_approved", true)
    .order("display_order", { ascending: true });
  return (data ?? []) as Testimonial[];
});

export const getFaqs = cache(async (): Promise<Faq[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("faqs")
    .select("*")
    .eq("is_active", true)
    .order("display_order", { ascending: true });
  return (data ?? []) as Faq[];
});

export const getPartnerships = cache(async (): Promise<Partnership[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("partnerships")
    .select("*")
    .eq("is_active", true)
    .order("display_order", { ascending: true });
  return (data ?? []) as Partnership[];
});

export const getLegalPage = cache(
  async (slug: string): Promise<LegalPage | null> => {
    const supabase = await createClient();
    const { data } = await supabase
      .from("legal_pages")
      .select("*")
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();
    return (data as LegalPage | null) ?? null;
  },
);

export const getAllLegalPages = cache(async (): Promise<LegalPage[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("legal_pages")
    .select("*")
    .eq("status", "published")
    .order("created_at", { ascending: true });
  return (data ?? []) as LegalPage[];
});

/** Active announcements for the site-wide banner. */
export const getActiveAnnouncements = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("announcements")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(3);
  return data ?? [];
});

/**
 * Platform figures published on the home page.
 *
 * Aggregates only, read with the service role because clients may not see one
 * another's rows. Nothing here identifies an account or a transaction — it is
 * the house stating what its own platform has done.
 */
export const getLandingStats = cache(async () => {
  const supabase = createAdminClient();

  const [accounts, plans, services, deposits] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase
      .from("investment_plans")
      .select("id", { count: "exact", head: true })
      .eq("is_public", true)
      .eq("status", "active"),
    supabase
      .from("services")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
    supabase
      .from("transactions")
      .select("amount")
      .eq("type", "deposit")
      .eq("status", "completed"),
  ]);

  const deposited = (deposits.data ?? []).reduce(
    (total, row) => total + Number(row.amount ?? 0),
    0,
  );

  return {
    accounts: accounts.count ?? 0,
    plans: plans.count ?? 0,
    services: services.count ?? 0,
    deposited,
  };
});

/** Live platform counters used in the statistics section. */
export const getLiveStats = cache(async () => {
  const supabase = await createClient();

  const [accounts, plans, tickets] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase
      .from("investment_plans")
      .select("id", { count: "exact", head: true })
      .eq("is_public", true)
      .eq("status", "active"),
    supabase
      .from("support_tickets")
      .select("id", { count: "exact", head: true })
      .neq("status", "closed"),
  ]);

  return {
    accounts: accounts.count ?? 0,
    plans: plans.count ?? 0,
    openTickets: tickets.count ?? 0,
  };
});
