-- ============================================================================
-- 008_rls_policies.sql
-- Vertex Capital — Row Level Security, grants and Supabase Storage buckets.
--
-- SECURITY MODEL
--   anon            -> read-only access to published public content
--   authenticated   -> read/write access to the caller's own rows only
--   service_role    -> used exclusively by server-side API routes for
--                      administrator operations and balance mutations.
--                      All admin mutations go through the application layer,
--                      which validates an admin session + permission first.
--
-- Run in the Supabase SQL Editor. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- helper functions
-- ---------------------------------------------------------------------------
create or replace function public.fn_has_permission(p_admin_id uuid, p_permission text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_ok boolean;
begin
  select coalesce(au.is_superadmin, false) or (coalesce(ar.permissions, '{}'::text[]) @> array[p_permission])
    into v_ok
  from public.admin_users au
  join public.admin_roles ar on ar.id = au.role_id
  where au.id = p_admin_id and au.is_active = true;

  return coalesce(v_ok, false);
end;
$$;

create or replace function public.fn_is_admin(p_admin_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
    where id = p_admin_id and is_active = true
  );
$$;

-- ---------------------------------------------------------------------------
-- 1. Lock down every table, then grant explicitly
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'platform_settings','currencies','services','legal_pages','website_content','announcements',
    'faqs','testimonials','partnerships','fee_settings','investment_categories','status_history',
    'profiles','user_settings','user_accounts','notifications',
    'transactions','ledger_entries','deposit_methods','bank_accounts','crypto_networks',
    'deposit_requests','crypto_verifications','withdrawal_methods','withdrawal_requests',
    'investment_plans','investment_return_schedules','investments','investment_records',
    'gift_card_brands','gift_card_exchange_requests',
    'support_tickets','support_messages','support_attachments',
    'admin_roles','admin_users','admin_sessions','activity_logs','email_templates','email_logs'
  ] loop
    execute format('revoke all on table public.%I from anon, authenticated', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- 1b. Server-side access
--
-- Every privileged read and write in the application goes through the
-- service-role client: the ledger RPCs, the administrative console, the
-- scheduled jobs and the server actions. That role therefore needs full
-- access to the schema and to every table.
--
-- This is granted explicitly instead of relying on the project's default
-- privileges, which do not always include service_role for tables created
-- through the SQL editor.
-- ---------------------------------------------------------------------------
grant usage on schema public to service_role;

do $$
declare
  t text;
begin
  foreach t in array array[
    'platform_settings','currencies','services','legal_pages','website_content','announcements',
    'faqs','testimonials','partnerships','fee_settings','investment_categories','status_history',
    'profiles','user_settings','user_accounts','notifications',
    'transactions','ledger_entries','deposit_methods','bank_accounts','crypto_networks',
    'deposit_requests','crypto_verifications','withdrawal_methods','withdrawal_requests',
    'investment_plans','investment_return_schedules','investments','investment_records',
    'gift_card_brands','gift_card_exchange_requests',
    'support_tickets','support_messages','support_attachments',
    'admin_roles','admin_users','admin_sessions','activity_logs','email_templates','email_logs'
  ] loop
    execute format('grant all on table public.%I to service_role', t);
  end loop;
end;
$$;

grant all on all sequences in schema public to service_role;

-- ---------------------------------------------------------------------------
-- 2. Public content (read-only, published rows only)
-- ---------------------------------------------------------------------------
do $$
declare
  spec text;
begin
  -- spec := 'table|condition'
  foreach spec in array array[
    'platform_settings|is_public = true',
    'currencies|is_active = true',
    'services|is_active = true',
    'legal_pages|status = ''published''',
    'website_content|is_active = true',
    'announcements|is_active = true and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at >= now())',
    'faqs|is_active = true',
    'testimonials|is_approved = true',
    'partnerships|is_active = true',
    'fee_settings|is_active = true',
    'investment_categories|is_active = true',
    'investment_plans|status = ''active'' and is_public = true',
    'deposit_methods|is_active = true',
    'bank_accounts|is_active = true',
    'crypto_networks|is_active = true',
    'withdrawal_methods|is_active = true',
    'gift_card_brands|is_active = true'
  ] loop
    execute format(
      'grant select on table public.%I to anon, authenticated', split_part(spec, '|', 1));
    execute format(
      'drop policy if exists "public read %1$s" on public.%1$I', split_part(spec, '|', 1));
    execute format(
      'create policy "public read %1$s" on public.%1$I for select to anon, authenticated using (%2$s)',
      split_part(spec, '|', 1), split_part(spec, '|', 2));
  end loop;
end;
$$;

-- Return schedules are readable when their parent plan is public/active
grant select on table public.investment_return_schedules to anon, authenticated;
drop policy if exists "public read return schedules" on public.investment_return_schedules;
create policy "public read return schedules" on public.investment_return_schedules
  for select to anon, authenticated
  using (exists (
    select 1 from public.investment_plans p
    where p.id = plan_id and p.status = 'active' and p.is_public = true
  ));

-- ---------------------------------------------------------------------------
-- 3. User-owned data
-- ---------------------------------------------------------------------------
do $$
declare
  spec text;
begin
  -- spec := 'table|condition'
  foreach spec in array array[
    'profiles|id = auth.uid()',
    'user_settings|user_id = auth.uid()',
    'user_accounts|user_id = auth.uid()',
    'transactions|user_id = auth.uid()',
    'ledger_entries|user_id = auth.uid()',
    'notifications|user_id = auth.uid()',
    'investments|user_id = auth.uid()',
    'deposit_requests|user_id = auth.uid()',
    'withdrawal_requests|user_id = auth.uid()',
    'gift_card_exchange_requests|user_id = auth.uid()',
    'support_tickets|user_id = auth.uid()'
  ] loop
    execute format('grant select on table public.%I to authenticated', split_part(spec, '|', 1));
    execute format(
      'drop policy if exists "owner read %1$s" on public.%1$I', split_part(spec, '|', 1));
    execute format(
      'create policy "owner read %1$s" on public.%1$I for select to authenticated using (%2$s)',
      split_part(spec, '|', 1), split_part(spec, '|', 2));
  end loop;
end;
$$;

-- user-writable rows
grant update on table public.profiles to authenticated;
drop policy if exists "owner update profile" on public.profiles;
create policy "owner update profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

grant update on table public.user_settings to authenticated;
drop policy if exists "owner update settings" on public.user_settings;
create policy "owner update settings" on public.user_settings
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

grant update on table public.notifications to authenticated;
drop policy if exists "owner update notifications" on public.notifications;
create policy "owner update notifications" on public.notifications
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- user insert for notifications is not needed (server creates them), but the
-- support chat needs insert for messages.
grant insert on table public.support_messages to authenticated;
drop policy if exists "user insert own ticket message" on public.support_messages;
create policy "user insert own ticket message" on public.support_messages
  for insert to authenticated
  with check (
    sender_type = 'user'
    and exists (
      select 1 from public.support_tickets t
      where t.id = ticket_id and t.user_id = auth.uid()
    )
  );

grant select on table public.support_messages to authenticated;
drop policy if exists "user read own ticket messages" on public.support_messages;
create policy "user read own ticket messages" on public.support_messages
  for select to authenticated
  using (exists (
    select 1 from public.support_tickets t
    where t.id = ticket_id and t.user_id = auth.uid()
  ));

grant select on table public.support_attachments to authenticated;
drop policy if exists "user read own ticket attachments" on public.support_attachments;
create policy "user read own ticket attachments" on public.support_attachments
  for select to authenticated
  using (exists (
    select 1 from public.support_tickets t
    where t.id = ticket_id and t.user_id = auth.uid()
  ));

grant insert on table public.support_attachments to authenticated;
drop policy if exists "user insert own ticket attachments" on public.support_attachments;
create policy "user insert own ticket attachments" on public.support_attachments
  for insert to authenticated
  with check (exists (
    select 1 from public.support_tickets t
    where t.id = ticket_id and t.user_id = auth.uid()
  ));

grant select on table public.investment_records to authenticated;
drop policy if exists "user read own investment records" on public.investment_records;
create policy "user read own investment records" on public.investment_records
  for select to authenticated
  using (exists (
    select 1 from public.investments i
    where i.id = investment_id and i.user_id = auth.uid()
  ));

grant select on table public.crypto_verifications to authenticated;
drop policy if exists "user read own crypto verifications" on public.crypto_verifications;
create policy "user read own crypto verifications" on public.crypto_verifications
  for select to authenticated
  using (exists (
    select 1 from public.deposit_requests d
    where d.id = deposit_request_id and d.user_id = auth.uid()
  ));

-- ---------------------------------------------------------------------------
-- 4. Gift card codes — column level protection
--    The encrypted code/PIN columns are NOT selectable by authenticated users.
--    Only the service-role server (admin processing view) can read them.
-- ---------------------------------------------------------------------------
revoke select on table public.gift_card_exchange_requests from anon, authenticated;
grant select (
  id, reference, user_id, brand_id, card_type, denomination, card_value, currency,
  country, card_code_last4, card_pin_last4, image_urls, additional_info,
  exchange_rate, approved_value, status, user_note, info_requested_at,
  processed_at, created_at, updated_at
) on table public.gift_card_exchange_requests to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Admin tables — no client access at all. Admin data is served through
--    server-side routes using the service role key.
-- ---------------------------------------------------------------------------
-- (already revoked above; no policies are created so RLS blocks all access)

-- ---------------------------------------------------------------------------
-- 6. Enable RLS everywhere
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'platform_settings','currencies','services','legal_pages','website_content','announcements',
    'faqs','testimonials','partnerships','fee_settings','investment_categories','status_history',
    'profiles','user_settings','user_accounts','notifications',
    'transactions','ledger_entries','deposit_methods','bank_accounts','crypto_networks',
    'deposit_requests','crypto_verifications','withdrawal_methods','withdrawal_requests',
    'investment_plans','investment_return_schedules','investments','investment_records',
    'gift_card_brands','gift_card_exchange_requests',
    'support_tickets','support_messages','support_attachments',
    'admin_roles','admin_users','admin_sessions','activity_logs','email_templates','email_logs'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. Restrict sensitive function execution
--
-- The financial functions (fn_post_entry, fn_tx_create, fn_ledger_apply and
-- the rest) are created in 009_database_functions.sql, which runs after this
-- file. Their EXECUTE privileges are therefore revoked and granted there,
-- once the functions exist. The grants applied here cover the tables.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- 8. Supabase Storage buckets
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('gift-card-evidence', 'gift-card-evidence', false, 10485760, null),
  ('deposit-evidence',   'deposit-evidence',   false, 10485760, null),
  ('support-attachments','support-attachments',false, 20971520, null),
  ('admin-uploads',      'admin-uploads',      false, 20971520, null),
  ('profile-avatars',    'profile-avatars',    true,  5242880,  null)
on conflict (id) do update set public = excluded.public;

do $$
declare
  b text;
begin
  foreach b in array array['gift-card-evidence','deposit-evidence','support-attachments','admin-uploads'] loop
    execute format('drop policy if exists "read own %1$s" on storage.objects', b);
    execute format(
      'create policy "read own %1$s" on storage.objects for select to authenticated
       using (bucket_id = %2$L and (storage.foldername(name))[1] = auth.uid()::text)', b, b);

    execute format('drop policy if exists "upload own %1$s" on storage.objects', b);
    execute format(
      'create policy "upload own %1$s" on storage.objects for insert to authenticated
       with check (bucket_id = %2$L and (storage.foldername(name))[1] = auth.uid()::text)', b, b);

    execute format('drop policy if exists "update own %1$s" on storage.objects', b);
    execute format(
      'create policy "update own %1$s" on storage.objects for update to authenticated
       using (bucket_id = %2$L and (storage.foldername(name))[1] = auth.uid()::text)', b, b);

    execute format('drop policy if exists "delete own %1$s" on storage.objects', b);
    execute format(
      'create policy "delete own %1$s" on storage.objects for delete to authenticated
       using (bucket_id = %2$L and (storage.foldername(name))[1] = auth.uid()::text)', b, b);
  end loop;
end;
$$;

-- public avatars
drop policy if exists "avatar read" on storage.objects;
create policy "avatar read" on storage.objects for select to public
  using (bucket_id = 'profile-avatars');

drop policy if exists "avatar upload" on storage.objects;
create policy "avatar upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatar update" on storage.objects;
create policy "avatar update" on storage.objects for update to authenticated
  using (bucket_id = 'profile-avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatar delete" on storage.objects;
create policy "avatar delete" on storage.objects for delete to authenticated
  using (bucket_id = 'profile-avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------------
-- 9. Realtime publication
-- ---------------------------------------------------------------------------
do $$
begin
  begin
    alter publication supabase_realtime add table public.support_messages;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.notifications;
  exception when duplicate_object then null;
  end;
end;
$$;
