-- ============================================================================
-- 016_transaction_pin.sql
-- Premium Crown Elite — the customer's 4-digit transaction PIN.
--
-- The PIN authorises a withdrawal, an investment or a deposit, exactly as a
-- bank authorises a payment. Only the hash is ever stored, never the PIN
-- itself, and the table is reachable by the service role alone: a signed-in
-- customer must not be able to read or change their own PIN hash directly.
--
-- A four-digit PIN has only ten thousand possibilities, so the table also
-- carries the attempt counter and the lock-out that protects it.
--
-- Safe to run in the Supabase SQL Editor. Idempotent.
-- ============================================================================

create table if not exists public.transaction_pins (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null unique references public.profiles (id) on delete cascade,
  -- The bcrypt hash of the PIN. The PIN itself is never written down.
  pin_hash         text not null,
  failed_attempts  integer not null default 0,
  locked_until     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

comment on table public.transaction_pins is
  'Hashed 4-digit transaction PIN per customer. Service role access only.';

create index if not exists idx_transaction_pins_user
  on public.transaction_pins (user_id);

-- triggers
-- ---------------------------------------------------------------------------
drop trigger if exists trg_transaction_pins_updated_at on public.transaction_pins;
create trigger trg_transaction_pins_updated_at before update on public.transaction_pins
  for each row execute function public.fn_touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row level security
--
-- There is deliberately no policy for anon or authenticated: every read and
-- every write of a PIN hash happens inside a server action using the service
-- role, where the customer's identity is already established.
-- ---------------------------------------------------------------------------
alter table public.transaction_pins enable row level security;

revoke all on table public.transaction_pins from public;
revoke all on table public.transaction_pins from anon;
revoke all on table public.transaction_pins from authenticated;
grant all on table public.transaction_pins to service_role;

grant usage on schema public to service_role;
grant all on all sequences in schema public to service_role;
