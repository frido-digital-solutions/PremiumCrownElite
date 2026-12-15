-- ============================================================================
-- 010_seed_data.sql
-- Vertex Capital — default configuration, content and the first administrator.
--
-- Everything seeded here is EDITABLE from the admin dashboard. Nothing here
-- contains fabricated performance figures or invented partnership claims.
-- Re-running this file will NOT overwrite administrator edits for settings
-- that already exist (platform_settings is keyed and inserted with ON CONFLICT
-- DO NOTHING).
--
-- Run LAST. Safe to run in the Supabase SQL Editor. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Platform settings
-- ---------------------------------------------------------------------------
insert into public.platform_settings (key, value, group_name, label, value_type, description, is_public)
values
  -- company ---------------------------------------------------------------
  ('company_name',        '"Vertex Capital"',                        'company', 'Company name',        'string', 'Displayed in the header, footer and emails.', true),
  ('company_tagline',     '"Smart capital. Steady growth."',         'company', 'Company tagline',     'string', 'Short positioning statement.', true),
  ('company_description', '"Vertex Capital is a financial services platform offering investment management, gift card exchange, bank and cryptocurrency deposits, and account management services."', 'company', 'Company description', 'textarea', 'Used in meta descriptions and the About page.', true),
  ('company_about',       '"Vertex Capital operates a digital financial services platform. We combine disciplined investment products with practical everyday money services so clients can build, manage and access their funds through a single account."', 'company', 'About the company', 'textarea', 'About Us page body.', true),
  ('company_mission',     '"To make professional financial services transparent, accessible and genuinely useful to every client who trusts us with their capital."', 'company', 'Mission', 'textarea', 'Mission statement.', true),
  ('company_email',       '"fridaysimon57@gmail.com"',                'company', 'Contact email',       'string', 'Primary contact email.', true),
  ('company_phone',       '"+1 (000) 000-0000"',                     'company', 'Contact phone',       'string', 'Replace with the real business line.', true),
  ('company_address',     '"000 Business Avenue, Suite 000, City, Country"', 'company', 'Business address', 'string', 'Registered business address.', true),
  ('support_email',       '"fridaysimon57@gmail.com"',                'communication', 'Support inbox',  'string', 'Where new support tickets are notified.', false),
  ('company_logo_url',    '"/logo.svg"',                              'company', 'Logo',                'string', 'Path or URL of the company logo.', true),
  ('favicon_url',         '"/favicon.svg"',                          'company', 'Favicon',             'string', 'Path or URL of the favicon.', false),
  ('website_title',       '"Vertex Capital — Smart capital. Steady growth."', 'company', 'Site title', 'string', 'Browser title for public pages.', true),
  ('website_description', '"Investment management, gift card exchange and multi-rail deposits on one professional financial platform."', 'company', 'Meta description', 'textarea', 'SEO description.', true),
  ('social_links',        '{"twitter":"","linkedin":"","facebook":"","telegram":"","instagram":""}', 'company', 'Social links', 'json', 'Social profile URLs.', true),

  -- appearance -----------------------------------------------------------
  ('primary_color',       '"#0B1220"',                               'appearance', 'Primary colour',   'color', 'Base surface colour.', true),
  ('secondary_color',     '"#F59E0B"',                               'appearance', 'Accent colour',   'color', 'Accent used for highlights and CTAs.', true),
  ('accent_color',        '"#10B981"',                               'appearance', 'Success colour',  'color', 'Positive state colour.', true),
  ('logo_variation',      '"dark"',                                  'appearance', 'Logo variation',  'string', 'Which logo treatment to render.', true),

  -- financial ------------------------------------------------------------
  ('base_currency',       '"USD"',                                   'financial', 'Base currency',      'string', 'Currency all balances are held in.', false),
  ('supported_currencies','["USD","EUR","GBP","NGN"]',               'financial', 'Supported currencies', 'json', 'Currencies offered on the platform.', true),
  ('deposit_min_amount',  '10',                                      'financial', 'Minimum deposit',    'number', 'Floor for a new deposit request.', false),
  ('deposit_max_amount',  '1000000',                                 'financial', 'Maximum deposit',    'number', 'Ceiling for a new deposit request.', false),
  ('withdrawal_min_amount','20',                                     'financial', 'Minimum withdrawal', 'number', 'Floor for a new withdrawal request.', false),
  ('withdrawal_max_amount','500000',                                 'financial', 'Maximum withdrawal', 'number', 'Ceiling for a new withdrawal request.', false),
  ('currency',            '"USD"',                                   'financial', 'Display currency',   'string', 'Currency used for dashboard figures.', false),
  ('investment_settings', '{"auto_settle": false, "auto_mature": true, "require_review": false}', 'financial', 'Investment automation', 'json', 'Controls scheduled maturity and automatic settlement.', false),
  ('deposit_settings',    '{"session_ttl_minutes": 30, "require_evidence": true}', 'financial', 'Deposit settings', 'json', 'Deposit session behaviour.', false),
  ('withdrawal_settings', '{"require_review": true}',                 'financial', 'Withdrawal settings', 'json', 'Withdrawal review behaviour.', false),

  -- communication --------------------------------------------------------
  ('email_from_name',     '"Vertex Capital"',                        'communication', 'Sender name',   'string', 'Name shown in the From field.', false),
  ('email_from_address',  '"fridaysimon57@gmail.com"',                'communication', 'Sender address', 'string', 'Verified Brevo sender.', false),
  ('email_enabled',       'true',                                    'communication', 'Email enabled', 'boolean', 'Master switch for transactional email.', false),
  ('support_reply_delay_minutes', '60',                               'communication', 'Support reminder delay', 'number', 'Minutes after an admin reply before the user is emailed.', false),

  -- website --------------------------------------------------------------
  ('hero_eyebrow',        '"FINANCIAL SERVICES, BUILT TO OPERATE"',  'website', 'Hero eyebrow',     'string', 'Small label above the headline.', true),
  ('hero_title',          '"Put your capital to work, with clarity."', 'website', 'Hero headline', 'string', 'Main headline.', true),
  ('hero_subtitle',       '"Investment products with documented terms, multi-rail deposits you can track end to end, and a support desk that answers."', 'website', 'Hero supporting text', 'textarea', 'Hero supporting copy.', true),
  ('hero_cta_primary',    '"Create an account"',                     'website', 'Primary CTA',     'string', 'Primary hero button label.', true),
  ('hero_cta_secondary',  '"Explore investment plans"',              'website', 'Secondary CTA',   'string', 'Secondary hero button label.', true),
  ('announcement_banner', '""',                                       'website', 'Announcement banner', 'string', 'Optional site-wide banner text.', true),
  ('public_stats',        '[]',                                      'website', 'Public statistics', 'json', 'Approved statistics shown on the landing page.', true)
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- Currencies
-- ---------------------------------------------------------------------------
insert into public.currencies (code, name, symbol, decimals, rate_to_base, is_base, is_active, display_order)
values
  ('USD', 'US Dollar',       '$', 2, 1.0000000000, true,  true,  1),
  ('EUR', 'Euro',            '€', 2, 0.9200000000, false, true,  2),
  ('GBP', 'Pound Sterling',  '£', 2, 0.7900000000, false, true,  3),
  ('NGN', 'Nigerian Naira',  '₦', 2, 1550.00000000, false, true, 4)
