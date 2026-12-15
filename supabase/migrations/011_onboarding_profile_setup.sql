-- ============================================================================
-- 011_onboarding_profile_setup.sql
-- Premium Crown Elite — account setup questionnaire.
--
-- Adds the suitability / KYC questionnaire that a customer completes after
-- confirming their email address, plus the functions that record progress
-- and completion.
-- Safe to run in the Supabase SQL Editor. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- profiles — onboarding and suitability answers
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists onboarding_step       integer not null default 0,
  add column if not exists onboarding_completed_at timestamptz,
  add column if not exists onboarding_updated_at  timestamptz,

  add column if not exists employment_status      text,
  add column if not exists employer_name          text,
  add column if not exists occupation            text,
  add column if not exists industry              text,

  add column if not exists annual_income_band    text,
  add column if not exists net_worth_band        text,
  add column if not exists liquid_net_worth_band text,
  add column if not exists source_of_funds        text[] not null default '{}',

  add column if not exists investment_objective  text,
  add column if not exists risk_tolerance        text,
  add column if not exists investment_horizon    text,
  add column if not exists investing_experience  text,
  add column if not exists intended_investment_band text,

  add column if not exists referral_source       text,
  add column if not exists referral_detail      text,

  add column if not exists terms_accepted_at     timestamptz,
  add column if not exists marketing_opt_in      boolean not null default false;

comment on column public.profiles.onboarding_step is
  'Index of the furthest account-setup step the customer has completed (0-5).';
comment on column public.profiles.onboarding_completed_at is
  'Set when the customer finishes the account setup questionnaire.';
comment on column public.profiles.source_of_funds is
  'Selected sources of wealth/funds, e.g. employment income, savings, business income.';

-- ---------------------------------------------------------------------------
-- fn_record_onboarding_step
-- Persists the furthest completed step so the customer can resume later.
-- ---------------------------------------------------------------------------
create or replace function public.fn_record_onboarding_step(
  p_user_id uuid,
  p_step    integer
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles
     set onboarding_step       = greatest(onboarding_step, p_step),
         onboarding_updated_at = now(),
         updated_at            = now()
   where id = p_user_id;
end;
$$;

comment on function public.fn_record_onboarding_step(uuid, integer) is
  'Stores the furthest completed onboarding step for a customer.';

-- ---------------------------------------------------------------------------
-- fn_complete_onboarding
-- Writes the whole questionnaire in one transaction, stamps completion and
-- moves the account into the KYC review queue.
-- ---------------------------------------------------------------------------
create or replace function public.fn_complete_onboarding(
  p_user_id  uuid,
  p_answers  jsonb
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles;
begin
  update public.profiles
     set phone                    = nullif(coalesce(p_answers->>'phone', ''), ''),
         country                  = nullif(coalesce(p_answers->>'country', ''), ''),
         date_of_birth            = nullif(coalesce(p_answers->>'date_of_birth', ''), '')::date,
         employment_status        = nullif(coalesce(p_answers->>'employment_status', ''), ''),
         employer_name            = nullif(coalesce(p_answers->>'employer_name', ''), ''),
         occupation               = nullif(coalesce(p_answers->>'occupation', ''), ''),
         industry                 = nullif(coalesce(p_answers->>'industry', ''), ''),
         annual_income_band       = nullif(coalesce(p_answers->>'annual_income_band', ''), ''),
         net_worth_band           = nullif(coalesce(p_answers->>'net_worth_band', ''), ''),
         liquid_net_worth_band    = nullif(coalesce(p_answers->>'liquid_net_worth_band', ''), ''),
         source_of_funds          = coalesce(
                                  array(select jsonb_array_elements_text(
                                    coalesce(p_answers->'source_of_funds', '[]'::jsonb))),
                                  '{}'::text[]),
         investment_objective     = nullif(coalesce(p_answers->>'investment_objective', ''), ''),
         risk_tolerance           = nullif(coalesce(p_answers->>'risk_tolerance', ''), ''),
         investment_horizon       = nullif(coalesce(p_answers->>'investment_horizon', ''), ''),
         investing_experience     = nullif(coalesce(p_answers->>'investing_experience', ''), ''),
         intended_investment_band = nullif(coalesce(p_answers->>'intended_investment_band', ''), ''),
         referral_source          = nullif(coalesce(p_answers->>'referral_source', ''), ''),
         referral_detail          = nullif(coalesce(p_answers->>'referral_detail', ''), ''),
         marketing_opt_in         = coalesce((p_answers->>'marketing_opt_in')::boolean, false),
         terms_accepted_at        = now(),
         onboarding_step          = 5,
         onboarding_completed_at  = now(),
         onboarding_updated_at     = now(),
         kyc_status               = 'pending'::public.kyc_status,
         updated_at               = now()
   where id = p_user_id
   returning * into v_profile;

  if v_profile.id is null then
    raise exception 'Profile not found for user %', p_user_id;
  end if;

  return v_profile;
end;
$$;

comment on function public.fn_complete_onboarding(uuid, jsonb) is
  'Applies the account setup questionnaire and moves the account into KYC review.';

-- ---------------------------------------------------------------------------
-- Lock down — service role only.
-- ---------------------------------------------------------------------------
revoke execute on function public.fn_record_onboarding_step(uuid, integer) from anon, authenticated;
revoke execute on function public.fn_complete_onboarding(uuid, jsonb) from anon, authenticated;
grant execute on function public.fn_record_onboarding_step(uuid, integer) to service_role;
grant execute on function public.fn_complete_onboarding(uuid, jsonb) to service_role;
