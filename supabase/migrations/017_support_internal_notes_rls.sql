-- ============================================================================
-- 017_support_internal_notes_rls.sql
-- Premium Crown Elite — keep internal support notes away from customers.
--
-- The customer read policy on support_messages (008) matched every message in
-- the customer's own ticket, including administrator-only internal notes, so
-- a signed-in customer could read them over the API or the Realtime channel.
-- This tightens the policy so internal notes never match, and does the same
-- for any attachment that belongs to an internal note.
--
-- The application reads support data with the service role, which bypasses
-- RLS, so the administrator console is unaffected.
--
-- Safe to run in the Supabase SQL Editor. Idempotent. Runs in one transaction,
-- so there is no moment when the table has no read policy.
-- ============================================================================

begin;

drop policy if exists "user read own ticket messages" on public.support_messages;
create policy "user read own ticket messages" on public.support_messages
  for select to authenticated
  using (
    is_internal_note = false
    and exists (
      select 1 from public.support_tickets t
      where t.id = ticket_id and t.user_id = auth.uid()
    )
  );

drop policy if exists "user read own ticket attachments" on public.support_attachments;
create policy "user read own ticket attachments" on public.support_attachments
  for select to authenticated
  using (
    exists (
      select 1 from public.support_tickets t
      where t.id = ticket_id and t.user_id = auth.uid()
    )
    and exists (
      select 1 from public.support_messages m
      where m.id = message_id and m.is_internal_note = false
    )
  );

commit;