on conflict (code) do nothing;

-- ---------------------------------------------------------------------------
-- Services
-- ---------------------------------------------------------------------------
insert into public.services (slug, name, short_name, description, long_description, icon, features, link, display_order)
values
  ('investment-management','Investment Management','Investments',
   'Subscribe to clearly defined investment plans with documented duration, return terms and risk disclosure.',
   'Choose a plan that matches your horizon and appetite. Every plan publishes its minimum and maximum amount, duration, applicable return and risk level before you commit, and your dashboard tracks the full life of each subscription from allocation to settlement.',
   'TrendingUp', '["Documented plan terms","Progress tracking","Maturity and settlement records","Per-investment activity history"]', '/investment-plans', 1),
  ('gift-card-exchange','Gift Card Exchange','Gift Cards',
   'Convert supported gift cards into available balance through a verified review process.',
   'Submit your card details and clear photographs, then track the review. An administrator verifies the card before any value is credited, and every approval creates a matching transaction record.',
   'Gift', '["Multiple brands","Encrypted card codes","Image evidence upload","Auditable approval trail"]', '/gift-card-exchange', 2),
  ('bank-deposits','Bank Transfer Deposits','Bank Deposits',
   'Fund your account by bank transfer using any of our published receiving accounts.',
   'Choose the account that suits you, transfer independently, then submit your payment reference and evidence. Funds are credited only after a deposit is verified and approved.',
   'Landmark', '["Multiple receiving accounts","Payment reference capture","Evidence upload","Manual verification"]', '/dashboard/deposit', 3),
  ('crypto-deposits','Cryptocurrency Deposits','Crypto',
   'Deposit with supported digital assets across the networks we publish.',
   'Each asset and network has its own receiving address, minimum and maximum, and confirmation requirement. Submit the transaction hash so the deposit can be checked against the network before it is credited.',
   'Bitcoin', '["Per-network addresses","QR codes","Transaction hash verification","Session countdowns"]', '/dashboard/deposit', 4),
  ('account-management','Account Management','Accounts',
   'One balance, one ledger, full visibility across deposits, investments and withdrawals.',
   'Available, reserved and invested balances are tracked separately so you always know what you can spend, what is committed and what has returned.',
   'Wallet', '["Separate balance buckets","Full transaction history","Real-time notifications","Exportable records"]', '/dashboard', 5),
  ('withdrawals','Withdrawal Services','Withdrawals',
   'Request payouts to a bank account or supported digital asset network.',
   'Withdrawals move into a reserved state the moment you submit, so your funds cannot be committed twice. We confirm the payment reference when the payout is actually made.',
   'Send', '["Reserved funds protection","Configurable fees and limits","Payment references","Status tracking"]', '/dashboard/withdraw', 6)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Investment categories
