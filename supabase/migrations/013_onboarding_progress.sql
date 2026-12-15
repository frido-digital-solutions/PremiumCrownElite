-- ============================================================================
-- 013_onboarding_progress.sql
-- Premium Crown Elite — resumable account setup.
--
-- Adds a function that stores the answers given so far *without* completing
-- the questionnaire, so an interrupted setup can be picked up where it
-- stopped. It never replaces an answer already on file with an empty value,
-- because the form carries every step at once and later steps are still
-- blank while the customer is working on an earlier one.
--
-- Safe to run in the Supabase SQL Editor. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- fn_save_onboarding_progress
-- ---------------------------------------------------------------------------
create or replace function public.fn_save_onboarding_progress(
  p_user_id uuid,
  p_step    integer,
  p_answers jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_funds text[];
begin
  select coalesce(
           array(
             select jsonb_array_elements_text(
               coalesce(p_answers->'source_of_funds', '[]'::jsonb))),
           '{}'::text[])
    into v_funds;

  update public.profiles
     set phone = case when coalesce(p_answers->>'phone', '') <> ''
                      then p_answers->>'phone' else phone end,

         country = case when coalesce(p_answers->>'country', '') <> ''
                        then p_answers->>'country' else country end,

         date_of_birth = case
           when coalesce(p_answers->>'date_of_birth', '') <> ''
                and (p_answers->>'date_of_birth') ~ '^\d{4}-\d{2}-\d{2}$'
           then (p_answers->>'date_of_birth')::date
           else date_of_birth end,

         employment_status = case when coalesce(p_answers->>'employment_status', '') <> ''
                                  then p_answers->>'employment_status' else employment_status end,

         employer_name = case when coalesce(p_answers->>'employer_name', '') <> ''
                               then p_answers->>'employer_name' else employer_name end,

         occupation = case when coalesce(p_answers->>'occupation', '') <> ''
                            then p_answers->>'occupation' else occupation end,

         industry = case when coalesce(p_answers->>'industry', '') <> ''
                          then p_answers->>'industry' else industry end,

         annual_income_band = case when coalesce(p_answers->>'annual_income_band', '') <> ''
                                    then p_answers->>'annual_income_band' else annual_income_band end,

         net_worth_band = case when coalesce(p_answers->>'net_worth_band', '') <> ''
                                then p_answers->>'net_worth_band' else net_worth_band end,

         liquid_net_worth_band = case when coalesce(p_answers->>'liquid_net_worth_band', '') <> ''
                                      then p_answers->>'liquid_net_worth_band' else liquid_net_worth_band end,

         source_of_funds = case when coalesce(array_length(v_funds, 1), 0) > 0
                                 then v_funds else source_of_funds end,

         investment_objective = case when coalesce(p_answers->>'investment_objective', '') <> ''
                                      then p_answers->>'investment_objective' else investment_objective end,

         risk_tolerance = case when coalesce(p_answers->>'risk_tolerance', '') <> ''
                                then p_answers->>'risk_tolerance' else risk_tolerance end,

         investment_horizon = case when coalesce(p_answers->>'investment_horizon', '') <> ''
                                    then p_answers->>'investment_horizon' else investment_horizon end,

         investing_experience = case when coalesce(p_answers->>'investing_experience', '') <> ''
                                      then p_answers->>'investing_experience' else investing_experience end,

         intended_investment_band = case when coalesce(p_answers->>'intended_investment_band', '') <> ''
                                          then p_answers->>'intended_investment_band' else intended_investment_band end,

         referral_source = case when coalesce(p_answers->>'referral_source', '') <> ''
                                  then p_answers->>'referral_source' else referral_source end,

         referral_detail = case when coalesce(p_answers->>'referral_detail', '') <> ''
                                 then p_answers->>'referral_detail' else referral_detail end,

         onboarding_step = greatest(onboarding_step, p_step),
         onboarding_updated_at = now(),
         updated_at = now()
   where id = p_user_id;
end;
$$;

comment on function public.fn_save_onboarding_progress(uuid, integer, jsonb) is
  'Stores partial account-setup answers so a customer can resume later.';

-- ---------------------------------------------------------------------------
-- fn_complete_onboarding — hardened against an unparseable date.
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
         date_of_birth            = case
                                     when coalesce(p_answers->>'date_of_birth', '') <> ''
                                          and (p_answers->>'date_of_birth') ~ '^\d{4}-\d{2}-\d{2}$'
                                     then (p_answers->>'date_of_birth')::date
                                     else date_of_birth
                                   end,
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
revoke execute on function public.fn_save_onboarding_progress(uuid, integer, jsonb) from anon, authenticated;
revoke execute on function public.fn_complete_onboarding(uuid, jsonb) from anon, authenticated;
grant execute on function public.fn_save_onboarding_progress(uuid, integer, jsonb) to service_role;
grant execute on function public.fn_complete_onboarding(uuid, jsonb) to service_role;
