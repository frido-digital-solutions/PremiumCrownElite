-- ============================================================================
-- 014_function_privilege_hardening.sql
-- Premium Crown Elite — lock down database function execution.
--
-- PostgreSQL grants EXECUTE on a new function to PUBLIC by default. A
-- REVOKE that names only `anon` and `authenticated` therefore leaves the
-- PUBLIC grant in place, and the function stays callable by the anonymous
-- key that ships in the browser bundle.
--
-- This migration revokes the PUBLIC grant as well, so each function is
-- reachable only by the roles that genuinely need it.
--
-- Safe to run in the Supabase SQL Editor. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Platform functions — service role only.
--
-- These write to customer records, activate accounts, move money or advance
-- administrative workflows. A signed-in customer must never be able to call
-- them, directly or for somebody else's account.
-- ---------------------------------------------------------------------------
revoke execute on function public.fn_complete_onboarding(uuid, jsonb) from public, anon, authenticated;
revoke execute on function public.fn_record_onboarding_step(uuid, integer) from public, anon, authenticated;
revoke execute on function public.fn_save_onboarding_progress(uuid, integer, jsonb) from public, anon, authenticated;

grant execute on function public.fn_complete_onboarding(uuid, jsonb) to service_role;
grant execute on function public.fn_record_onboarding_step(uuid, integer) to service_role;
grant execute on function public.fn_save_onboarding_progress(uuid, integer, jsonb) to service_role;

-- ---------------------------------------------------------------------------
-- 2. Trigger and helper functions — the database calls these on its own.
-- ---------------------------------------------------------------------------
revoke execute on function public.fn_handle_new_user() from public, anon, authenticated;
revoke execute on function public.fn_sync_email_verification() from public, anon, authenticated;
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
revoke execute on function public.fn_touch_updated_at() from public, anon, authenticated;
revoke execute on function public.fn_ensure_enum(text, text[]) from public, anon, authenticated;
revoke execute on function public.fn_next_reference(text) from public, anon, authenticated;

grant execute on function public.fn_handle_new_user() to service_role;
grant execute on function public.fn_sync_email_verification() to service_role;
grant execute on function public.rls_auto_enable() to service_role;
grant execute on function public.fn_touch_updated_at() to service_role;
grant execute on function public.fn_ensure_enum(text, text[]) to service_role;
grant execute on function public.fn_next_reference(text) to service_role;

-- ---------------------------------------------------------------------------
-- 3. Administrative predicates.
--
-- These are only ever called from inside a security-definer function, so
-- revoking them from the client roles changes nothing. They stay readable by
-- the service role for console lookups.
-- ---------------------------------------------------------------------------
revoke execute on function public.fn_is_admin(uuid) from public, anon, authenticated;
revoke execute on function public.fn_has_permission(uuid, text) from public, anon, authenticated;

grant execute on function public.fn_is_admin(uuid) to service_role;
grant execute on function public.fn_has_permission(uuid, text) to service_role;

-- ---------------------------------------------------------------------------
-- 4. The customer financial summary.
--
-- A signed-in customer may read their own summary; an administrator may read
-- anybody's. The service role may read anybody's. The anonymous role may
-- read nobody's.
-- ---------------------------------------------------------------------------
revoke execute on function public.fn_user_financial_summary(uuid) from public, anon;

grant execute on function public.fn_user_financial_summary(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 5. The summary itself, with the caller check tightened.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.fn_user_financial_summary(p_user_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare
  v_acct public.user_accounts%rowtype;
  v_pending_deposits numeric(24,8);
  v_pending_withdrawals numeric(24,8);
  v_active_investments numeric(24,8);
  v_completed_investments numeric(24,8);
  v_total_invested numeric(24,8);
  v_realized_returns numeric(24,8);
  v_active_count integer;
  v_completed_count integer;
  v_pending_deposit_count integer;
  v_pending_withdrawal_count integer;
  v_pending_gift_count integer;
  v_unread_notifications integer;
begin
  -- A caller may only read their own summary. Administrators and the service
  -- role may read anybody's. An anonymous request may read nobody's.
  if auth.role() is distinct from 'service_role' then
    if auth.uid() is null
       or (auth.uid() <> p_user_id and not public.fn_is_admin(auth.uid())) then
      raise exception 'Not authorised to read this financial summary';
    end if;
  end if;

  select * into v_acct from public.user_accounts where user_id = p_user_id;
  if not found then raise exception 'Account not found'; end if;

  select coalesce(sum(amount), 0) into v_pending_deposits
    from public.deposit_requests
   where user_id = p_user_id and status in ('pending','under_review','info_requested');

  select count(*) into v_pending_deposit_count
    from public.deposit_requests
   where user_id = p_user_id and status in ('pending','under_review','info_requested');

  select coalesce(sum(net_amount), 0) into v_pending_withdrawals
    from public.withdrawal_requests
   where user_id = p_user_id and status in ('pending','under_review','info_requested','approved','processing');

  select count(*) into v_pending_withdrawal_count
    from public.withdrawal_requests
   where user_id = p_user_id and status in ('pending','under_review','info_requested','approved','processing');

  select count(*) into v_pending_gift_count
    from public.gift_card_exchange_requests
   where user_id = p_user_id and status in ('pending','under_review','info_requested');

  select coalesce(sum(amount), 0) into v_active_investments
    from public.investments where user_id = p_user_id and status in ('active','pending');

  select coalesce(sum(amount), 0) into v_completed_investments
    from public.investments where user_id = p_user_id and status = 'completed';

  select coalesce(sum(amount), 0) into v_total_invested
    from public.investments where user_id = p_user_id;

  select coalesce(sum(realized_return_amount), 0) into v_realized_returns
    from public.investments where user_id = p_user_id and status = 'completed';

  select count(*) into v_active_count
    from public.investments where user_id = p_user_id and status = 'active';

  select count(*) into v_completed_count
    from public.investments where user_id = p_user_id and status = 'completed';

  select count(*) into v_unread_notifications
    from public.notifications where user_id = p_user_id and read_at is null;

  return jsonb_build_object(
    'available_balance',  v_acct.available_balance,
    'reserved_balance',   v_acct.reserved_balance,
    'invested_balance',   v_acct.invested_balance,
    'pending_balance',    v_acct.pending_balance,
    'total_balance',      v_acct.available_balance + v_acct.reserved_balance + v_acct.invested_balance,
    'lifetime_deposited', v_acct.lifetime_deposited,
    'lifetime_withdrawn', v_acct.lifetime_withdrawn,
    'lifetime_invested',  v_acct.lifetime_invested,
    'lifetime_returns',   v_acct.lifetime_returns,
    'pending_deposits',        v_pending_deposits,
    'pending_deposit_count',   v_pending_deposit_count,
    'pending_withdrawals',     v_pending_withdrawals,
    'pending_withdrawal_count',v_pending_withdrawal_count,
    'pending_gift_count',      v_pending_gift_count,
    'active_investments',      v_active_investments,
    'active_investment_count', v_active_count,
    'completed_investments',   v_completed_investments,
    'completed_investment_count', v_completed_count,
    'total_invested',          v_total_invested,
    'realized_returns',        v_realized_returns,
    'unread_notifications',    v_unread_notifications
  );
end;
$function$;

comment on function public.fn_user_financial_summary(uuid) is
  'Returns a customer financial summary. Scoped to the caller: a customer reads their own, an administrator or the service role may read anybody''s.';
