-- ============================================================================
-- 009_database_functions.sql
-- Vertex Capital — the financial engine.
--
-- EVERY balance change in this platform flows through fn_ledger_apply().
-- No application code may write to user_accounts directly. This guarantees:
--   * every movement has a transaction record
--   * every movement has a ledger entry with balance_before / balance_after
--   * debits cannot exceed the bucket balance
--   * multi-leg events (e.g. withdrawal) move both sides atomically
--
-- Safe to run in the Supabase SQL Editor. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- fn_tx_create — open a transaction record
-- ---------------------------------------------------------------------------
create or replace function public.fn_tx_create(
  p_user_id uuid,
  p_type public.tx_type,
  p_status public.tx_status,
  p_description text,
  p_reference_type text default null,
  p_reference_id uuid default null,
  p_meta jsonb default '{}'::jsonb,
  p_created_by uuid default null
) returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_tx_id uuid;
  v_ref   text;
  v_prefix text;
begin
  v_prefix := case p_type
    when 'deposit'               then 'DEP'
    when 'gift_card_exchange'    then 'GCE'
    when 'investment_allocation' then 'INV'
    when 'investment_settlement' then 'STL'
    when 'investment_return'     then 'RET'
    when 'withdrawal'            then 'WDL'
    when 'withdrawal_fee'        then 'WFE'
    when 'refund'                then 'REF'
    when 'adjustment'            then 'ADJ'
    when 'fee'                   then 'FEE'
    when 'bonus'                 then 'BON'
    when 'chargeback'            then 'CHB'
    else 'TXN' end;

  v_ref := public.fn_next_reference(v_prefix);

  insert into public.transactions (
    reference, user_id, type, status, description,
    related_type, related_id, meta, admin_id, created_by
  )
  values (
    v_ref, p_user_id, p_type, p_status, coalesce(p_description, ''),
    p_reference_type, p_reference_id, coalesce(p_meta, '{}'::jsonb), p_created_by, p_created_by
  )
  returning id into v_tx_id;

  return v_tx_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- fn_ledger_apply — the ONLY place balances change
-- ---------------------------------------------------------------------------
create or replace function public.fn_ledger_apply(
  p_tx_id uuid,
  p_user_id uuid,
  p_bucket public.balance_bucket,
  p_direction public.tx_direction,
  p_amount numeric,
  p_description text default null
) returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_acct       public.user_accounts%rowtype;
  v_before     numeric(24,8);
  v_after      numeric(24,8);
  v_entry_id   uuid;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Ledger amount must be greater than zero (got %)', p_amount;
  end if;

  -- lock the account row so concurrent movements serialise
  select * into v_acct from public.user_accounts where user_id = p_user_id for update;
  if not found then
    raise exception 'No account found for user %', p_user_id;
  end if;

  if    p_bucket = 'available' then v_before := v_acct.available_balance;
  elsif p_bucket = 'reserved'  then v_before := v_acct.reserved_balance;
  elsif p_bucket = 'invested'  then v_before := v_acct.invested_balance;
  else v_before := v_acct.pending_balance;
  end if;

  if p_direction = 'debit' and v_before < p_amount then
    raise exception 'Insufficient % balance: available %, requested %', p_bucket, v_before, p_amount;
  end if;

  v_after := case when p_direction = 'credit' then v_before + p_amount else v_before - p_amount end;

  update public.user_accounts
     set available_balance = case when p_bucket = 'available' then v_after else available_balance end,
         reserved_balance  = case when p_bucket = 'reserved'  then v_after else reserved_balance end,
         invested_balance  = case when p_bucket = 'invested'  then v_after else invested_balance end,
         pending_balance   = case when p_bucket = 'pending'   then v_after else pending_balance end,
         updated_at = now()
   where user_id = p_user_id;

  insert into public.ledger_entries (
    transaction_id, user_id, bucket, direction, amount,
    balance_before, balance_after, description
  )
  values (
    p_tx_id, p_user_id, p_bucket, p_direction, p_amount,
    v_before, v_after, p_description
  )
  returning id into v_entry_id;

  -- keep the parent transaction's headline fields in step with its first leg
  update public.transactions t
     set amount    = case when t.amount = 0 then p_amount else t.amount end,
         direction = coalesce(t.direction, p_direction),
         bucket    = coalesce(t.bucket, p_bucket),
         updated_at = now()
   where t.id = p_tx_id;

  return v_entry_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- fn_post_entry — single leg convenience wrapper
-- ---------------------------------------------------------------------------
create or replace function public.fn_post_entry(
  p_user_id uuid,
  p_type public.tx_type,
  p_status public.tx_status,
  p_direction public.tx_direction,
  p_amount numeric,
  p_bucket public.balance_bucket,
  p_description text,
  p_reference_type text default null,
  p_reference_id uuid default null,
  p_meta jsonb default '{}'::jsonb,
  p_created_by uuid default null,
  p_tx_ref text default null
) returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_tx_id uuid;
begin
  v_tx_id := public.fn_tx_create(
    p_user_id, p_type, p_status, p_description,
    p_reference_type, p_reference_id, p_meta, p_created_by
  );

  if p_tx_ref is not null then
    update public.transactions set reference = p_tx_ref where id = v_tx_id;
  end if;

  perform public.fn_ledger_apply(v_tx_id, p_user_id, p_bucket, p_direction, p_amount, p_description);
  return v_tx_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- fn_notify — in-app notification
