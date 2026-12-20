# Premium Crown Elite

A production-quality private wealth and investment management platform: a public
marketing site, a complete customer application, and a comprehensive
administrative console — sharing one financial ledger.

Every balance change on the platform is recorded as a transaction **and** a
ledger entry. Money only moves after a verified administrative decision or an
on-chain confirmation; nothing is credited because a screenshot was uploaded.

Every account email — verification, password reset, transactional — is sent by
the platform through **Resend** (instant signup, free tier). ZeptoMail and
Brevo remain available as fallbacks. Customers never receive a
Supabase-branded message.

---

## Stack

| Layer      | Technology                                                        |
| ---------- | ----------------------------------------------------------------- |
| Framework  | Next.js 16.5.1 (App Router), React 19, TypeScript strict          |
| Styling    | Tailwind CSS 4 with a custom design system                         |
| Components | React Server Components + client islands, Lucide icons, Recharts  |
| Database   | Supabase (PostgreSQL, Auth, Storage, Realtime)                     |
| Email      | Resend (server-only API; ZeptoMail and Brevo are fallbacks) |
| Market data| CoinGecko public API (crypto, no key required)                      |
| Hosting    | Vercel (cron jobs via `vercel.json`)                               |
| Repo       | GitHub                                                             |

---

## 1. Prerequisites