-- ---------------------------------------------------------------------------
insert into public.investment_categories (slug, name, description, display_order)
values
  ('stocks',        'Stocks',        'Equity exposure in listed companies.', 1),
  ('etfs',          'ETFs',          'Basket and index exposure.', 2),
  ('cryptocurrency','Cryptocurrency','Digital asset exposure.', 3),
  ('fixed-income',  'Fixed Income',  'Debt and cash-equivalent exposure.', 4),
  ('other',         'Other',         'Other approved investment categories.', 5)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Investment plans — starter tiers. Administrators edit every parameter.
-- ---------------------------------------------------------------------------
insert into public.investment_plans (
  slug, name, description, long_description, min_amount, max_amount, duration_days,
  return_type, return_rate, return_schedule, category_id, risk_level, terms, risk_disclosure,
  eligibility, status, is_public, requires_approval, display_order
)
select
  p.slug, p.name, p.description, p.long_description, p.min_amount, p.max_amount, p.duration_days,
  'fixed'::public.investment_return_type, p.return_rate, 'lump_sum'::public.return_schedule,
  (select id from public.investment_categories where slug = p.category_slug),
  p.risk_level::public.risk_level, p.terms, p.risk_disclosure, p.eligibility,
  'active'::public.plan_status, true, p.requires_approval, p.display_order