-- ---------------------------------------------------------------------------
create or replace function public.fn_notify(
  p_user_id uuid,
  p_type public.notification_type,
  p_title text,
  p_body text default '',
  p_link text default null,
  p_meta jsonb default '{}'::jsonb
) returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_id uuid;
begin
  insert into public.notifications (user_id, type, title, body, link, meta)
  values (p_user_id, p_type, p_title, coalesce(p_body, ''), p_link, coalesce(p_meta, '{}'::jsonb))
  returning id into v_id;
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- fn_record_status_change — audit trail
-- ---------------------------------------------------------------------------
create or replace function public.fn_record_status_change(
  p_entity_type text,
  p_entity_id uuid,
  p_from_status text,
  p_to_status text,
  p_note text default null,
  p_actor_id uuid default null,
  p_actor_type public.sender_type default 'system'
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.status_history (entity_type, entity_id, from_status, to_status, note, actor_id, actor_type)
  values (p_entity_type, p_entity_id, p_from_status, p_to_status, p_note, p_actor_id, p_actor_type);
end;
$$;

-- ---------------------------------------------------------------------------
-- fn_log_activity — administrator audit log
-- ---------------------------------------------------------------------------
create or replace function public.fn_log_activity(
  p_admin_id uuid,
  p_action text,
  p_entity_type text default null,
  p_entity_id uuid default null,
  p_description text default null,
  p_meta jsonb default '{}'::jsonb
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_email text;
begin
  if p_admin_id is not null then
    select email into v_email from public.admin_users where id = p_admin_id;
  end if;

  insert into public.activity_logs (admin_id, admin_email, action, entity_type, entity_id, description, meta)
  values (p_admin_id, v_email, p_action, p_entity_type, p_entity_id, p_description, coalesce(p_meta, '{}'::jsonb));
end;
$$;

-- ============================================================================
-- DEPOSITS
-- ============================================================================
create or replace function public.fn_process_deposit_approval(
  p_request_id uuid,
  p_approved_amount numeric,
  p_admin_id uuid,
  p_note text default null
) returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_req  public.deposit_requests%rowtype;
  v_tx   uuid;
begin
  select * into v_req from public.deposit_requests where id = p_request_id for update;
  if not found then raise exception 'Deposit request not found'; end if;
  if v_req.status not in ('pending','under_review','info_requested') then
    raise exception 'Deposit cannot be approved while in status %', v_req.status; end if;
  if p_approved_amount is null or p_approved_amount <= 0 then
    raise exception 'Approved amount must be greater than zero'; end if;

  v_tx := public.fn_tx_create(
    v_req.user_id, 'deposit', 'completed',
    'Deposit approved — reference ' || v_req.reference,
    'deposit_request', p_request_id,
    jsonb_build_object('approved_amount', p_approved_amount, 'method', v_req.method_type),
    p_admin_id
  );

  perform public.fn_ledger_apply(
    v_tx, v_req.user_id, 'available', 'credit', p_approved_amount,
    'Deposit credited to available balance'
  );

  update public.user_accounts
     set lifetime_deposited = lifetime_deposited + p_approved_amount
   where user_id = v_req.user_id;

  update public.deposit_requests
     set status = 'approved',
         paid_amount = p_approved_amount,
         admin_notes = coalesce(p_note, admin_notes),
         processed_by = p_admin_id,
         processed_at = now(),
         updated_at = now()
   where id = p_request_id;

  perform public.fn_record_status_change('deposit_request', p_request_id, v_req.status::text, 'approved', p_note, p_admin_id, 'admin');
  perform public.fn_notify(v_req.user_id, 'deposit', 'Deposit approved',
    'Your deposit of ' || p_approved_amount || ' has been approved and credited to your available balance.',
    '/dashboard/transactions', jsonb_build_object('reference', v_req.reference, 'amount', p_approved_amount));

  return v_tx;
end;
$$;

create or replace function public.fn_process_deposit_decline(
  p_request_id uuid, p_admin_id uuid, p_note text default null
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_req public.deposit_requests%rowtype;
begin
  select * into v_req from public.deposit_requests where id = p_request_id for update;
  if not found then raise exception 'Deposit request not found'; end if;
  if v_req.status in ('approved','paid','completed') then
    raise exception 'A credited deposit cannot be declined'; end if;

  update public.deposit_requests
     set status = 'declined', admin_notes = coalesce(p_note, admin_notes),
         processed_by = p_admin_id, processed_at = now(), updated_at = now()
   where id = p_request_id;

  perform public.fn_record_status_change('deposit_request', p_request_id, v_req.status::text, 'declined', p_note, p_admin_id, 'admin');
  perform public.fn_notify(v_req.user_id, 'deposit', 'Deposit declined',
    coalesce(p_note, 'Your deposit request was declined. Please contact support if you need assistance.'),
    '/dashboard/transactions', jsonb_build_object('reference', v_req.reference));
end;
$$;

create or replace function public.fn_request_deposit_info(
  p_request_id uuid, p_admin_id uuid, p_note text default null
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_req public.deposit_requests%rowtype;
begin
  select * into v_req from public.deposit_requests where id = p_request_id for update;
  if not found then raise exception 'Deposit request not found'; end if;

  update public.deposit_requests
     set status = 'info_requested', admin_notes = coalesce(p_note, admin_notes),
         processed_by = p_admin_id, processed_at = now(), updated_at = now()
   where id = p_request_id;

  perform public.fn_record_status_change('deposit_request', p_request_id, v_req.status::text, 'info_requested', p_note, p_admin_id, 'admin');
  perform public.fn_notify(v_req.user_id, 'info_requested', 'More information needed',
    coalesce(p_note, 'We need more information to complete your deposit.'),
    '/dashboard/deposit', jsonb_build_object('reference', v_req.reference));
end;
$$;

-- ============================================================================
-- GIFT CARD EXCHANGE
-- ============================================================================
create or replace function public.fn_process_giftcard_approval(
  p_request_id uuid,
  p_approved_value numeric,
  p_admin_id uuid,
  p_note text default null
) returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_req public.gift_card_exchange_requests%rowtype;
  v_tx  uuid;
begin
  select * into v_req from public.gift_card_exchange_requests where id = p_request_id for update;
  if not found then raise exception 'Gift card exchange not found'; end if;
  if v_req.status in ('approved','completed') then
    raise exception 'This exchange has already been processed'; end if;
  if p_approved_value is null or p_approved_value <= 0 then
    raise exception 'Approved value must be greater than zero'; end if;

  v_tx := public.fn_tx_create(
    v_req.user_id, 'gift_card_exchange', 'completed',
    'Gift card exchange approved — reference ' || v_req.reference,
    'gift_card_exchange_request', p_request_id,
    jsonb_build_object('approved_value', p_approved_value, 'card_value', v_req.card_value),
    p_admin_id
  );

  perform public.fn_ledger_apply(
    v_tx, v_req.user_id, 'available', 'credit', p_approved_value,
    'Gift card exchange credited to available balance'
  );

  update public.user_accounts
     set lifetime_deposited = lifetime_deposited + p_approved_value
   where user_id = v_req.user_id;

  update public.gift_card_exchange_requests
     set status = 'approved',
         approved_value = p_approved_value,
         user_note = coalesce(p_note, user_note),
         admin_notes = coalesce(p_note, admin_notes),
         processed_by = p_admin_id,
         processed_at = now(),
         updated_at = now()
   where id = p_request_id;

  perform public.fn_record_status_change('gift_card_exchange_request', p_request_id, v_req.status::text, 'approved', p_note, p_admin_id, 'admin');
  perform public.fn_notify(v_req.user_id, 'gift_card', 'Gift card exchange approved',
    'Your gift card exchange was verified and ' || p_approved_value || ' has been credited to your available balance.',
    '/dashboard/transactions', jsonb_build_object('reference', v_req.reference, 'amount', p_approved_value));

  return v_tx;
end;
$$;

create or replace function public.fn_process_giftcard_decline(
  p_request_id uuid, p_admin_id uuid, p_note text default null
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_req public.gift_card_exchange_requests%rowtype;
begin
  select * into v_req from public.gift_card_exchange_requests where id = p_request_id for update;
  if not found then raise exception 'Gift card exchange not found'; end if;
  if v_req.status in ('approved','completed') then
    raise exception 'A credited exchange cannot be declined'; end if;

  update public.gift_card_exchange_requests
     set status = 'declined', admin_notes = coalesce(p_note, admin_notes),
         processed_by = p_admin_id, processed_at = now(), updated_at = now()
   where id = p_request_id;

  perform public.fn_record_status_change('gift_card_exchange_request', p_request_id, v_req.status::text, 'declined', p_note, p_admin_id, 'admin');
  perform public.fn_notify(v_req.user_id, 'gift_card', 'Gift card exchange declined',
    coalesce(p_note, 'Your gift card exchange could not be verified.'),
    '/dashboard/gift-cards', jsonb_build_object('reference', v_req.reference));
end;
$$;

create or replace function public.fn_request_giftcard_info(
  p_request_id uuid, p_admin_id uuid, p_note text default null
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_req public.gift_card_exchange_requests%rowtype;
begin
  select * into v_req from public.gift_card_exchange_requests where id = p_request_id for update;
  if not found then raise exception 'Gift card exchange not found'; end if;

  update public.gift_card_exchange_requests
     set status = 'info_requested',
         user_note = coalesce(p_note, user_note),
         admin_notes = coalesce(p_note, admin_notes),
         info_requested_at = now(),
         processed_by = p_admin_id, processed_at = now(), updated_at = now()
   where id = p_request_id;

  perform public.fn_record_status_change('gift_card_exchange_request', p_request_id, v_req.status::text, 'info_requested', p_note, p_admin_id, 'admin');
  perform public.fn_notify(v_req.user_id, 'info_requested', 'More information needed',
    coalesce(p_note, 'We need more information to complete your gift card exchange.'),
    '/dashboard/gift-cards', jsonb_build_object('reference', v_req.reference));
end;
$$;

-- ============================================================================
-- WITHDRAWALS
-- Funds are moved from available -> reserved at request time so the same
-- balance cannot be spent twice while the withdrawal is being processed.
-- ============================================================================
create or replace function public.fn_request_withdrawal(
  p_user_id uuid,
  p_method_id uuid,
  p_amount numeric,
  p_destination jsonb,
  p_note text default null
) returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_method public.withdrawal_methods%rowtype;
  v_fee    numeric(24,8);
  v_acct   public.user_accounts%rowtype;
  v_tx     uuid;
  v_req_id uuid;
  v_ref    text;
begin
  select * into v_method from public.withdrawal_methods where id = p_method_id;
  if not found then raise exception 'Withdrawal method not found'; end if;
  if not v_method.is_active then raise exception 'This withdrawal method is not available'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Withdrawal amount must be greater than zero'; end if;
  if v_method.min_amount > 0 and p_amount < v_method.min_amount then
    raise exception 'Minimum withdrawal for this method is %', v_method.min_amount; end if;
  if v_method.max_amount is not null and p_amount > v_method.max_amount then
    raise exception 'Maximum withdrawal for this method is %', v_method.max_amount; end if;

  v_fee := case
    when v_method.charge_type = 'percent' then round(p_amount * v_method.charge_value / 100, 8)
    else v_method.charge_value end;

  select * into v_acct from public.user_accounts where user_id = p_user_id for update;
  if not found then raise exception 'Account not found'; end if;
  if v_acct.available_balance < (p_amount + v_fee) then
    raise exception 'Insufficient balance. Available %, requested %', v_acct.available_balance, p_amount + v_fee; end if;

  -- 1. create the request record
  v_ref := public.fn_next_reference('WDL');
  insert into public.withdrawal_requests (
    reference, user_id, withdrawal_method_id, amount, fee, net_amount,
    currency, destination_details, status, user_note, created_at
  )
  values (
    v_ref, p_user_id, p_method_id, p_amount, v_fee, p_amount,
    v_method.currency, coalesce(p_destination, '{}'::jsonb), 'pending', p_note, now()
  )
  returning id into v_req_id;

  -- 2. reserve the principal
  v_tx := public.fn_tx_create(
    p_user_id, 'withdrawal', 'pending',
    'Withdrawal requested — reference ' || v_ref,
    'withdrawal_request', v_req_id,
    jsonb_build_object('amount', p_amount, 'fee', v_fee, 'method', v_method.name),
    p_user_id
  );
  perform public.fn_ledger_apply(v_tx, p_user_id, 'available', 'debit', p_amount, 'Withdrawal amount reserved');
  perform public.fn_ledger_apply(v_tx, p_user_id, 'reserved', 'credit', p_amount, 'Withdrawal amount reserved');

  -- 3. charge the fee (its own transaction so it is visible in history)
  if v_fee > 0 then
    perform public.fn_post_entry(
      p_user_id, 'withdrawal_fee', 'completed', 'debit', v_fee, 'available',
      'Withdrawal fee — ' || v_method.name,
      'withdrawal_request', v_req_id,
      jsonb_build_object('fee', v_fee), p_user_id
    );
  end if;

  perform public.fn_record_status_change('withdrawal_request', v_req_id, null, 'pending', p_note, p_user_id, 'user');
  perform public.fn_notify(p_user_id, 'withdrawal', 'Withdrawal submitted',
    'Your withdrawal request has been received and is awaiting review.',
    '/dashboard/withdraw', jsonb_build_object('reference', v_ref, 'amount', p_amount, 'fee', v_fee));

  return v_req_id;
end;
$$;

create or replace function public.fn_process_withdrawal_approval(
  p_request_id uuid, p_admin_id uuid, p_note text default null
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_req public.withdrawal_requests%rowtype;
begin
  select * into v_req from public.withdrawal_requests where id = p_request_id for update;
  if not found then raise exception 'Withdrawal request not found'; end if;
  if v_req.status not in ('pending','under_review','info_requested','processing') then
    raise exception 'Withdrawal cannot be approved while in status %', v_req.status; end if;

  update public.withdrawal_requests
     set status = 'approved', admin_notes = coalesce(p_note, admin_notes),
         processed_by = p_admin_id, processed_at = now(), updated_at = now()
   where id = p_request_id;

  perform public.fn_record_status_change('withdrawal_request', p_request_id, v_req.status::text, 'approved', p_note, p_admin_id, 'admin');
  perform public.fn_notify(v_req.user_id, 'withdrawal', 'Withdrawal approved',
    coalesce(p_note, 'Your withdrawal has been approved and is being processed.'),
    '/dashboard/withdraw', jsonb_build_object('reference', v_req.reference));
end;
$$;

create or replace function public.fn_mark_withdrawal_paid(
  p_request_id uuid,
  p_payment_reference text default null,
  p_admin_id uuid default null,
  p_note text default null
) returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_req public.withdrawal_requests%rowtype;
  v_tx  uuid;
begin
  select * into v_req from public.withdrawal_requests where id = p_request_id for update;
  if not found then raise exception 'Withdrawal request not found'; end if;
  if v_req.status = 'paid' then raise exception 'This withdrawal is already marked as paid'; end if;
  if v_req.status not in ('approved','processing') then
    raise exception 'Withdrawal must be approved before it can be marked paid (current status: %)', v_req.status; end if;

  v_tx := public.fn_tx_create(
    v_req.user_id, 'withdrawal', 'completed',
    'Withdrawal paid — reference ' || v_req.reference,
    'withdrawal_request', p_request_id,
    jsonb_build_object('payment_reference', p_payment_reference, 'net_amount', v_req.net_amount),
    p_admin_id
  );
  perform public.fn_ledger_apply(v_tx, v_req.user_id, 'reserved', 'debit', v_req.net_amount, 'Withdrawal disbursed');

  update public.user_accounts
     set lifetime_withdrawn = lifetime_withdrawn + v_req.net_amount
   where user_id = v_req.user_id;

  update public.withdrawal_requests
     set status = 'paid',
         payment_reference = coalesce(p_payment_reference, payment_reference),
         admin_notes = coalesce(p_note, admin_notes),
         processed_by = p_admin_id, processed_at = now(), paid_at = now(), updated_at = now()
   where id = p_request_id;

  perform public.fn_record_status_change('withdrawal_request', p_request_id, v_req.status::text, 'paid', p_payment_reference, p_admin_id, 'admin');
  perform public.fn_notify(v_req.user_id, 'withdrawal', 'Withdrawal paid',
    'Your withdrawal of ' || v_req.net_amount || ' has been paid out.',
    '/dashboard/transactions', jsonb_build_object('reference', v_req.reference, 'amount', v_req.net_amount));

  return v_tx;
end;
$$;

create or replace function public.fn_process_withdrawal_decline(
  p_request_id uuid, p_admin_id uuid, p_note text default null
) returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_req  public.withdrawal_requests%rowtype;
  v_tx   uuid;
begin
  select * into v_req from public.withdrawal_requests where id = p_request_id for update;
  if not found then raise exception 'Withdrawal request not found'; end if;
  if v_req.status = 'paid' then raise exception 'A paid withdrawal cannot be declined'; end if;

  -- release the reserved principal back to available balance
  v_tx := public.fn_tx_create(
    v_req.user_id, 'refund', 'completed',
    'Withdrawal declined — funds returned — reference ' || v_req.reference,
    'withdrawal_request', p_request_id,
    jsonb_build_object('amount', v_req.net_amount), p_admin_id
  );
  perform public.fn_ledger_apply(v_tx, v_req.user_id, 'reserved', 'debit', v_req.net_amount, 'Reserved funds released');
  perform public.fn_ledger_apply(v_tx, v_req.user_id, 'available', 'credit', v_req.net_amount, 'Reserved funds released');

  -- return the fee as well
  if v_req.fee > 0 then
    perform public.fn_post_entry(
      v_req.user_id, 'refund', 'completed', 'credit', v_req.fee, 'available',
      'Withdrawal fee returned',
      'withdrawal_request', p_request_id,
      jsonb_build_object('fee', v_req.fee), p_admin_id
    );
  end if;

  update public.withdrawal_requests
     set status = 'declined', admin_notes = coalesce(p_note, admin_notes),
         processed_by = p_admin_id, processed_at = now(), updated_at = now()
   where id = p_request_id;

  perform public.fn_record_status_change('withdrawal_request', p_request_id, v_req.status::text, 'declined', p_note, p_admin_id, 'admin');
  perform public.fn_notify(v_req.user_id, 'withdrawal', 'Withdrawal declined',
    coalesce(p_note, 'Your withdrawal request was declined and the reserved amount has been returned to your balance.'),
    '/dashboard/transactions', jsonb_build_object('reference', v_req.reference));
end;
$$;

-- ============================================================================
-- INVESTMENTS
-- ============================================================================
create or replace function public.fn_create_investment(
  p_user_id uuid,
  p_plan_id uuid,
  p_amount numeric
) returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_plan     public.investment_plans%rowtype;
  v_tier     public.investment_return_schedules%rowtype;
  v_rate     numeric(10,4);
  v_duration integer;
  v_return   numeric(20,8);
  v_tx       uuid;
  v_inv      uuid;
  v_ref      text;
  v_status   public.investment_status;
begin
  select * into v_plan from public.investment_plans where id = p_plan_id;
  if not found then raise exception 'Investment plan not found'; end if;
  if v_plan.status <> 'active' then raise exception 'This investment plan is not currently available'; end if;
  if not v_plan.is_public then raise exception 'This investment plan is not open for subscription'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Investment amount must be greater than zero'; end if;
  if p_amount < v_plan.min_amount then raise exception 'Minimum investment for this plan is %', v_plan.min_amount; end if;
  if v_plan.max_amount is not null and p_amount > v_plan.max_amount then
    raise exception 'Maximum investment for this plan is %', v_plan.max_amount; end if;

  -- resolve the applicable return terms
  if v_plan.return_type = 'tiered' then
    select * into v_tier from public.investment_return_schedules
     where plan_id = v_plan.id
       and p_amount >= min_amount
       and (max_amount is null or p_amount <= max_amount)
     order by min_amount desc limit 1;
    if not found then raise exception 'No return tier covers an investment of %', p_amount; end if;
    v_rate     := v_tier.return_rate;
    v_duration := coalesce(v_tier.lock_period_days, v_plan.duration_days);
  else
    v_rate     := v_plan.return_rate;
    v_duration := v_plan.duration_days;
  end if;

  v_return := round(p_amount * v_rate / 100, 8);
  v_status := case when v_plan.requires_approval then 'pending'::public.investment_status else 'active'::public.investment_status end;
  v_ref    := public.fn_next_reference('INV');

  -- 1. the investment record
  insert into public.investments (
    reference, user_id, plan_id, amount, currency, start_date, expected_maturity_date,
    status, return_rate_applied, return_type_applied, expected_return_amount
  )
  values (
    v_ref, p_user_id, v_plan.id, p_amount, 'USD', now(),
    now() + make_interval(days => v_duration),
    v_status, v_rate, v_plan.return_type, v_return
  )
  returning id into v_inv;

  -- 2. move the money: available -> invested
  v_tx := public.fn_tx_create(
    p_user_id, 'investment_allocation', 'completed',
    'Investment allocated — ' || v_plan.name,
    'investment', v_inv,
    jsonb_build_object('plan', v_plan.name, 'amount', p_amount, 'rate', v_rate, 'duration_days', v_duration),
    p_user_id
  );
  perform public.fn_ledger_apply(v_tx, p_user_id, 'available', 'debit', p_amount, 'Investment allocated');
  perform public.fn_ledger_apply(v_tx, p_user_id, 'invested', 'credit', p_amount, 'Investment allocated');

  update public.user_accounts
     set lifetime_invested = lifetime_invested + p_amount
   where user_id = p_user_id;

  -- 3. activity history
  insert into public.investment_records (investment_id, event_type, amount, note, created_by)
  values (v_inv, 'created', p_amount, 'Investment of ' || p_amount || ' allocated at ' || v_rate || '% for ' || v_duration || ' days', p_user_id);

  perform public.fn_notify(p_user_id, 'investment', 'Investment created',
    'Your investment of ' || p_amount || ' in ' || v_plan.name || ' has been recorded.',
    '/dashboard/investments', jsonb_build_object('reference', v_ref, 'amount', p_amount));

  return v_inv;
end;
$$;

create or replace function public.fn_activate_investment(
  p_investment_id uuid, p_admin_id uuid default null
) returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_inv  public.investments%rowtype;
  v_plan public.investment_plans%rowtype;
  v_tx   uuid;
begin
  select * into v_inv from public.investments where id = p_investment_id for update;
  if not found then raise exception 'Investment not found'; end if;
  if v_inv.status <> 'pending' then raise exception 'Only pending investments can be activated'; end if;

  select * into v_plan from public.investment_plans where id = v_inv.plan_id;

  update public.investments
     set status = 'active',
         start_date = now(),
         expected_maturity_date = now() + make_interval(days => v_plan.duration_days),
         updated_at = now()
   where id = p_investment_id;

  insert into public.investment_records (investment_id, event_type, amount, note, created_by)
  values (p_investment_id, 'activated', v_inv.amount, 'Investment activated by administrator', p_admin_id);

  perform public.fn_record_status_change('investment', p_investment_id, 'pending', 'active', null, p_admin_id, 'admin');
  perform public.fn_notify(v_inv.user_id, 'investment', 'Investment activated',
    'Your ' || v_plan.name || ' investment is now active.',
    '/dashboard/investments', jsonb_build_object('reference', v_inv.reference));
end;
$$;

-- Maturity marks the term as complete. Settlement moves the money.
create or replace function public.fn_mature_investment(
  p_investment_id uuid, p_admin_id uuid default null
) returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_inv   public.investments%rowtype;
  v_plan  public.investment_plans%rowtype;
  v_return numeric(20,8);
begin
  select * into v_inv from public.investments where id = p_investment_id for update;
  if not found then raise exception 'Investment not found'; end if;
  if v_inv.status <> 'active' then raise exception 'Only active investments can mature'; end if;

  select * into v_plan from public.investment_plans where id = v_inv.plan_id;
  v_return := round(v_inv.amount * v_inv.return_rate_applied / 100, 8);

  update public.investments
     set status = 'matured',
         actual_maturity_date = now(),
         realized_return_amount = v_return,
         matured_at = now(),
         payout_status = 'pending_payout',
         updated_at = now()
   where id = p_investment_id;

  insert into public.investment_records (investment_id, event_type, amount, return_amount, note, created_by)
  values (p_investment_id, 'matured', v_inv.amount, v_return,
          'Term completed. Return of ' || v_return || ' due for settlement.', p_admin_id);

  perform public.fn_record_status_change('investment', p_investment_id, 'active', 'matured', null, p_admin_id, 'admin');
  perform public.fn_notify(v_inv.user_id, 'investment', 'Investment matured',
    'Your ' || v_plan.name || ' investment has matured and is awaiting settlement.',
    '/dashboard/investments', jsonb_build_object('reference', v_inv.reference, 'return', v_return));
end;
$$;

create or replace function public.fn_settle_investment(
  p_investment_id uuid, p_admin_id uuid default null
) returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_inv  public.investments%rowtype;
  v_tx   uuid;
  v_txr  uuid;
  v_ret  numeric(20,8);
begin
  select * into v_inv from public.investments where id = p_investment_id for update;
  if not found then raise exception 'Investment not found'; end if;
  if v_inv.status not in ('matured','active') then raise exception 'Only a matured investment can be settled'; end if;

  v_ret := coalesce(v_inv.realized_return_amount, 0);
  if v_inv.status = 'active' then
    v_ret := round(v_inv.amount * v_inv.return_rate_applied / 100, 8);
  end if;

  -- principal + return returns to the available balance
  v_tx := public.fn_tx_create(
    v_inv.user_id, 'investment_settlement', 'completed',
    'Investment settled — reference ' || v_inv.reference,
    'investment', p_investment_id,
    jsonb_build_object('principal', v_inv.amount, 'return', v_ret), p_admin_id
  );
  perform public.fn_ledger_apply(v_tx, v_inv.user_id, 'invested', 'debit', v_inv.amount, 'Investment principal returned');
  perform public.fn_ledger_apply(v_tx, v_inv.user_id, 'available', 'credit', v_inv.amount + v_ret, 'Investment principal and return credited');

  if v_ret > 0 then
    v_txr := public.fn_tx_create(
      v_inv.user_id, 'investment_return', 'completed',
      'Investment return — reference ' || v_inv.reference,
      'investment', p_investment_id,
      jsonb_build_object('return', v_ret, 'rate', v_inv.return_rate_applied), p_admin_id
    );
    perform public.fn_ledger_apply(v_txr, v_inv.user_id, 'available', 'credit', v_ret, 'Investment return credited');
  end if;

  update public.user_accounts
     set lifetime_returns = lifetime_returns + v_ret
   where user_id = v_inv.user_id;

  update public.investments
     set status = 'completed',
         payout_status = 'paid',
         realized_return_amount = v_ret,
         actual_maturity_date = coalesce(actual_maturity_date, now()),
         matured_at = coalesce(matured_at, now()),
         completed_at = now(),
         updated_at = now()
   where id = p_investment_id;

  insert into public.investment_records (investment_id, event_type, amount, return_amount, note, created_by)
  values (p_investment_id, 'settled', v_inv.amount, v_ret,
          'Principal of ' || v_inv.amount || ' and return of ' || v_ret || ' credited to available balance.', p_admin_id);

  perform public.fn_record_status_change('investment', p_investment_id, v_inv.status::text, 'completed', null, p_admin_id, 'admin');
  perform public.fn_notify(v_inv.user_id, 'investment', 'Investment completed',
    'Your investment has been settled. ' || v_inv.amount || ' principal and ' || v_ret || ' return have been credited.',
    '/dashboard/transactions', jsonb_build_object('reference', v_inv.reference, 'return', v_ret));

  return v_tx;
end;
$$;

create or replace function public.fn_cancel_investment(
  p_investment_id uuid, p_admin_id uuid, p_reason text default null
) returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_inv public.investments%rowtype;
  v_tx  uuid;
begin
  select * into v_inv from public.investments where id = p_investment_id for update;
  if not found then raise exception 'Investment not found'; end if;
  if v_inv.status in ('completed','cancelled') then raise exception 'This investment is already closed'; end if;

  if v_inv.status in ('active','matured','pending') then
    v_tx := public.fn_tx_create(
      v_inv.user_id, 'refund', 'completed',
      'Investment cancelled — reference ' || v_inv.reference,
      'investment', p_investment_id,
      jsonb_build_object('amount', v_inv.amount, 'reason', p_reason), p_admin_id
    );
    perform public.fn_ledger_apply(v_tx, v_inv.user_id, 'invested', 'debit', v_inv.amount, 'Investment cancelled — principal returned');
    perform public.fn_ledger_apply(v_tx, v_inv.user_id, 'available', 'credit', v_inv.amount, 'Investment cancelled — principal returned');
  end if;

  update public.investments
     set status = 'cancelled', cancelled_at = now(), admin_notes = coalesce(p_reason, admin_notes), updated_at = now()
   where id = p_investment_id;

  insert into public.investment_records (investment_id, event_type, amount, note, created_by)
  values (p_investment_id, 'cancelled', v_inv.amount, coalesce(p_reason, 'Cancelled by administrator'), p_admin_id);

  perform public.fn_record_status_change('investment', p_investment_id, v_inv.status::text, 'cancelled', p_reason, p_admin_id, 'admin');
  perform public.fn_notify(v_inv.user_id, 'investment', 'Investment cancelled',
    coalesce(p_reason, 'Your investment was cancelled and the principal returned to your balance.'),
    '/dashboard/investments', jsonb_build_object('reference', v_inv.reference));
end;
$$;

-- ============================================================================
-- ADMINISTRATIVE ADJUSTMENT
-- ============================================================================
create or replace function public.fn_admin_adjust_balance(
  p_user_id uuid,
  p_direction public.tx_direction,
  p_amount numeric,
  p_type public.tx_type default 'adjustment',
  p_reason text default null,
  p_reference text default null,
  p_admin_id uuid default null
) returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_tx uuid;
begin
  if p_amount is null or p_amount <= 0 then raise exception 'Adjustment amount must be greater than zero'; end if;

  v_tx := public.fn_tx_create(
    p_user_id, p_type, 'completed',
    coalesce(p_reason, 'Administrative adjustment'),
    'adjustment', null,
    jsonb_build_object('amount', p_amount, 'direction', p_direction, 'reason', p_reason, 'reference', p_reference),
    p_admin_id
  );
  perform public.fn_ledger_apply(v_tx, p_user_id, 'available', p_direction, p_amount, coalesce(p_reason, 'Administrative adjustment'));

  perform public.fn_log_activity(p_admin_id, 'balance.adjust', 'user_accounts', p_user_id,
    coalesce(p_reason, 'Administrative balance adjustment'),
    jsonb_build_object('amount', p_amount, 'direction', p_direction, 'reference', p_reference));

  perform public.fn_notify(p_user_id, 'account',
    case when p_direction = 'credit' then 'Account credited' else 'Account debited' end,
    coalesce(p_reason, 'Your account balance was adjusted.'),
    '/dashboard/transactions', jsonb_build_object('amount', p_amount, 'direction', p_direction));

  return v_tx;
end;
$$;

-- ============================================================================
-- AUTOMATION
-- ============================================================================
create or replace function public.fn_expire_deposit_sessions()
returns integer
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  r record;
  v_count integer := 0;
begin
  for r in
    update public.deposit_requests
       set status = 'expired', updated_at = now()
     where expires_at is not null
       and expires_at < now()
       and status in ('pending','under_review')
    returning id, user_id, reference
  loop
    v_count := v_count + 1;
    perform public.fn_record_status_change('deposit_request', r.id, 'pending', 'expired', null, null, 'system');
    perform public.fn_notify(r.user_id, 'deposit', 'Deposit session expired',
      'Your deposit session ' || r.reference || ' expired before it was confirmed. You can start a new deposit request.',
      '/dashboard/deposit', jsonb_build_object('reference', r.reference));
  end loop;
  return v_count;
end;
$$;

create or replace function public.fn_process_due_investments()
returns integer
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  r record;
  v_count integer := 0;
  v_auto_settle boolean := false;
begin
  select coalesce((value ->> 'auto_settle')::boolean, false) into v_auto_settle
    from public.platform_settings where key = 'investment_settings';

  for r in
    select id from public.investments
     where status = 'active' and expected_maturity_date <= now()
     for update skip locked
  loop
    perform public.fn_mature_investment(r.id, null);
    v_count := v_count + 1;
    if v_auto_settle then
      perform public.fn_settle_investment(r.id, null);
    end if;
  end loop;

  return v_count;
end;
$$;

-- ============================================================================
-- DASHBOARD AGGREGATES — single round trip for the user overview
-- ============================================================================
create or replace function public.fn_user_financial_summary(p_user_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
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
  -- a signed-in caller may only read their own summary
  if auth.uid() is not null and auth.uid() <> p_user_id and not public.fn_is_admin(auth.uid()) then
    raise exception 'Not authorised to read this financial summary';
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
$$;

-- ---------------------------------------------------------------------------
-- Lock down the sensitive functions for client roles
-- ---------------------------------------------------------------------------
do $$
declare
  f text;
begin
  foreach f in array array[
    'fn_tx_create','fn_ledger_apply','fn_post_entry','fn_notify','fn_record_status_change',
    'fn_log_activity','fn_process_deposit_approval','fn_process_deposit_decline',
    'fn_request_deposit_info','fn_process_giftcard_approval','fn_process_giftcard_decline',
    'fn_request_giftcard_info','fn_request_withdrawal','fn_process_withdrawal_approval',
    'fn_mark_withdrawal_paid','fn_process_withdrawal_decline','fn_create_investment',
    'fn_activate_investment','fn_mature_investment','fn_settle_investment',
    'fn_cancel_investment','fn_admin_adjust_balance','fn_expire_deposit_sessions',
    'fn_process_due_investments'
  ] loop
    execute format('revoke execute on function public.%I from public, anon, authenticated', f);
    execute format('grant execute on function public.%I to service_role', f);
  end loop;
end;
$$;

grant execute on function public.fn_user_financial_summary(uuid) to authenticated, service_role;
revoke execute on function public.fn_user_financial_summary(uuid) from anon;
