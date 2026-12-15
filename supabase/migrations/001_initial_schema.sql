-- ============================================================================
-- 001_initial_schema.sql
-- Vertex Capital — core schema: extensions, enums, reference generator,
-- platform-wide content & configuration tables.
-- Safe to run in the Supabase SQL Editor. Idempotent.
-- ============================================================================

create extension if not exists pgcrypto with schema extensions;
create extension if not exists "uuid-ossp" with schema extensions;

-- ---------------------------------------------------------------------------
-- Enum helper (allows the migration to be re-run safely)
-- ---------------------------------------------------------------------------
create or replace function public.fn_ensure_enum(p_name text, p_values text[])
returns void
language plpgsql
as $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typname = p_name and n.nspname = 'public'
  ) then
    execute format(
      'create type public.%I as enum (%s)',
      p_name,
      (select string_agg(quote_literal(v), ',') from unnest(p_values) as v)
    );
  end if;
end;
$$;

select public.fn_ensure_enum('account_status',          array['active','suspended','pending_verification','closed']);
select public.fn_ensure_enum('kyc_status',              array['unverified','pending','verified','rejected']);
select public.fn_ensure_enum('tx_type',                 array['deposit','gift_card_exchange','investment_allocation','investment_settlement','investment_return','withdrawal','withdrawal_fee','refund','adjustment','fee','bonus','chargeback']);
select public.fn_ensure_enum('tx_status',               array['pending','processing','under_review','info_requested','approved','declined','paid','completed','failed','reversed','expired','cancelled']);
select public.fn_ensure_enum('tx_direction',            array['credit','debit']);
select public.fn_ensure_enum('balance_bucket',          array['available','reserved','invested','pending']);
select public.fn_ensure_enum('investment_status',       array['pending','active','matured','completed','cancelled','suspended']);
select public.fn_ensure_enum('investment_return_type',  array['fixed','tiered','variable']);
select public.fn_ensure_enum('return_schedule',         array['lump_sum','periodic']);
select public.fn_ensure_enum('risk_level',              array['low','moderate','high','speculative']);
select public.fn_ensure_enum('request_status',          array['pending','under_review','info_requested','approved','declined','processing','paid','expired','cancelled','completed']);
select public.fn_ensure_enum('deposit_method_type',     array['bank','crypto']);
select public.fn_ensure_enum('ticket_status',           array['open','in_progress','awaiting_user','awaiting_admin','resolved','closed']);
select public.fn_ensure_enum('ticket_priority',         array['low','normal','high','urgent']);
select public.fn_ensure_enum('sender_type',             array['user','admin','system']);
select public.fn_ensure_enum('notification_type',       array['deposit','gift_card','investment','withdrawal','support','security','system','announcement','account','info_requested']);
select public.fn_ensure_enum('plan_status',             array['draft','active','inactive','archived']);
select public.fn_ensure_enum('crypto_verification_status', array['pending','verified','failed','manual']);
select public.fn_ensure_enum('content_status',          array['draft','published','archived']);

-- ---------------------------------------------------------------------------
-- Shared trigger helpers
-- ---------------------------------------------------------------------------
create or replace function public.fn_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create sequence if not exists public.fn_ref_seq as bigint start 1;

-- Human readable business reference: PREFIX-YYMMDD-XXXXXXXX
create or replace function public.fn_next_reference(p_prefix text)
returns text
language plpgsql
as $$
declare
  v_seq bigint := nextval('public.fn_ref_seq');
begin
  return upper(p_prefix)
    || '-' || to_char(now(), 'YYMMDD')
    || '-' || lpad(to_hex(v_seq), 6, '0')
    || '-' || upper(substr(encode(gen_random_bytes(3), 'hex'), 1, 6));
end;
$$;

