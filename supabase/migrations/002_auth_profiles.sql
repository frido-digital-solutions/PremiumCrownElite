-- ============================================================================
-- 002_auth_profiles.sql
-- Vertex Capital — user profiles, preferences, account balances and the
-- auth.users -> profile provisioning trigger.
-- Safe to run in the Supabase SQL Editor. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id                 uuid primary key references auth.users (id) on delete cascade,
  email              text not null,
  first_name         text not null default '',
  last_name          text not null default '',
  phone              text,
  country            text,
  avatar_url         text,
  account_number     text not null default '',
  status             public.account_status not null default 'pending_verification',
  kyc_status         public.kyc_status not null default 'unverified',
  is_email_verified  boolean not null default false,
  email_verified_at  timestamptz,
  phone_verified_at  timestamptz,
  date_of_birth      date,
  address_line       text,
  city               text,
  state_region       text,
  postal_code        text,
  notification_email text,
  last_login_at      timestamptz,
  suspended_reason   text,
  metadata           jsonb not null default '{}'::jsonb,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

comment on table public.profiles is
  'Public-facing user profile. One row per auth.users record, created automatically.';

-- ---------------------------------------------------------------------------
-- user_settings
-- ---------------------------------------------------------------------------
create table if not exists public.user_settings (
  user_id               uuid primary key references public.profiles (id) on delete cascade,
  email_on_deposit      boolean not null default true,
  email_on_withdrawal   boolean not null default true,
  email_on_investment   boolean not null default true,
  email_on_gift_card    boolean not null default true,
  email_on_support      boolean not null default true,
  email_on_security     boolean not null default true,
  email_on_marketing    boolean not null default false,
  in_app_notifications  boolean not null default true,
  theme                 text not null default 'system',
  language              text not null default 'en',
  two_factor_enabled    boolean not null default false,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- user_accounts — the authoritative balance ledger (all buckets)
-- ---------------------------------------------------------------------------
create table if not exists public.user_accounts (
  user_id             uuid primary key references public.profiles (id) on delete cascade,
  currency            text not null default 'USD',
  available_balance   numeric(24,8) not null default 0 check (available_balance >= 0),
  reserved_balance    numeric(24,8) not null default 0 check (reserved_balance  >= 0),
  invested_balance    numeric(24,8) not null default 0 check (invested_balance  >= 0),
  pending_balance     numeric(24,8) not null default 0 check (pending_balance   >= 0),
  lifetime_deposited  numeric(24,8) not null default 0,
  lifetime_withdrawn  numeric(24,8) not null default 0,
  lifetime_invested   numeric(24,8) not null default 0,
  lifetime_returns    numeric(24,8) not null default 0,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

comment on table public.user_accounts is
  'Balance buckets per user. Mutated ONLY through the ledger functions in 009_database_functions.sql.';

-- ---------------------------------------------------------------------------
-- notifications
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  type       public.notification_type not null default 'system',
  title      text not null,
  body       text not null default '',
  link       text,
  meta       jsonb not null default '{}'::jsonb,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user on public.notifications (user_id, created_at desc);
create index if not exists idx_notifications_unread on public.notifications (user_id) where read_at is null;

-- ---------------------------------------------------------------------------
-- auto-provision profile + account + settings on signup
-- ---------------------------------------------------------------------------
create or replace function public.fn_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_email text;
  v_first text;
  v_last  text;
  v_phone text;
  v_country text;
  v_account_number text;
begin
  v_email     := coalesce(new.email, '');
  v_first     := coalesce(new.raw_user_meta_data ->> 'first_name', '');
  v_last      := coalesce(new.raw_user_meta_data ->> 'last_name', '');
  v_phone     := new.raw_user_meta_data ->> 'phone';
  v_country   := new.raw_user_meta_data ->> 'country';
  v_account_number := 'VC-' || upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 10));

  insert into public.profiles (
    id, email, first_name, last_name, phone, country,
    account_number, status, is_email_verified, email_verified_at
  )
  values (
    new.id, v_email, v_first, v_last, v_phone, v_country,
    v_account_number, 'pending_verification', new.email_confirmed_at is not null,
    new.email_confirmed_at
  )
  on conflict (id) do update
    set email        = excluded.email,
        first_name   = coalesce(nullif(excluded.first_name, ''), public.profiles.first_name),
        last_name    = coalesce(nullif(excluded.last_name, ''), public.profiles.last_name),
        phone        = coalesce(excluded.phone, public.profiles.phone),
        country      = coalesce(excluded.country, public.profiles.country),
        updated_at   = now();

  insert into public.user_accounts (user_id) values (new.id) on conflict (user_id) do nothing;
  insert into public.user_settings (user_id) values (new.id) on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.fn_handle_new_user();

-- ---------------------------------------------------------------------------
-- keep profile.is_email_verified in sync with auth state
-- ---------------------------------------------------------------------------
create or replace function public.fn_sync_email_verification()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  update public.profiles
     set is_email_verified = new.email_confirmed_at is not null,
         email_verified_at = new.email_confirmed_at,
         status = case
                    when new.email_confirmed_at is null then 'pending_verification'::public.account_status
                    when status = 'pending_verification' then 'active'::public.account_status
                    else status
                  end,
         updated_at = now()
   where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated
  after update of email_confirmed_at on auth.users
  for each row execute function public.fn_sync_email_verification();

-- ---------------------------------------------------------------------------
-- indexes
-- ---------------------------------------------------------------------------
create index if not exists idx_profiles_email on public.profiles (lower(email));
create index if not exists idx_profiles_status on public.profiles (status);
create index if not exists idx_profiles_created on public.profiles (created_at desc);
create index if not exists idx_profiles_country on public.profiles (country);

-- ---------------------------------------------------------------------------
-- triggers
-- ---------------------------------------------------------------------------
drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.fn_touch_updated_at();

drop trigger if exists trg_user_settings_updated_at on public.user_settings;
create trigger trg_user_settings_updated_at before update on public.user_settings
  for each row execute function public.fn_touch_updated_at();

drop trigger if exists trg_user_accounts_updated_at on public.user_accounts;
create trigger trg_user_accounts_updated_at before update on public.user_accounts
  for each row execute function public.fn_touch_updated_at();
