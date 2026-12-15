-- ============================================================================
-- 005_gift_card_tables.sql
-- Vertex Capital — gift card brands and exchange requests.
-- Card codes / PINs are stored ENCRYPTED (AES-256-GCM, application layer).
-- Column-level access to the ciphertext is revoked in 008_rls_policies.sql,
-- so codes are only ever readable by the server-side admin processing view.
-- Safe to run in the Supabase SQL Editor. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- gift_card_brands
-- ---------------------------------------------------------------------------
create table if not exists public.gift_card_brands (
  id                     uuid primary key default gen_random_uuid(),
  name                   text not null,
  slug                   text not null unique,
  logo_url               text,
  description            text not null default '',
  countries              text[] not null default '{}',
  currencies             text[] not null default array['USD'],
  denominations          jsonb not null default '[]'::jsonb,  -- [{code,label,value}]
  card_types             jsonb not null default '[]'::jsonb,  -- [{code,label}]
  exchange_rate          numeric(18,8) not null default 1,     -- credited value per 1.00 of card
  min_value              numeric(20,8) not null default 0,
  max_value              numeric(20,8),
  required_images        smallint not null default 2,
  processing_instructions text,
  requires_code          boolean not null default true,
  requires_pin           boolean not null default false,
  is_active              boolean not null default true,
  display_order          integer not null default 0,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

comment on table public.gift_card_brands is
  'Gift card brands offered by the platform. Branded to physical/digital gift cards.';

create index if not exists idx_gift_brands_active on public.gift_card_brands (is_active, display_order);

-- ---------------------------------------------------------------------------
-- gift_card_exchange_requests
-- ---------------------------------------------------------------------------
create table if not exists public.gift_card_exchange_requests (
  id                  uuid primary key default gen_random_uuid(),
  reference           text not null unique,
  user_id             uuid not null references public.profiles (id) on delete cascade,
  brand_id            uuid not null references public.gift_card_brands (id) on delete restrict,
  card_type           text,
  denomination        text,
  card_value          numeric(20,8) not null check (card_value > 0),
  currency            text not null default 'USD',
  country             text,
  card_code_encrypted text,
  card_code_last4     text,
  card_pin_encrypted  text,
  card_pin_last4      text,
  image_urls          text[] not null default '{}',
  additional_info     text,
  exchange_rate       numeric(18,8) not null default 1,
  approved_value      numeric(20,8),
  status              public.request_status not null default 'pending',
  admin_notes         text,      -- internal only
  user_note           text,      -- visible to the user
  info_requested_at   timestamptz,
  processed_by        uuid,
  processed_at        timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

comment on table public.gift_card_exchange_requests is
  'User gift card exchange submissions. Approved value is credited to available balance on approval.';

create index if not exists idx_gift_requests_user on public.gift_card_exchange_requests (user_id, created_at desc);
create index if not exists idx_gift_requests_status on public.gift_card_exchange_requests (status, created_at desc);
create index if not exists idx_gift_requests_brand on public.gift_card_exchange_requests (brand_id);

-- ---------------------------------------------------------------------------
-- triggers
-- ---------------------------------------------------------------------------
drop trigger if exists trg_gift_card_brands_updated_at on public.gift_card_brands;
create trigger trg_gift_card_brands_updated_at before update on public.gift_card_brands
  for each row execute function public.fn_touch_updated_at();

drop trigger if exists trg_gift_requests_updated_at on public.gift_card_exchange_requests;
create trigger trg_gift_requests_updated_at before update on public.gift_card_exchange_requests
  for each row execute function public.fn_touch_updated_at();
