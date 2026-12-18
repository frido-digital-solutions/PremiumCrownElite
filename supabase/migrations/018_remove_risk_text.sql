-- Remove risk and "returns are not guaranteed" wording from live content.
-- Idempotent: safe to run more than once.

update public.services
set description = 'Subscribe to clearly defined investment plans with documented duration and return terms.',
    long_description = 'Choose a plan that matches your horizon and appetite. Every plan publishes its minimum and maximum amount, duration and applicable return before you commit, and your dashboard tracks the full life of each subscription from allocation to settlement.'
where slug = 'investment-management';

update public.investment_plans
set risk_disclosure = 'Your capital is committed for the full duration and cannot be withdrawn early unless the plan is cancelled by an administrator.'
where slug = 'starter';

update public.investment_plans
set risk_disclosure = 'Capital is committed for 90 days. Early cancellation returns principal only.'
where slug = 'growth';

update public.investment_plans
set risk_disclosure = 'Capital is committed for 180 days and early cancellation returns principal only.'
where slug = 'premium';

update public.investment_plans
set risk_disclosure = 'Capital is committed for 365 days.'
where slug = 'elite';

update public.investment_plans
set risk_disclosure = 'Capital is committed for 60 days.'
where slug = 'crypto-growth';

update public.faqs
set answer = 'Each plan publishes its duration and applicable return. The rate that applies to your subscription is recorded when the investment is created and is shown on your investment details page.'
where question = 'How are investment returns calculated?';

update public.legal_pages
set content = $terms$These terms govern your use of the Premium Crown Elite platform.

## Your account
You are responsible for the security of your login credentials and for all activity performed under your account. Tell us immediately if you believe your account has been compromised.

## Financial instructions
Instructions you submit are subject to verification. We credit funds only after the relevant instruction has been verified by an authorised administrator or, for cryptocurrency deposits, confirmed on the relevant network.

## Investment products
Each investment plan publishes its minimum and maximum amount, duration and applicable return before you subscribe. The return applicable to your subscription is recorded when the investment is created and does not change during the term.

## Fees
Fees that apply to a transaction are shown before you confirm it and are recorded in your transaction history.

## Suspension
We may suspend an account where we reasonably believe there is fraud, money laundering, a security concern or a breach of these terms.$terms$
where slug = 'terms-and-conditions';

delete from public.legal_pages where slug = 'risk-disclosure';
