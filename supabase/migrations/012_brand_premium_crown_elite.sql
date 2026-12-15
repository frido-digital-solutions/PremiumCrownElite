-- ============================================================================
-- 012_brand_premium_crown_elite.sql
-- Premium Crown Elite — rebrand the platform content.
--
-- Renames the brand across platform settings, legal pages, email template
-- subjects and the seeded administrator identities.
-- Safe to run in the Supabase SQL Editor. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Platform settings
-- ---------------------------------------------------------------------------
update public.platform_settings
   set value = to_jsonb('Premium Crown Elite'::text), updated_at = now()
 where key = 'company_name';

update public.platform_settings
   set value = to_jsonb('Private wealth, precisely managed.'::text), updated_at = now()
 where key = 'company_tagline';

update public.platform_settings
   set value = to_jsonb('Premium Crown Elite is a private wealth platform offering managed investment products, gift card exchange, bank and cryptocurrency deposits, and full account administration.'::text),
       updated_at = now()
 where key = 'company_description';

update public.platform_settings
   set value = to_jsonb('Premium Crown Elite operates a private wealth management platform. We combine disciplined, transparently priced investment products with practical everyday money services so clients can build, manage and access their funds through a single account.'::text),
       updated_at = now()
 where key = 'company_about';

update public.platform_settings
   set value = to_jsonb('To make private wealth management transparent, accessible and genuinely useful to every client who trusts us with their capital.'::text),
       updated_at = now()
 where key = 'company_mission';

update public.platform_settings
   set value = to_jsonb('Premium Crown Elite'::text), updated_at = now()
 where key = 'email_from_name';

update public.platform_settings
   set value = to_jsonb('Premium Crown Elite — Private wealth, precisely managed.'::text),
       updated_at = now()
 where key = 'website_title';

update public.platform_settings
   set value = to_jsonb('Private wealth management, managed investment products, gift card exchange and multi-rail deposits on one professional financial platform.'::text),
       updated_at = now()
 where key = 'website_description';

update public.platform_settings
   set value = to_jsonb('PRIVATE WEALTH MANAGEMENT, BUILT TO OPERATE'::text),
       updated_at = now()
 where key = 'hero_eyebrow';

update public.platform_settings
   set value = to_jsonb('#C9A227'::text), updated_at = now()
 where key = 'secondary_color';

-- Catch any remaining reference to the previous brand name.
update public.platform_settings
   set value = replace(value::text, 'Vertex Capital', 'Premium Crown Elite')::jsonb,
       updated_at = now()
 where value::text ilike '%Vertex Capital%'
   and key not in ('company_name', 'company_tagline', 'company_description',
                   'company_about', 'company_mission', 'email_from_name',
                   'website_title', 'website_description', 'hero_eyebrow',
                   'secondary_color');

-- ---------------------------------------------------------------------------
-- Legal pages
-- ---------------------------------------------------------------------------
update public.legal_pages
   set content = replace(content, 'Vertex Capital', 'Premium Crown Elite'),
       updated_at = now()
 where content ilike '%Vertex Capital%';

update public.legal_pages
   set title = replace(title, 'Vertex Capital', 'Premium Crown Elite'),
       updated_at = now()
 where title ilike '%Vertex Capital%';

-- ---------------------------------------------------------------------------
-- Email template subjects and bodies
-- ---------------------------------------------------------------------------
update public.email_templates
   set subject = replace(subject, 'Vertex Capital', 'Premium Crown Elite'),
       updated_at = now()
 where subject ilike '%Vertex Capital%';

update public.email_templates
   set html_body = replace(html_body, 'Vertex Capital', 'Premium Crown Elite'),
       text_body = replace(text_body, 'Vertex Capital', 'Premium Crown Elite'),
       updated_at = now()
 where html_body ilike '%Vertex Capital%'
    or text_body ilike '%Vertex Capital%';

-- ---------------------------------------------------------------------------
-- Account setup confirmation template
-- ---------------------------------------------------------------------------
insert into public.email_templates (key, name, category, subject, is_active, is_system)
values (
  'account_setup_complete',
  'Account setup complete',
  'account',
  'Your Premium Crown Elite account is ready',
  true,
  true
)
on conflict (key) do update
  set subject = excluded.subject,
      name = excluded.name,
      category = excluded.category,
      updated_at = now();

-- ---------------------------------------------------------------------------
-- Seeded administrator identities
-- ---------------------------------------------------------------------------
update public.admin_users
   set email = 'admin@premiumcrownelite.com', updated_at = now()
 where email = 'admin@vertexcapital.com';

update public.admin_users
   set email = 'support@premiumcrownelite.com', updated_at = now()
 where email = 'support@vertexcapital.com';
