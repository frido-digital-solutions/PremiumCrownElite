-- ============================================================================
-- 020_referral_codes.sql
-- Premium Crown Elite — invitation-only registration.
--
-- Administrators generate a personal invitation for one named person. Each
-- invitation carries two secrets: a referral code and an account ID. Both are
-- emailed to the invited person and are required to open the registration
-- form. An invitation can be redeemed exactly once.
--
-- Safe to run in the Supabase SQL Editor. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- referral_codes
-- ---------------------------------------------------------------------------
create table if not exists public.referral_codes (
  id                 uuid primary key default gen_random_uuid(),
  code               text not null unique,
  account_id         text not null unique,
  full_name          text not null,
  email              text not null,
  note               text,
  created_by         uuid references public.admin_users (id) on delete set null,
  created_at         timestamptz not null default now(),
  used_at            timestamptz,
  used_by            uuid references public.profiles (id) on delete set null,
  used_by_email      text,
  revoked_at         timestamptz,
  revoked_by         uuid references public.admin_users (id) on delete set null,
  email_sent_at      timestamptz,
  email_last_sent_at timestamptz
);

comment on table public.referral_codes is
  'Personal single-use invitations. A registration requires the matching referral code and account ID pair.';

create index if not exists idx_referral_codes_created on public.referral_codes (created_at desc);
create index if not exists idx_referral_codes_email on public.referral_codes (lower(email));
create index if not exists idx_referral_codes_unused on public.referral_codes (used_at) where used_at is null;

-- Normalise stored identifiers so lookups are always exact.
create or replace function public.fn_referral_codes_normalise()
returns trigger
language plpgsql
set search_path = public, extensions
as $$
begin
  new.code := upper(trim(new.code));
  new.account_id := upper(trim(new.account_id));
  new.email := lower(trim(new.email));
  new.full_name := trim(new.full_name);
  return new;
end;
$$;

drop trigger if exists trg_referral_codes_normalise on public.referral_codes;
create trigger trg_referral_codes_normalise
  before insert or update on public.referral_codes
  for each row execute function public.fn_referral_codes_normalise();

revoke all on function public.fn_referral_codes_normalise() from public, anon, authenticated;
grant execute on function public.fn_referral_codes_normalise() to service_role;

-- ---------------------------------------------------------------------------
-- RLS / grants — service role only. No client policy exists, so the table is
-- invisible to the anonymous and signed-in customer roles.
-- ---------------------------------------------------------------------------
alter table public.referral_codes enable row level security;
revoke all on table public.referral_codes from anon, authenticated;
grant all on table public.referral_codes to service_role;

-- ---------------------------------------------------------------------------
-- fn_claim_referral_code
-- Atomically marks an invitation as used. Returns true only when the pair of
-- identifiers matches an unused, unrevoked invitation for the same email and
-- the row was actually updated by this call. Two simultaneous registrations
-- can therefore never both succeed.
-- ---------------------------------------------------------------------------
create or replace function public.fn_claim_referral_code(
  p_code text,
  p_account_id text,
  p_user_id uuid,
  p_email text
) returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_id uuid;
begin
  update public.referral_codes
     set used_at = now(),
         used_by = p_user_id,
         used_by_email = lower(trim(p_email))
   where upper(code) = upper(trim(p_code))
     and upper(account_id) = upper(trim(p_account_id))
     and lower(email) = lower(trim(p_email))
     and used_at is null
     and revoked_at is null
  returning id into v_id;

  return v_id is not null;
end;
$$;

revoke all on function public.fn_claim_referral_code(text, text, uuid, text) from public, anon, authenticated;
grant execute on function public.fn_claim_referral_code(text, text, uuid, text) to service_role;

-- ---------------------------------------------------------------------------
-- Email template registry entries. The built-in templates in the application
-- are used while html_body is empty; administrators can override them later.
-- ---------------------------------------------------------------------------
insert into public.email_templates (key, name, category, subject, html_body, text_body, is_active, is_system)
values
  ('referral_invitation', 'Referral invitation', 'account', 'Your invitation to Premium Crown Elite', '', '', true, true),
  ('account_ready', 'Account ready', 'account', 'Your Premium Crown Elite account is ready', '', '', true, true)
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- The landing page call to action now reflects the invitation-only model.
-- ---------------------------------------------------------------------------
update public.platform_settings
   set value = '"Join with a referral code"'::jsonb,
       updated_at = now()
 where key = 'hero_cta_primary'
   and value #>> '{}' = 'Create an account';