- Node.js 20 or newer
- A Supabase project (free tier is enough to start)
- A Resend account with a verified sending domain and an API key (https://resend.com/signup)
- Git and a GitHub account

---

## 2. Install

```bash
npm install
cp .env.example .env.local
```

Fill in `.env.local`. Every variable is documented in that file. The three that
matter most:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

`SUPABASE_SERVICE_ROLE_KEY` is **server-only**. Never prefix it with
`NEXT_PUBLIC_` and never import it in a client component.

Generate the two secrets the platform needs:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"   # ENCRYPTION_KEY
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"   # CRON_SECRET
```

`ENCRYPTION_KEY` encrypts gift card codes at rest. Changing it later makes
existing codes unreadable, so set it before you go live.

---

## 3. Create the database

Open your Supabase project → **SQL Editor** → **New query**, and run each file
below in order, one file per query. All seventeen files are idempotent, so running
them twice is safe.

| #   | File                                           | What it creates                                                                                                                                                |
| --- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `supabase/migrations/001_initial_schema.sql`    | Extensions, 18 enums, platform settings, currencies, services, legal pages, website content, announcements, FAQs, testimonials, partnerships, fees, investment categories, status history |
| 2   | `supabase/migrations/002_auth_profiles.sql`    | `profiles`, `user_settings`, `user_accounts` (4 balance buckets + lifetime counters), `notifications`, signup trigger, email-verification sync                          |
| 3   | `supabase/migrations/003_financial_tables.sql` | `transactions`, `ledger_entries`, deposit methods, bank accounts, crypto networks, deposit requests, crypto verifications, withdrawal methods, withdrawal requests       |
| 4   | `supabase/migrations/004_investment_tables.sql` | `investment_plans`, `investment_return_schedules`, `investments`, `investment_records`                                                                         |
| 5   | `supabase/migrations/005_gift_card_tables.sql` | `gift_card_brands`, `gift_card_exchange_requests` (encrypted code + PIN, last4 only)                                                                            |
| 6   | `supabase/migrations/006_support_tables.sql`   | `support_tickets`, `support_messages`, `support_attachments`                                                                                                  |
| 7   | `supabase/migrations/007_admin_tables.sql`     | `admin_roles`, `admin_users`, `admin_sessions`, `activity_logs`, `email_templates`, `email_logs`                                                               |
| 8   | `supabase/migrations/008_rls_policies.sql`     | Row Level Security on all 40 tables, owner-scoped policies, public read policies for published content only, column-level revocation on gift card ciphertext, 5 Storage buckets, Realtime publication |
| 9   | `supabase/migrations/009_database_functions.sql` | The financial engine — `fn_ledger_apply`, `fn_tx_create`, and every deposit, gift card, withdrawal and investment state transition                          |
| 10  | `supabase/migrations/010_seed_data.sql`        | Platform settings, currencies, services, 5 investment plans with tiered return schedules, payment rails, fee settings, 5 legal pages, FAQs, admin roles, and the 30 email templates |
| 11  | `supabase/migrations/011_onboarding_profile_setup.sql` | 14 profile columns for the account-setup questionnaire, plus `fn_record_onboarding_step` and `fn_complete_onboarding` (service-role only)     |
| 12  | `supabase/migrations/012_brand_premium_crown_elite.sql` | Brand rebrand — company name, tagline, hero copy, legal page and email template text, admin addresses, and the `account_setup_complete` email template |
| 13  | `supabase/migrations/013_onboarding_progress.sql` | `fn_save_onboarding_progress(uuid,int,jsonb)` — persists each wizard step server-side without ever overwriting a stored answer with an empty value |
| 14  | `supabase/migrations/014_function_privilege_hardening.sql` | Revokes `PUBLIC`/`anon`/`authenticated` EXECUTE on every `SECURITY DEFINER` function (Postgres grants `PUBLIC` by default, so a plain `REVOKE … FROM anon` leaves the door open) and grants `service_role` only. `fn_user_financial_summary` stays customer-facing and enforces ownership inside the function |
| 15  | `supabase/migrations/015_payment_rails_admin.sql` | Branding columns on `crypto_networks`, the published catalogue of 14 networks with their logos, windows and limits, the single receiving bank account, and the removal of the last "Vertex Capital" text in the seed data |
| 16  | `supabase/migrations/016_transaction_pin.sql`  | `transaction_pins` — the hashed 4-digit transaction PIN with its attempt counter and lock-out, reachable by the service role only |
| 17  | `supabase/migrations/017_support_internal_notes_rls.sql` | Tightens the customer read policies on `support_messages` and `support_attachments` so administrator-only internal notes (and their files) can never be read by the customer over the API or Realtime. Runs in one transaction |

When every file has run, the **Schema** section in Supabase should show the
tables above, and the **SQL Editor** should return no errors.

### Seeded administrator accounts

| Email                          | Role          |
| ------------------------------ | ------------- |
| `admin@premiumcrownelite.com`  | Super admin   |
| `support@premiumcrownelite.com`| Support agent |

These are **console logins only** — they are never emailed and are separate
from Supabase Auth. Their passwords are **not** written down here: set your
own from **Admin console → Administrators & roles** the first time you sign
in, and change them whenever anyone else has had access. The console lives
at `/admin/login`.

> A password that is published in a public repository is a published
> password. Keep console credentials out of the repository and out of chat.

---

## 4. Run locally

```bash
npm run dev
```

Open <http://localhost:3000>. Register an account — the **welcome email from
ZeptoMail** carries the verification link. Open it, complete the account-setup
wizard, and you land on the dashboard.

> **Local email.** With `ZEPTOMAIL_API_KEY` set, messages go to the real address
> you entered. Without it, every send is recorded in `email_logs` with the
> status `skipped`, and the rest of the platform still works.

---

## 5. Account lifecycle

The platform owns the whole journey — no Supabase-branded email ever reaches a
customer.

### 5.1 Registration → verification

1. `registerAction` creates the user with the Supabase **admin API**
   (`email_confirm: false`). Supabase sends nothing.
2. The platform mints the verification token with `admin.auth.admin.generateLink`
   and wraps it in the ZeptoMail **welcome** template, which links to
   `/auth/confirm?token_hash=…&type=signup`.
3. `/auth/confirm` verifies the token, then routes the customer to
   `/onboarding` if the account-setup questionnaire is incomplete, or to the
   dashboard if it is already complete.

Resending is available from the sign-in screen and sends the
`email_verification` template.

### 5.2 Account-setup wizard

Six steps, each validated server-side before the next one unlocks:

| Step | What it collects                                                              |
| ---- | ----------------------------------------------------------------------------- |
| 1    | First and last name, phone, country of residence, date of birth (18+)        |
| 2    | Employment status, employer, occupation, industry                             |
| 3    | Annual income band, net worth band, liquid net worth band                     |
| 4    | Source of funds, investment objective, risk tolerance, investment horizon, investing experience |
| 5    | Intended investment amount over the next six months, how the customer heard about us |
| 6    | Review of every answer, terms acceptance, marketing opt-in, and the 4-digit transaction PIN (entered twice on a keypad) |

Answers are written to `profiles` as the customer progresses, so an interrupted
setup is never lost. The final step plays a frosted-glass *"Completing your
account setup"* sequence before the dashboard appears, and confirmation is
recorded by `fn_complete_onboarding` (which also sets `kyc_status = 'pending'`).

### 5.3 Password reset

1. `forgotPasswordAction` looks the address up and answers plainly: a link is
   on its way if the account is on file, and *"We could not find an account
   with that address"* if it is not. The platform's own administrator should
   never be left guessing whether a customer is waiting for a link.
2. A recovery token is minted with `admin.auth.admin.generateLink` and emailed
   through the ZeptoMail `password_reset` template, linking to
   `/reset-password?token_hash=…`.
3. The reset page asks for the new password, the confirmation, and an explicit
   **"I confirm this password change"** acknowledgement. The server verifies
   the token with `verifyOtp({ type: "recovery" })`, updates the password, sends
   the `password_changed` email, and issues **no session cookie**.
4. A successful reset shows a dedicated success screen — *"Your password has
   been updated"* with a progress bar — and redirects to `/login?reset=success`
   on its own after four seconds, so the customer is never left on a dead end.

The sign-in form keeps what the customer typed when the credentials are
wrong: the email and password fields are controlled, so a failed attempt shows
the reason and the customer can correct a single character and try again
without retyping everything.

### 5.4 Transaction PIN

Every withdrawal, investment and deposit is authorised by a 4-digit PIN that
the customer chooses.

| Where the customer finds it | What happens |
| --------------------------- | ------------ |
| Account setup | The last step of the wizard asks for the PIN twice on a keypad and saves it before the account is activated. |
| Account settings | `/dashboard/settings` carries a **Transaction PIN** card that says plainly whether a PIN is on file, and opens the same keypad to set or change it. An account that was registered before the PIN existed sets one here. |
| Dashboard | An account with no PIN is shown a *"Set your transaction PIN"* notice until one is on file. |
| Every transaction | The confirmation sheet asks for the PIN as the final step. A wrong PIN shakes the keypad in red and clears the digits so it can be entered again. |

The PIN is never stored in the clear. It is hashed with bcrypt (cost 10) into
`public.transaction_pins`, a table only the service role can reach, and five
wrong attempts lock it for fifteen minutes.

The check is made on the server inside the financial actions themselves
(`submitBankDepositAction`, `submitCryptoTxHashAction`,
`submitWithdrawalAction`, `createInvestmentAction`), so the browser is never
the thing that decides whether a transaction is allowed.

---

## 6. Scheduled jobs

Financial events are processed **on the server**. Nothing depends on a browser
tab staying open.

| Route                         | Schedule     | What it does                                                                                                             |
| ----------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `/api/cron/investments`       | daily 00:00  | Matures investments whose term has ended and, when automatic settlement is enabled, settles principal and return             |
| `/api/cron/deposit-sessions`  | daily 01:00  | Closes deposit sessions whose payment window has passed and tells the customer                                            |
| `/api/cron/support-reminders` | daily 02:00  | Emails a customer whose administrator reply has been unread for more than an hour — based on the message's own reading status, and sent only once per message |
| `/api/cron/maintenance`       | daily 03:30  | Removes expired console sessions, email logs older than 90 days, and long-read notifications                                 |

`vercel.json` registers these with Vercel Cron. To trigger one by hand:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/investments
```

`CRON_SECRET` must be set, otherwise the routes refuse to run.

> Vercel's Hobby plan only allows one cron invocation per day, and no more
> than two cron jobs. The committed schedules are daily for that reason. On a
> Pro plan, raise them back to `0 * * * *` for investments and `*/15 * * * *`
> for the two customer-facing jobs.

---

## 7. Deploying to Vercel

Nothing is deployed automatically. The steps are yours to take:

1. Commit and push to GitHub.
2. In Vercel, **Import Project** and select the repository
   (`frido-digital-solutions/PremiumCrownElite`). Vercel detects Next.js and
   the build command on its own — leave **Framework Preset** on *Next.js* and
   the build command on `npm run build`.
3. Add every variable from `.env.example` to **Project Settings → Environment
   Variables**. Mark the server-only ones as *Sensitive*:

   | Variable | Sensitive | Notes |
   | --- | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | no | Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | no | Safe in the browser |
   | `SUPABASE_SERVICE_ROLE_KEY` | **yes** | Never expose to the client |
   | `NEXT_PUBLIC_APP_URL` | no | Set to the production domain after the first deploy, then redeploy |
   | `RESEND_API_KEY` | **yes** | Resend → API Keys → Create API key |
   | `RESEND_API_URL` | no | Optional; defaults to `https://api.resend.com/emails` |
   | `RESEND_SENDER_NAME` | no | `Premium Crown Elite` |
   | `RESEND_SENDER_EMAIL` | no | Must be on a domain verified in Resend |
   | `ZEPTOMAIL_API_KEY` / `ZEPTOMAIL_SENDER_NAME` / `ZEPTOMAIL_SENDER_EMAIL` | **yes** | Fallback; used when `RESEND_API_KEY` is empty |
   | `BREVO_API_KEY` / `BREVO_SENDER_NAME` / `BREVO_SENDER_EMAIL` | **yes** | Legacy fallback only; used when no newer key is set |
   | `ENCRYPTION_KEY` | **yes** | Must match the value the live database already uses |
   | `CRON_SECRET` | **yes** | Protects `/api/cron/*` |
   | `ADMIN_SESSION_TTL_HOURS` | no | Optional, defaults to 12 |
   | `BLOCKCHAIR_API_KEY` / `ETHERSCAN_API_KEY` / `TRONGRID_API_KEY` | **yes** | Optional; leave empty to require manual crypto verification |

4. Deploy. Vercel reads `vercel.json` and registers the cron jobs.

### After the first deploy

- Set `NEXT_PUBLIC_APP_URL` to the real domain (`https://<your-project>.vercel.app`)
  and redeploy. Transactional email links are built from the host of the request
  that produced them, so preview URLs and custom domains already work, but the
  configured value is what canonical URLs and fallback links use.
- Open `/admin/login` and change both seeded administrator passwords.
- Confirm transactional email arrives: request a password reset from
  `/forgot-password` and check the inbox **and the spam folder**.

> **Email deliverability.** `RESEND_SENDER_EMAIL` must be an address on a
> domain verified in Resend. A bare Gmail address is rejected by Gmail and
> Outlook or filed under spam, so the customer never receives the link they need.

---

## 8. How the money moves

The balance table (`user_accounts`) is never written directly by application
code. Every movement goes through `fn_ledger_apply`, which locks the customer's
row, refuses to overdraw, and writes a `ledger_entries` row recording the
balance before and after. Each entry is paired with a `transactions` row.

| Flow                  | Movement                                                                                              |
| --------------------- | ----------------------------------------------------------------------------------------------------- |
| Bank / crypto deposit | Approved → credit available balance                                                                   |
| Gift card exchange    | Approved → credit the approved value to available balance                                              |
| Withdrawal request    | Available → reserved, plus a separate `withdrawal_fee` debit                                           |
| Withdrawal declined   | Reserved released, fee refunded                                                                        |
| Withdrawal paid       | Reserved debited, `lifetime_withdrawn` increased — requires a payment reference                       |
| Investment created    | Available → invested                                                                                   |
| Investment matured    | Status and outcome recorded — **no money moves**                                                       |
| Investment settled    | Principal and return credited to available balance                                                     |
| Admin adjustment      | Credit or debit with a recorded reason, reference and administrator                                    |

Maturity and settlement are deliberately separate. An investment that has
reached its end date records its outcome; the money returns to the customer
only when settlement is confirmed.

### Gift card security

Card codes and PINs are encrypted with AES-256-GCM before they are stored. The
database holds ciphertext plus the last four characters; a column-level
`REVOKE` stops any client from reading the ciphertext. Ordinary admin lists show
only `••••1234`. The full value can be revealed in the restricted processing
view, and every reveal is written to the activity log.

### Cryptocurrency deposits

The platform supports a fixed catalogue of **14 cryptocurrency networks** —
Bitcoin, Ethereum, Tether (TRC-20 and ERC-20), USD Coin, Tron, Litecoin,
Bitcoin Cash, Solana, XRP, Dogecoin, Polygon, Dai and Cardano. Their real
logos are vendored in `public/crypto` (CC0, from the cryptocurrency-icons
project), so the site never depends on an external image service.

**Publishing a rail (administrator console → Settings → Crypto networks).**
Each network shows its logo, a receiving-address field, the payment window in
minutes, the number of confirmations required, the deposit limits, the
explorer link and the instructions the customer reads. Saving a network stores
the address and the window; a network is only offered to customers once it
**has an address** and is **published**. A network cannot be published with an
empty address — the server refuses it and says why.

**Paying with crypto (customer).** The flow mirrors a wallet application:

1. The customer picks the network from a grid of logos and enters the amount.
2. The platform opens a **payment session** — a deposit request with an
   expiry — and shows a *"Setting up your payment"* step while the address is
   reserved and the QR code is generated.
3. The customer receives a **QR code of the receiving address** (generated in
   the browser from the address itself by `src/lib/qr.ts`, so no third party
   ever sees a wallet address), a copyable address and a **countdown timer**
   set by the administrator (15 minutes by default, 30 for the slower chains).
4. The customer sends the funds and submits the transaction hash. The session
   then leaves the expiry queue and waits for verification.

The rail is kept in the address bar (`/dashboard/deposit?method=crypto`) and
the open session in `?session=…`, so a customer who refreshes the page comes
back to the same address and the same countdown instead of starting again.

A screenshot is never accepted as proof of payment. A session without a
transaction hash **cannot be approved** — the administrator sees *"There is
nothing to credit yet"* and the server refuses the approval. When a
blockchain API key is configured, the console can check a transaction hash
against the network — Blockchair, Etherscan and TronGrid are supported — and
confirm the amount that was actually received to the configured address.
Without a key, the console says so and requires a documented manual
verification instead of silently approving.

### Bank transfers

The platform publishes **one** receiving bank account. In the console it is a
single editable block (Settings → Bank details) with the values already
filled in — bank name, account name, account number, routing number, SWIFT,
IBAN, a **currency chosen from the platform's own currency list**, and the
instructions the customer reads. There is no identifier to type in by hand and
no country field. The account stays hidden from customers until it is
published with a complete account number.

---

## 9. Project structure

```
src/
├── app/
│   ├── (public)/          Marketing site — landing, about, services, plans, legal pages
│   ├── (auth)/            Register, login, forgot and reset password
│   ├── (dashboard)/       Customer application
│   ├── admin/             Administrative console (own login, own session)
│   ├── onboarding/        Six-step account-setup wizard
│   ├── actions/           Server actions grouped by domain
│   ├── api/               Route handlers — file upload, scheduled jobs
│   ├── auth/confirm/      Verification and recovery link handler
│   └── globals.css        Design tokens, brand palette and animations
├── components/
│   ├── ui/                Reusable primitives — button, card, dialog, table, toast…
│   ├── brand/             Crown mark, wordmark lockup, animated loading curtain
│   ├── onboarding/        Account-setup wizard
│   ├── charts/            Recharts wrappers for financial data
│   ├── public/            Marketing site components
│   ├── dashboard/         Customer application components
│   └── admin/             Console components
├── lib/
│   ├── services/          Business logic — settings, users, market data, auth links, crypto, reports
│   ├── email/             Resend + ZeptoMail + Brevo clients, 31 premium templates, logging sender
│   ├── onboarding/        Account-setup question catalogue
│   ├── supabase/          Browser, server, service-role and middleware clients
│   ├── validation/        Zod schemas
│   ├── cron/              Scheduled job guard
│   ├── api.ts             Route and server action helpers
│   ├── env.ts             Lazy environment access
│   ├── types.ts           Row and API types
│   └── utils.ts           Formatting helpers
└── proxy.ts               Session refresh and route guards
supabase/migrations/        The fifteen SQL files described above
```

---

## 10. Configuration

Almost everything is editable from the console, without touching source code.

| Console area                | What it controls                                                                    |
| --------------------------- | ----------------------------------------------------------------------------------- |
| Platform settings          | Company details, colours, currencies, deposit and withdrawal limits, fees, email behaviour, hero copy, public statistics |
| Website content            | Services, FAQs, testimonials, legal pages, page copy                                |
| Partnerships               | The organisations shown in the partnerships section                                 |
| Announcements              | Site-wide banners and in-app notices                                                |
| Gift cards                 | Brands, rates, denominations, countries, instructions                                |
| Bank accounts / crypto networks | Receiving addresses, QR codes, confirmation requirements, session windows      |
| Withdrawal methods         | Limits, fees, destination fields, processing information                            |
| Investment plans           | Limits, duration, return schedules, risk text, terms, availability                  |
| Email templates            | The subject and HTML body of every transactional email                              |
| Administrators & roles     | Console access and per-role permissions                                             |

Public statistics are either configured by an administrator or derived from
live platform counters. They are never invented.

---

## 11. Brand system

The visual identity is defined once and reused everywhere.

| Token / asset        | Value                                                                |
| -------------------- | -------------------------------------------------------------------- |
| Primary (navy)       | `#0B1220`                                                            |
| Accent (gold)        | `#C9A227`, light `#E9CD8A`, deep `#9C7418`                          |
| Success (emerald)    | `#10B981`                                                            |
| Display typeface     | Cormorant Garamond                                                  |
| Logo assets          | `public/mark.svg`, `public/logo.svg`, `public/favicon.svg`           |
| React components     | `BrandMark`, `BrandLockup`, `BrandLoader` in `src/components/brand/` |

`BrandLoader` is the frosted-glass curtain used on the blur loading screens: a
breathing crown, three gold drip droplets, an indeterminate progress bar and
rotating status steps — all in CSS keyframes, no layout thrash.

> The CSS brand tokens (`--vc-gold`, `--color-gold`, `--font-display`) are
> CSS-only. The colour values in **Platform settings** are informational and
> are not pushed to a runtime stylesheet.

---

## 12. Dashboard data

Every figure on the customer dashboard is derived from the ledger, not
illustrated.

| Panel                   | Source                                                                    |
| ----------------------- | ------------------------------------------------------------------------- |
| Portfolio performance   | `ledger_entries.balance_after` rebuilt into a true balance-over-time series, with 3M / 6M / 1Y / ALL ranges |
| Allocation breakdown    | The same series bucketed by balance bucket, as a donut with a centred total |
| Market ticker           | Live CoinGecko prices with a 24-hour change — refreshed every 60 seconds    |
| Lifetime counters       | `user_accounts` lifetime columns                                           |

When a data source cannot be reached, the panel says so. It never substitutes
sample numbers.

---

## 13. Commands

```bash
npm run dev      # development server
npm run build    # production build
npm run start    # run the production build
npm run lint     # eslint
npx tsc --noEmit # type check
```

---

## 14. Before going live

- [ ] Change both seeded administrator passwords
- [ ] Replace the placeholder company details, address and phone number in **Platform settings**
- [ ] Replace the placeholder legal pages with your own approved wording
- [ ] Add real bank accounts and cryptocurrency addresses, or disable the rails you are not operating
- [ ] Replace the placeholder gift card brand logos in `public/brands/` with the official assets
- [ ] Add real partnerships and testimonials, or leave those sections empty
- [ ] Configure the ZeptoMail send API key, sender name and address, and verify the sending domain
- [ ] Set `NEXT_PUBLIC_APP_URL` to your production domain — every email link is built from it
- [ ] Set `CRON_SECRET` and `ENCRYPTION_KEY` to fresh random values
- [ ] Disable Supabase's own email templates (Auth → Email Templates) so no provider-branded message can escape
- [ ] Confirm `email_logs` shows `sent` with a `provider_message_id` for each template you rely on
- [ ] Re-check the onboarding questionnaire copy against your compliance position
- [ ] Review the marketing copy against the investment promotions rules that apply to your jurisdiction