from (values
  ('starter',
   'Starter',
   'A short-horizon plan for clients building their first position.',
   'A fixed-term plan with a 30 day duration. The applicable return is fixed at subscription and shown in your investment record before the term begins.',
   100::numeric, 5000::numeric, 30,
   3.50::numeric, 'moderate', 'other',
   'The return shown is the rate applicable to your subscription at the time it is created. It is recorded on the investment and does not change during the term.',
   'Returns are not guaranteed. Your capital is committed for the full duration and cannot be withdrawn early unless the plan is cancelled by an administrator.',
   'Open to all verified account holders.', false, 1),
  ('growth',
   'Growth',
   'A balanced 90 day plan for clients building a position over a quarter.',
   'A fixed-term plan with a 90 day duration and a quarterly lump sum return calculated from the rate captured at subscription.',
   500::numeric, 25000::numeric, 90,
   6.00::numeric, 'moderate', 'etfs',
   'The return shown is the rate applicable to your subscription at the time it is created and is recorded on the investment.',
   'Returns are not guaranteed. Capital is committed for 90 days. Early cancellation returns principal only.',
   'Open to all verified account holders.', false, 2),
  ('premium',
   'Premium',
   'A 180 day plan for clients seeking longer duration and higher tiering.',
   'A fixed-term plan with a 180 day duration. Amounts above the tiered threshold use the higher applicable tier, which is resolved automatically at subscription.',
   2500::numeric, 100000::numeric, 180,
   9.00::numeric, 'moderate', 'stocks',
   'Tiers apply to the amount you invest. Your tier and rate are recorded on the investment when it is created.',
   'Returns are not guaranteed. Capital is committed for 180 days and early cancellation returns principal only.',
   'Open to all verified account holders.', false, 3),
  ('elite',
   'Elite',
   'A 365 day plan for long duration commitments.',
   'A fixed-term plan with a 365 day duration and the highest published return band on the platform.',
   10000::numeric, 500000::numeric, 365,
   13.00::numeric, 'high', 'stocks',
   'The return shown is the rate applicable to your subscription at the time it is created and is recorded on the investment.',
   'Returns are not guaranteed. Capital is committed for 365 days. This plan carries a high risk rating and may not suit short term needs.',
   'Open to all verified account holders.', true, 4),
  ('crypto-growth',
   'Crypto Growth',
   'A 60 day plan with digital asset exposure.',
   'A fixed-term plan with a 60 day duration covering an approved digital asset category.',
   500::numeric, 50000::numeric, 60,
   7.50::numeric, 'high', 'cryptocurrency',
   'The return shown is the rate applicable to your subscription at the time it is created and is recorded on the investment.',
   'Returns are not guaranteed. Digital asset exposure carries significant volatility risk. Capital is committed for 60 days.',
   'Open to all verified account holders.', true, 5)
) as p(slug, name, description, long_description, min_amount, max_amount, duration_days,
      return_rate, risk_level, category_slug, terms, risk_disclosure, eligibility,
      requires_approval, display_order)
on conflict (slug) do nothing;

-- tiered schedules for the Premium plan
insert into public.investment_return_schedules (plan_id, tier_label, min_amount, max_amount, return_rate, lock_period_days, notes, display_order)
select p.id, t.tier_label, t.min_amount, t.max_amount, t.return_rate, t.lock_period_days, t.notes, t.display_order
from (values
  ('Standard',   2500::numeric,  25000::numeric,  9.00::numeric, 180, 'Standard allocation tier.', 1),
  ('Elevated',  25000::numeric, 100000::numeric, 11.00::numeric, 180, 'Higher tier for larger allocations.', 2)
) as t(tier_label, min_amount, max_amount, return_rate, lock_period_days, notes, display_order)
join public.investment_plans p on p.slug = 'premium'
where not exists (
  select 1 from public.investment_return_schedules s where s.plan_id = p.id
);

-- ---------------------------------------------------------------------------
-- Deposit rails
-- ---------------------------------------------------------------------------
insert into public.deposit_methods (name, slug, method_type, description, icon, min_amount, max_amount, processing_time, instructions, display_order)
values
  ('Bank Transfer', 'bank-transfer', 'bank', 'Transfer from your own bank account to a Vertex Capital receiving account.', 'Landmark', 10, 1000000, '1-3 business days', 'Select the receiving account, transfer the exact amount, then submit your payment reference and evidence.', 1),
  ('Cryptocurrency', 'cryptocurrency', 'crypto', 'Deposit using a supported digital asset and network.', 'Bitcoin', 10, 1000000, 'After network confirmation', 'Send to the published address for your chosen asset and network, then submit the transaction hash.', 2)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Withdrawal rails