-- ---------------------------------------------------------------------------
-- Platform-wide key/value settings (company info, theme, fees, toggles...)
-- ---------------------------------------------------------------------------
create table if not exists public.platform_settings (
  id           uuid primary key default gen_random_uuid(),
  key          text not null unique,
  value        jsonb not null default '{}'::jsonb,
  group_name   text not null default 'general',
  label        text,
  value_type   text not null default 'string',
  description  text,
  is_public    boolean not null default false,
  updated_by   uuid,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

comment on table public.platform_settings is
  'Key/value store for company information, appearance, financial configuration and feature toggles.';

-- ---------------------------------------------------------------------------
-- Currencies
-- ---------------------------------------------------------------------------
create table if not exists public.currencies (
  id             uuid primary key default gen_random_uuid(),
  code           text not null unique,
  name           text not null,
  symbol         text not null default '$',
  decimals       smallint not null default 2,
  rate_to_base   numeric(24,10) not null default 1,
  is_base        boolean not null default false,
  is_active      boolean not null default true,
  display_order  integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Services marketed on the public website
-- ---------------------------------------------------------------------------
create table if not exists public.services (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique,
  name             text not null,
  short_name       text,
  description      text not null default '',
  long_description  text,
  icon             text not null default 'Wallet',
  features         jsonb not null default '[]'::jsonb,
  link             text,
  image_url        text,
  is_active        boolean not null default true,
  display_order    integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Legal pages (privacy, terms, risk disclosure, refund, cookie)
-- ---------------------------------------------------------------------------
create table if not exists public.legal_pages (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  title        text not null,
  content      text not null default '',
  status       public.content_status not null default 'published',
  updated_by   uuid,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Editable landing page / marketing content blocks
-- ---------------------------------------------------------------------------
create table if not exists public.website_content (
  id           uuid primary key default gen_random_uuid(),
  key          text not null unique,
  title        text,
  subtitle     text,
  body         text,
  meta         jsonb not null default '{}'::jsonb,
  page_key     text not null default 'home',
  is_active    boolean not null default true,
  updated_by   uuid,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Site-wide announcements (banner + in-app)
-- ---------------------------------------------------------------------------
create table if not exists public.announcements (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  body         text not null,
  severity     text not null default 'info',
  audience     text not null default 'all',
  link         text,
  is_active    boolean not null default true,
  starts_at    timestamptz,
  ends_at      timestamptz,
  created_by   uuid,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- FAQ
-- ---------------------------------------------------------------------------
create table if not exists public.faqs (
  id            uuid primary key default gen_random_uuid(),
  question      text not null,
  answer        text not null,
  category      text not null default 'general',
  display_order integer not null default 0,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Testimonials (admin approves before they appear publicly)
-- ---------------------------------------------------------------------------
create table if not exists public.testimonials (
  id            uuid primary key default gen_random_uuid(),
  author_name   text not null,
  author_role   text,
  author_avatar text,
  company       text,
  content       text not null,
  rating        smallint not null default 5 check (rating between 1 and 5),
  is_approved   boolean not null default false,
  is_featured   boolean not null default false,
  display_order integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Partnerships
-- ---------------------------------------------------------------------------
create table if not exists public.partnerships (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  logo_url      text,
  website_url   text,
  description   text,
  is_active     boolean not null default true,
  display_order integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Fee configuration
-- ---------------------------------------------------------------------------
create table if not exists public.fee_settings (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  scope         text not null,           -- deposit | withdrawal | investment | gift_card | flat
  charge_type   text not null default 'fixed',  -- fixed | percent
  value         numeric(18,8) not null default 0,
  min_amount    numeric(20,8),
  max_amount    numeric(20,8),
  currency      text not null default 'USD',
  description   text,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Configurable investment categories
-- ---------------------------------------------------------------------------
create table if not exists public.investment_categories (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  name          text not null,
  description   text,
  is_active     boolean not null default true,
  display_order integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Generic status change audit trail for any business entity
-- ---------------------------------------------------------------------------
create table if not exists public.status_history (
  id          uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id   uuid not null,
  from_status text,
  to_status   text not null,
  note        text,
  actor_id    uuid,
  actor_type  public.sender_type not null default 'system',
  created_at  timestamptz not null default now()
);

create index if not exists idx_status_history_entity on public.status_history (entity_type, entity_id, created_at desc);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'platform_settings','currencies','services','legal_pages','website_content','announcements',
    'faqs','testimonials','partnerships','fee_settings','investment_categories'
  ] loop
    execute format('drop trigger if exists trg_%1$s_updated_at on public.%1$I', t);
    execute format(
      'create trigger trg_%1$s_updated_at before update on public.%1$I
       for each row execute function public.fn_touch_updated_at()', t);
  end loop;
end;
$$;
