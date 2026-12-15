-- ============================================================================
-- 007_admin_tables.sql
-- Vertex Capital — administrators, roles/permissions, sessions, activity audit,
-- email templates and the transactional email log.
-- Safe to run in the Supabase SQL Editor. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- admin_roles
-- ---------------------------------------------------------------------------
create table if not exists public.admin_roles (
  id           uuid primary key default gen_random_uuid(),
  name         text not null unique,
  slug         text not null unique,
  description  text,
  permissions  text[] not null default '{}',
  is_system    boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

comment on table public.admin_roles is
  'Permission catalogue. Permission keys are checked by public.fn_has_permission(text).';

-- ---------------------------------------------------------------------------
-- admin_users — a dedicated administrator identity system
-- ---------------------------------------------------------------------------
create table if not exists public.admin_users (
  id            uuid primary key default gen_random_uuid(),
  email         text not null unique,
  password_hash text not null,
  full_name     text not null,
  role_id       uuid not null references public.admin_roles (id) on delete restrict,
  avatar_url    text,
  is_active     boolean not null default true,
  is_superadmin boolean not null default false,
  two_factor_enabled boolean not null default false,
  last_login_at timestamptz,
  last_login_ip inet,
  failed_logins integer not null default 0,
  locked_until  timestamptz,
  created_by    uuid,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists idx_admin_users_email on public.admin_users (lower(email));

-- ---------------------------------------------------------------------------
-- admin_sessions
-- ---------------------------------------------------------------------------
create table if not exists public.admin_sessions (
  id             uuid primary key default gen_random_uuid(),
  admin_user_id  uuid not null references public.admin_users (id) on delete cascade,
  token_hash     text not null unique,
  expires_at     timestamptz not null,
  ip_address     inet,
  user_agent     text,
  created_at     timestamptz not null default now(),
  last_used_at   timestamptz not null default now()
);

create index if not exists idx_admin_sessions_user on public.admin_sessions (admin_user_id);
create index if not exists idx_admin_sessions_expires on public.admin_sessions (expires_at);

-- ---------------------------------------------------------------------------
-- activity_logs — full audit trail of administrator actions
-- ---------------------------------------------------------------------------
create table if not exists public.activity_logs (
  id          uuid primary key default gen_random_uuid(),
  admin_id    uuid,
  admin_email text,
  action      text not null,
  entity_type text,
  entity_id   uuid,
  description text,
  meta        jsonb not null default '{}'::jsonb,
  ip_address  inet,
  created_at  timestamptz not null default now()
);

create index if not exists idx_activity_logs_created on public.activity_logs (created_at desc);
create index if not exists idx_activity_logs_entity on public.activity_logs (entity_type, entity_id);
create index if not exists idx_activity_logs_admin on public.activity_logs (admin_id, created_at desc);

-- ---------------------------------------------------------------------------
-- email_templates — admin-editable transactional email templates
-- ---------------------------------------------------------------------------
create table if not exists public.email_templates (
  id          uuid primary key default gen_random_uuid(),
  key         text not null unique,
  name        text not null,
  category   text not null default 'general',
  subject     text not null default '',
  html_body   text not null default '',
  text_body   text,
  is_active   boolean not null default true,
  is_system   boolean not null default false,
  updated_by  uuid,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- email_logs — every outbound email attempt
-- ---------------------------------------------------------------------------
create table if not exists public.email_logs (
  id                uuid primary key default gen_random_uuid(),
  to_email          text not null,
  template_key      text not null,
  subject           text not null default '',
  status            text not null default 'queued',   -- queued | sent | failed | skipped
  provider          text not null default 'brevo',
  provider_message_id text,
  error             text,
  user_id           uuid references public.profiles (id) on delete set null,
  ticket_id         uuid references public.support_tickets (id) on delete set null,
  meta              jsonb not null default '{}'::jsonb,
  sent_at           timestamptz,
  created_at        timestamptz not null default now()
);

create index if not exists idx_email_logs_created on public.email_logs (created_at desc);
create index if not exists idx_email_logs_status on public.email_logs (status, created_at desc);
create index if not exists idx_email_logs_user on public.email_logs (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- triggers
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['admin_roles','admin_users','email_templates'] loop
    execute format('drop trigger if exists trg_%1$s_updated_at on public.%1$I', t);
    execute format(
      'create trigger trg_%1$s_updated_at before update on public.%1$I
       for each row execute function public.fn_touch_updated_at()', t);
  end loop;
end;
$$;
