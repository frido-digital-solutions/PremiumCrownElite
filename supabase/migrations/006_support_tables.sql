-- ============================================================================
-- 006_support_tables.sql
-- Vertex Capital — support tickets, two-way conversation messages, attachments.
-- Safe to run in the Supabase SQL Editor. Idempotent.
-- ============================================================================

create table if not exists public.support_tickets (
  id               uuid primary key default gen_random_uuid(),
  reference        text not null unique,
  -- Nullable: the public contact form creates enquiries from visitors who
  -- do not have an account yet.
  user_id          uuid references public.profiles (id) on delete cascade,
  subject          text not null,
  category         text not null default 'general',
  priority         public.ticket_priority not null default 'normal',
  status           public.ticket_status not null default 'open',
  description      text not null default '',
  assigned_to      uuid,
  last_reply_at    timestamptz,
  last_reply_by    public.sender_type,
  resolved_at      timestamptz,
  closed_at        timestamptz,
  reopened_count   integer not null default 0,
  unread_admin     integer not null default 0,
  unread_user      integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

comment on table public.support_tickets is
  'Support conversations. Messages live in support_messages and stream over Realtime.';

create index if not exists idx_tickets_user on public.support_tickets (user_id, created_at desc);
create index if not exists idx_tickets_status on public.support_tickets (status, created_at desc);
create index if not exists idx_tickets_priority on public.support_tickets (priority);
create index if not exists idx_tickets_assigned on public.support_tickets (assigned_to);

-- ---------------------------------------------------------------------------
-- support_messages — the conversation itself
-- ---------------------------------------------------------------------------
create table if not exists public.support_messages (
  id               uuid primary key default gen_random_uuid(),
  ticket_id        uuid not null references public.support_tickets (id) on delete cascade,
  sender_id        uuid,
  sender_type      public.sender_type not null default 'user',
  sender_name      text not null default '',
  body             text not null,
  is_internal_note boolean not null default false,
  read_by_user_at  timestamptz,
  read_by_admin_at timestamptz,
  created_at       timestamptz not null default now()
);

create index if not exists idx_messages_ticket on public.support_messages (ticket_id, created_at);

comment on column public.support_messages.is_internal_note is
  'Internal notes are visible to administrators only and never emailed to the user.';

-- ---------------------------------------------------------------------------
-- support_attachments
-- ---------------------------------------------------------------------------
create table if not exists public.support_attachments (
  id          uuid primary key default gen_random_uuid(),
  message_id  uuid not null references public.support_messages (id) on delete cascade,
  ticket_id   uuid not null references public.support_tickets (id) on delete cascade,
  file_name   text not null,
  file_path   text not null,
  mime_type   text,
  size_bytes  bigint,
  uploaded_by uuid,
  created_at  timestamptz not null default now()
);

create index if not exists idx_attachments_ticket on public.support_attachments (ticket_id);

-- ---------------------------------------------------------------------------
-- triggers
-- ---------------------------------------------------------------------------
drop trigger if exists trg_tickets_updated_at on public.support_tickets;
create trigger trg_tickets_updated_at before update on public.support_tickets
  for each row execute function public.fn_touch_updated_at();
