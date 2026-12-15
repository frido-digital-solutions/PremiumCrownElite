-- ============================================================================
-- 004_investment_tables.sql
-- Vertex Capital — investment plans, categories, user investments, records.
-- Safe to run in the Supabase SQL Editor. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- investment_plans
-- ---------------------------------------------------------------------------
create table if not exists public.investment_plans (
  id                    uuid primary key default gen_random_uuid(),
  slug                  text not null unique,
  name                  text not null,
  description           text not null default '',
  long_description       text,
  min_amount            numeric(20,8) not null default 0,
  max_amount            numeric(20,8),
  duration_days         integer not null default 30 check (duration_days > 0),
  return_type           public.investment_return_type not null default 'fixed',
  return_rate           numeric(10,4) not null default 0,
  return_schedule       public.return_schedule not null default 'lump_sum',
  payout_frequency_days integer,
  category_id           uuid references public.investment_categories (id) on delete set null,
  risk_level            public.risk_level not null default 'moderate',
  terms                 text,
  risk_disclosure       text,
  eligibility           text,
  status                public.plan_status not null default 'draft',
  is_public             boolean not null default false,
  requires_approval     boolean not null default false,
  display_order         integer not null default 0,
  created_by            uuid,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

comment on table public.investment_plans is
  'Configurable investment products. Only plans with status=active AND is_public=true are shown publicly.';

create index if not exists idx_plans_status on public.investment_plans (status, display_order);
create index if not exists idx_plans_category on public.investment_plans (category_id);

-- ---------------------------------------------------------------------------
-- tiered return schedules for plans with return_type = tiered
-- ---------------------------------------------------------------------------
create table if not exists public.investment_return_schedules (
  id              uuid primary key default gen_random_uuid(),
  plan_id         uuid not null references public.investment_plans (id) on delete cascade,
  tier_label      text not null,
  min_amount      numeric(20,8) not null default 0,
  max_amount      numeric(20,8),
  return_rate     numeric(10,4) not null default 0,
  lock_period_days integer,
  notes           text,
  display_order   integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists idx_return_schedules_plan on public.investment_return_schedules (plan_id);

-- ---------------------------------------------------------------------------
-- investments (user subscriptions into a plan)
-- ---------------------------------------------------------------------------
create table if not exists public.investments (
  id                    uuid primary key default gen_random_uuid(),
  reference             text not null unique,
  user_id               uuid not null references public.profiles (id) on delete cascade,
  plan_id               uuid not null references public.investment_plans (id) on delete restrict,
  amount                numeric(20,8) not null check (amount > 0),
  currency              text not null default 'USD',
  start_date            timestamptz not null default now(),
  expected_maturity_date timestamptz not null,
  actual_maturity_date  timestamptz,
  status                public.investment_status not null default 'pending',
  return_rate_applied   numeric(10,4) not null default 0,
  return_type_applied   public.investment_return_type not null default 'fixed',
  expected_return_amount numeric(20,8) not null default 0,
  realized_return_amount numeric(20,8) not null default 0,
  payout_status         text not null default 'unpaid',
  auto_renew            boolean not null default false,
  admin_notes           text,
  meta                  jsonb not null default '{}'::jsonb,
  matured_at            timestamptz,
  completed_at          timestamptz,
  cancelled_at          timestamptz,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index if not exists idx_investments_user on public.investments (user_id, created_at desc);
create index if not exists idx_investments_plan on public.investments (plan_id);
create index if not exists idx_investments_status on public.investments (status);
create index if not exists idx_investments_maturity on public.investments (status, expected_maturity_date);

-- ---------------------------------------------------------------------------
-- investment_records — per-investment event history + return ledger
-- ---------------------------------------------------------------------------
create table if not exists public.investment_records (
  id             uuid primary key default gen_random_uuid(),
  investment_id  uuid not null references public.investments (id) on delete cascade,
  event_type     text not null,       -- created | activated | matured | settled | cancelled | suspended | note
  amount         numeric(20,8),
  balance_before numeric(24,8),
  balance_after  numeric(24,8),
  return_amount  numeric(20,8),
  note           text,
  created_by     uuid,
  created_at     timestamptz not null default now()
);

create index if not exists idx_investment_records_inv on public.investment_records (investment_id, created_at desc);

-- ---------------------------------------------------------------------------
-- triggers
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['investment_plans','investment_return_schedules','investments'] loop
    execute format('drop trigger if exists trg_%1$s_updated_at on public.%1$I', t);
    execute format(
      'create trigger trg_%1$s_updated_at before update on public.%1$I
       for each row execute function public.fn_touch_updated_at()', t);
  end loop;
end;
$$;