-- ---------------------------------------------------------------------------
insert into public.withdrawal_methods (name, slug, method_type, network, icon, currency, min_amount, max_amount, charge_type, charge_value, processing_info, address_label, requires_address, display_order)
values
  ('Bank Transfer', 'bank-transfer', 'bank', null, 'Landmark', 'USD', 20, 500000, 'fixed', 5, 'Paid to the bank account you provide. A processing reference is recorded once the transfer is sent.', 'Bank account number', true, 1),
  ('USDT — TRC20',  'usdt-trc20', 'crypto', 'TRC20', 'Wallet', 'USD', 20, 500000, 'fixed', 3, 'Sent to the TRC20 address you provide. Funds are released after the network confirms.', 'TRC20 wallet address', true, 2),
  ('USDT — ERC20',  'usdt-erc20', 'crypto', 'ERC20', 'Wallet', 'USD', 20, 500000, 'fixed', 3, 'Sent to the ERC20 address you provide. Funds are released after the network confirms.', 'ERC20 wallet address', true, 3),
  ('Bitcoin',       'bitcoin', 'crypto', 'BTC', 'Bitcoin', 'USD', 20, 500000, 'fixed', 5, 'Sent to the Bitcoin address you provide. Confirmations are required before release.', 'Bitcoin wallet address', true, 4)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Gift card brands
-- ---------------------------------------------------------------------------
insert into public.gift_card_brands (name, slug, logo_url, description, countries, currencies, denominations, card_types, exchange_rate, min_value, max_value, required_images, processing_instructions, is_active, display_order)
values
  ('Apple Gift Card', 'apple', '/brands/apple.svg', 'Apple gift cards redeemed through the App Store.', array['US','CA','GB'], array['USD','CAD','GBP'],
   '[{"code":"25","label":"$25"},{"code":"50","label":"$50"},{"code":"100","label":"$100"},{"code":"200","label":"$200"}]'::jsonb,
   '[]'::jsonb, 0.90, 5, 1000, 2, 'Upload a clear photograph of the card and the code area. The card must be sealed and unscratched.', true, 1),
  ('Google Play Gift Card', 'google-play', '/brands/google-play.svg', 'Google Play gift cards for apps, games and in-app purchases.', array['US','GB','DE'], array['USD','GBP','EUR'],
   '[{"code":"10","label":"$10"},{"code":"25","label":"$25"},{"code":"50","label":"$50"},{"code":"100","label":"$100"}]'::jsonb,
   '[]'::jsonb, 0.90, 5, 1000, 2, 'Upload a clear photograph of the card and the code area. The card must be sealed and unscratched.', true, 2),
  ('Amazon Gift Card', 'amazon', '/brands/amazon.svg', 'Amazon gift cards redeemable across the Amazon marketplace.', array['US','CA','GB','DE'], array['USD','CAD','GBP','EUR'],
   '[{"code":"10","label":"$10"},{"code":"25","label":"$25"},{"code":"50","label":"$50"},{"code":"100","label":"$100"},{"code":"250","label":"$250"}]'::jsonb,
   '[]'::jsonb, 0.88, 5, 1000, 2, 'Upload a clear photograph of the card and the code area. The card must be sealed and unscratched.', true, 3),
  ('Steam Gift Card', 'steam', '/brands/steam.svg', 'Steam wallet codes for games and platform content.', array['US','CA'], array['USD','CAD'],
   '[{"code":"5","label":"$5"},{"code":"10","label":"$10"},{"code":"20","label":"$20"},{"code":"50","label":"$50"},{"code":"100","label":"$100"}]'::jsonb,
   '[]'::jsonb, 0.85, 5, 500, 2, 'Upload the code and a photograph of the card if you have one. Steam codes are single use.', true, 4)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Fees
