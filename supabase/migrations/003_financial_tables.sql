-- ============================================================================
-- 003_financial_tables.sql
-- Vertex Capital — ledger, transactions, deposit rails, withdrawal rails.
-- Safe to run in the Supabase SQL Editor. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- transactions — every financial movement recorded here
-- ---------------------------------------------------------------------------
create table if not exists public.transactions (
  id             uuid primary key default gen_random_uuid(),
  reference      text not null unique,
  user_id        uuid not null references public.profiles (id) on delete cascade,
  type           public.tx_type not null,
  status         public.tx_status not null default 'pending',
  direction      public.tx_direction,
  amount         numeric(24,8) not null default 0,
  currency       text not null default 'USD',
  bucket         public.balance_bucket,
  description    text not null default '',
  notes          text,
  meta           jsonb not null default '{}'::jsonb,
  related_type   text,
  related_id     uuid,
  admin_id       uuid,
  created_by     uuid,
  completed_at   timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

comment on table public.transactions is
  'Immutable record of every financial event. Always paired with ledger_entries.';

create index if not exists idx_transactions_user on public.transactions (user_id, created_at desc);
create index if not exists idx_transactions_type on public.transactions (type, created_at desc);
create index if not exists idx_transactions_status on public.transactions (status);
create index if not exists idx_transactions_related on public.transactions (related_type, related_id);

-- ---------------------------------------------------------------------------
-- ledger_entries — double-entry style movement log per balance bucket
-- ---------------------------------------------------------------------------
create table if not exists public.ledger_entries (
  id             uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions (id) on delete cascade,
  user_id        uuid not null references public.profiles (id) on delete cascade,
  bucket         public.balance_bucket not null,
  direction      public.tx_direction not null,
  amount         numeric(24,8) not null check (amount > 0),
  balance_before numeric(24,8) not null default 0,
  balance_after  numeric(24,8) not null default 0,
  description    text,
  created_at     timestamptz not null default now()
);

create index if not exists idx_ledger_user on public.ledger_entries (user_id, created_at desc);
create index if not exists idx_ledger_tx on public.ledger_entries (transaction_id);

-- ---------------------------------------------------------------------------
-- deposit rails
-- ---------------------------------------------------------------------------
create table if not exists public.deposit_methods (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  slug            text not null unique,
  method_type     public.deposit_method_type not null,
  description     text,
  icon            text default 'Landmark',
  min_amount      numeric(20,8),
  max_amount      numeric(20,8),
  processing_time text,
  instructions    text,
  is_active       boolean not null default true,
  display_order   integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists public.bank_accounts (
  id               uuid primary key default gen_random_uuid(),
  deposit_method_id uuid not null references public.deposit_methods (id) on delete cascade,
  bank_name        text not null,
  account_name     text not null,
  account_number   text not null,
  routing_number   text,
  swift_code       text,
  iban             text,
  currency         text not null default 'USD',
  country          text,
  instructions     text,
  is_active        boolean not null default true,
  display_order    integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists idx_bank_accounts_method on public.bank_accounts (deposit_method_id);

create table if not exists public.crypto_networks (
  id               uuid primary key default gen_random_uuid(),
  deposit_method_id uuid not null references public.deposit_methods (id) on delete cascade,
  asset            text not null,          -- USDT, BTC, ETH ...
  network          text not null,          -- TRC20, ERC20, BTC, ETH ...
  wallet_address   text not null,
  qr_code_url      text,
  explorer_url     text,
  min_amount       numeric(20,8),
  max_amount       numeric(20,8),
  confirmations    smallint not null default 1,
  session_ttl_minutes integer not null default 30,
  instructions     text,
  is_active        boolean not null default true,
  display_order    integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists idx_crypto_networks_method on public.crypto_networks (deposit_method_id);

-- ---------------------------------------------------------------------------
-- deposit requests
-- ---------------------------------------------------------------------------
create table if not exists public.deposit_requests (
  id               uuid primary key default gen_random_uuid(),
  reference        text not null unique,
  user_id          uuid not null references public.profiles (id) on delete cascade,
  method_type      public.deposit_method_type not null,
  deposit_method_id uuid references public.deposit_methods (id) on delete set null,
  bank_account_id  uuid references public.bank_accounts (id) on delete set null,
  crypto_network_id uuid references public.crypto_networks (id) on delete set null,
  amount           numeric(20,8) not null check (amount > 0),
  paid_amount      numeric(20,8),
  currency         text not null default 'USD',
  payment_reference text,
  evidence_urls    text[] not null default '{}',
  notes            text,
  admin_notes      text,
  user_note        text,
  status           public.request_status not null default 'pending',
  verified_via     text not null default 'manual',   -- manual | blockchain
  expires_at       timestamptz,
  processed_by     uuid,
  processed_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists idx_deposit_requests_user on public.deposit_requests (user_id, created_at desc);
create index if not exists idx_deposit_requests_status on public.deposit_requests (status, created_at desc);
create index if not exists idx_deposit_requests_method on public.deposit_requests (method_type);

-- ---------------------------------------------------------------------------
-- on-chain verification records
-- ---------------------------------------------------------------------------
create table if not exists public.crypto_verifications (
  id                uuid primary key default gen_random_uuid(),
  deposit_request_id uuid not null references public.deposit_requests (id) on delete cascade,
  asset             text not null,
  network           text not null,
  tx_hash           text not null,
  confirmed_amount  numeric(24,12),
  confirmations     integer not null default 0,
  required_confirmations integer not null default 1,
  explorer_url      text,
  provider          text,
  raw_response      jsonb,
  status            public.crypto_verification_status not null default 'pending',
  verified_by       uuid,
  verified_at       timestamptz,
  created_at        timestamptz not null default now()
);

create index if not exists idx_crypto_verifications_request on public.crypto_verifications (deposit_request_id);
create unique index if not exists idx_crypto_verifications_hash on public.crypto_verifications (tx_hash);

-- ---------------------------------------------------------------------------
-- withdrawal rails
-- ---------------------------------------------------------------------------
create table if not exists public.withdrawal_methods (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  slug           text not null unique,
  method_type    text not null,                 -- bank | crypto
  network        text,
  icon           text default 'Wallet',
  currency       text not null default 'USD',
  min_amount     numeric(20,8) not null default 0,
  max_amount     numeric(20,8),
  charge_type    text not null default 'fixed',  -- fixed | percent
  charge_value   numeric(18,8) not null default 0,
  processing_info text,
  address_label  text default 'Wallet address',
  requires_address boolean not null default true,
  is_active      boolean not null default true,
  display_order  integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table if not exists public.withdrawal_requests (
  id                 uuid primary key default gen_random_uuid(),
  reference          text not null unique,
  user_id            uuid not null references public.profiles (id) on delete cascade,
  withdrawal_method_id uuid not null references public.withdrawal_methods (id) on delete restrict,
  amount             numeric(20,8) not null check (amount > 0),
  fee                 numeric(20,8) not null default 0,
  net_amount          numeric(20,8) not null,
  currency            text not null default 'USD',
  destination_details jsonb not null default '{}'::jsonb,
  payment_reference   text,
  status              public.request_status not null default 'pending',
  admin_notes         text,
  user_note           text,
  processed_by        uuid,
  processed_at        timestamptz,
  paid_at             timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists idx_withdrawal_requests_user on public.withdrawal_requests (user_id, created_at desc);
create index if not exists idx_withdrawal_requests_status on public.withdrawal_requests (status, created_at desc);

-- ---------------------------------------------------------------------------
-- triggers
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'transactions','deposit_methods','bank_accounts','crypto_networks','deposit_requests',
    'withdrawal_methods','withdrawal_requests'
  ] loop
    execute format('drop trigger if exists trg_%1$s_updated_at on public.%1$I', t);
    execute format(
      'create trigger trg_%1$s_updated_at before update on public.%1$I
       for each row execute function public.fn_touch_updated_at()', t);
  end loop;
end;
$$;