-- ---------------------------------------------------------------------------
insert into public.fee_settings (name, scope, charge_type, value, currency, description, is_active)
select * from (values
  ('Bank deposit fee',      'deposit',    'fixed',   0.00::numeric, 'USD', 'No fee on bank transfers.',        true),
  ('Crypto deposit fee',    'deposit',    'percent', 0.50::numeric, 'USD', 'Network and processing fee.',     true),
  ('Gift card processing',  'gift_card',  'percent', 2.00::numeric, 'USD', 'Applied to the approved value.',  true),
  ('Withdrawal fee',        'withdrawal', 'fixed',   5.00::numeric, 'USD', 'Standard processing fee.',        true)
) as f(name, scope, charge_type, value, currency, description, is_active)
where not exists (select 1 from public.fee_settings);

-- ---------------------------------------------------------------------------
-- Legal pages — written as safe starter text. Administrators rewrite these.
-- ---------------------------------------------------------------------------
insert into public.legal_pages (slug, title, content)
values
  ('privacy-policy','Privacy Policy',
   'This privacy policy explains what information Vertex Capital collects, why we collect it, and how we protect it.

## Information we collect
We collect the details you provide when you create an account, including your name, email address, phone number and country. We also record the financial activity performed on your account, such as deposits, gift card exchanges, investments and withdrawals.

## How we use your information
We use your information to operate your account, verify financial instructions, provide support and meet our legal obligations. We do not sell your personal information.

## Card and account credentials
Gift card codes and PINs are encrypted before they are stored. They are never displayed in ordinary administrative lists and are only revealed to authorised processors when a submission is being reviewed.

## Your rights
You may request access to, correction of, or deletion of your personal information by contacting our support team.

## Changes
We may update this policy to reflect changes in our services. The current version is always published here.'),
  ('terms-and-conditions','Terms and Conditions',
   'These terms govern your use of the Vertex Capital platform.

## Your account
You are responsible for the security of your login credentials and for all activity performed under your account. Tell us immediately if you believe your account has been compromised.

## Financial instructions
Instructions you submit are subject to verification. We credit funds only after the relevant instruction has been verified by an authorised administrator or, for cryptocurrency deposits, confirmed on the relevant network.

## Investment products
Each investment plan publishes its minimum and maximum amount, duration, applicable return and risk level before you subscribe. The return applicable to your subscription is recorded when the investment is created and does not change during the term.

## Returns
Returns are not guaranteed. Figures shown on a plan describe the terms applicable at the time of subscription and are not a promise of profit.

## Fees
Fees that apply to a transaction are shown before you confirm it and are recorded in your transaction history.

## Suspension
We may suspend an account where we reasonably believe there is fraud, money laundering, a security concern or a breach of these terms.'),
  ('risk-disclosure','Risk Disclosure',
   'Investment involves risk. Please read this disclosure carefully.

## Capital at risk
The value of investments can fall as well as rise. You may get back less than you invest.

## Duration commitment
Each plan has a fixed duration. Capital is committed for that period and early withdrawal is generally not available. Early cancellation, where it happens, returns principal only.

## Variable returns
Any return shown is the rate applicable to your subscription at the time it was created. It is not a guarantee of future performance.

## Digital assets
Cryptocurrency and digital asset exposure carries significant volatility and liquidity risk.

## Gift card exchange
Gift card values depend on the brand, region and denomination. The approved value reflects our verification of the card, which may differ from the face value.

## Verification
Funds are credited only after the relevant verification step. Screenshots alone are not proof of a completed payment or a redeemed card.'),
  ('refund-policy','Refund Policy',
   'How refunds are handled on Vertex Capital.

## Deposits
A deposit that has been credited to your available balance can be withdrawn subject to the normal withdrawal rules and limits. A deposit that was declined or expired is never credited, so there is nothing to refund.

## Gift card exchanges
Once a gift card exchange has been verified and credited, it is treated as a completed deposit and is handled under the normal withdrawal rules. Where a submission is declined because the card could not be verified, no funds are credited.

## Withdrawals
If a withdrawal is declined before payout, the reserved amount and any fee are returned to your available balance automatically.

## Investments
Cancelled investments return the principal amount to your available balance. Return is not paid on a cancelled investment.

## Fees
Fees charged for a withdrawal are returned if that withdrawal is declined.'),
  ('cookie-policy','Cookie Policy',
   'We use cookies and similar technologies to keep the platform secure and to understand how it is used.

## Strictly necessary cookies
These are required for sign-in, session management, CSRF protection and load balancing. The platform cannot operate correctly without them.

## Preferences
We remember interface preferences such as your chosen theme and language.

## Analytics
We use aggregate, non-identifying usage statistics to improve the platform.

## Managing cookies
You can clear or block cookies in your browser. Blocking strictly necessary cookies prevents you from signing in.')
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- FAQ
-- ---------------------------------------------------------------------------
insert into public.faqs (question, answer, category, display_order)
select * from (values
  ('How long does a deposit take to appear in my balance?',
   'Bank transfers are credited once a payment has been verified, which normally takes one to three business days. Cryptocurrency deposits are credited after the transaction is confirmed on the relevant network.',
   'deposits', 1),
  ('What happens to my gift card value?',
   'Your submission is reviewed by an administrator. The approved value is credited to your available balance and a matching transaction is created. The approved value may differ from the face value of the card.',
   'gift-cards', 2),
  ('How are investment returns calculated?',
   'Each plan publishes its duration and applicable return. The rate that applies to your subscription is recorded when the investment is created and is shown on your investment details page. Returns are not guaranteed.',
   'investments', 3),
  ('Can I withdraw before my investment matures?',
   'Capital is committed for the duration of the plan. Where an investment is cancelled, the principal is returned to your available balance but no return is paid.',
   'investments', 4),
  ('Why is my withdrawal still pending?',
   'A withdrawal moves into a reserved state as soon as you submit it, which stops the same funds being spent twice. It stays reserved while the payment is being made and the balance updates once it is confirmed as paid.',
   'withdrawals', 5),
  ('How do I open a support ticket?',
   'Open the Support Centre from your dashboard, choose a category and priority, describe the issue and attach any supporting files. You will receive a reply in the ticket conversation and by email.',
   'support', 6),
  ('Do you charge for deposits?',
   'Bank transfers are not charged a fee. A processing fee may apply to cryptocurrency deposits and gift card exchanges, and it is always shown before you confirm the request.',
   'fees', 7),
  ('What happens if my account is suspended?',
   'We suspend accounts where we reasonably believe there is fraud, a security concern or a breach of our terms. You can contact support to ask about the status of your account.',
   'account', 8)
) as f(question, answer, category, display_order)
where not exists (select 1 from public.faqs);

-- ---------------------------------------------------------------------------
-- Admin roles
-- ---------------------------------------------------------------------------
insert into public.admin_roles (name, slug, description, permissions, is_system)
select * from (values
  ('Super Admin','super-admin','Unrestricted access to every area of the platform.',
   array['users.read','users.write','users.suspend','users.verify',
         'deposits.read','deposits.process','giftcards.read','giftcards.process',
         'crypto.read','crypto.process','withdrawals.read','withdrawals.process',
         'investments.read','investments.process','plans.read','plans.write',
         'support.read','support.reply','content.read','content.write',
         'settings.read','settings.write','email.read','email.write',
         'reports.read','logs.read','admin.manage'], true),
  ('Finance Manager','finance-manager','Reviews and processes deposits, gift cards, withdrawals and investments.',
   array['users.read','deposits.read','deposits.process','giftcards.read','giftcards.process',
         'crypto.read','crypto.process','withdrawals.read','withdrawals.process',
         'investments.read','investments.process','reports.read'], true),
  ('Support Agent','support-agent','Handles customer support conversations only.',
   array['support.read','support.reply','users.read'], true),
  ('Content Editor','content-editor','Manages public website content and communications.',
   array['content.read','content.write','email.read','email.write','support.read'], true)
) as r(name, slug, description, permissions, is_system)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- First administrator
--   email:    admin@vertexcapital.com
--   password: Admin@12345      <- CHANGE THIS IMMEDIATELY after first sign in
-- ---------------------------------------------------------------------------
insert into public.admin_users (email, password_hash, full_name, role_id, is_active, is_superadmin)
select 'admin@vertexcapital.com',
       '$2b$10$HEq0cbbyIy/I2Btbf.WgK.7B1tmgeSUEIgT7dfoBST6wVQtrz2g.y',
       'Platform Administrator',
       (select id from public.admin_roles where slug = 'super-admin'),
       true, true
where not exists (
  select 1 from public.admin_users where email = 'admin@vertexcapital.com'
);

insert into public.admin_users (email, password_hash, full_name, role_id, is_active, is_superadmin)
select 'support@vertexcapital.com',
       '$2b$10$lQg1JjlGdpJa1zalsjT2Iem2nqlekR0abdoa98de5dDsOXjZDZjAy',
       'Support Desk',
       (select id from public.admin_roles where slug = 'support-agent'),
       true, false
where not exists (
  select 1 from public.admin_users where email = 'support@vertexcapital.com'
);

-- ---------------------------------------------------------------------------
-- Email template registry (keys + subjects).
-- The HTML bodies are supplied by the application template library and can be
-- overridden by administrators from Email Templates.
-- ---------------------------------------------------------------------------
insert into public.email_templates (key, name, category, subject, html_body, text_body, is_active, is_system)
select * from (values
  ('welcome','Welcome to Vertex Capital','account','Welcome to Vertex Capital — verify your email','','',true,true),
  ('email_verification','Email verification','account','Confirm your email address','','',true,true),
  ('password_reset','Password reset','account','Reset your Vertex Capital password','','',true,true),
  ('password_changed','Password changed','account','Your password was changed','','',true,true),
  ('account_update','Account update','account','Your account details were updated','','',true,true),
  ('security_alert','Security alert','account','Security alert on your account','','',true,true),
  ('deposit_submitted','Deposit submitted','deposit','We received your deposit request','','',true,true),
  ('deposit_under_review','Deposit under review','deposit','Your deposit is being reviewed','','',true,true),
  ('deposit_approved','Deposit approved','deposit','Your deposit has been approved','','',true,true),
  ('deposit_declined','Deposit declined','deposit','Your deposit request was declined','','',true,true),
  ('deposit_info_requested','Deposit needs more information','deposit','We need more information about your deposit','','',true,true),
  ('giftcard_submitted','Gift card exchange submitted','gift_card','We received your gift card exchange','','',true,true),
  ('giftcard_under_review','Gift card under review','gift_card','Your gift card is being reviewed','','',true,true),
  ('giftcard_approved','Gift card approved','gift_card','Your gift card exchange was approved','','',true,true),
  ('giftcard_declined','Gift card declined','gift_card','Your gift card exchange was declined','','',true,true),
  ('giftcard_info_requested','Gift card needs more information','gift_card','We need more information about your gift card','','',true,true),
  ('investment_created','Investment created','investment','Your investment has been created','','',true,true),
  ('investment_activated','Investment activated','investment','Your investment is now active','','',true,true),
  ('investment_updated','Investment update','investment','An update on your investment','','',true,true),
  ('investment_matured','Investment matured','investment','Your investment has matured','','',true,true),
  ('investment_completed','Investment completed','investment','Your investment has been completed','','',true,true),
  ('withdrawal_submitted','Withdrawal submitted','withdrawal','We received your withdrawal request','','',true,true),
  ('withdrawal_processing','Withdrawal processing','withdrawal','Your withdrawal is being processed','','',true,true),
  ('withdrawal_approved','Withdrawal approved','withdrawal','Your withdrawal has been approved','','',true,true),
  ('withdrawal_paid','Withdrawal paid','withdrawal','Your withdrawal has been paid','','',true,true),
  ('withdrawal_declined','Withdrawal declined','withdrawal','Your withdrawal request was declined','','',true,true),
  ('support_ticket_created','New support ticket','support','New support ticket — {{subject}}','','',true,true),
  ('support_reply','Support reply','support','Replied to your support ticket','','',true,true),
  ('support_resolved','Support ticket resolved','support','Your support ticket has been resolved','','',true,true),
  ('support_reopened','Support ticket reopened','support','Your support ticket was reopened','','',true,true)
) as t(key, name, category, subject, html_body, text_body, is_active, is_system)
on conflict (key) do nothing;
