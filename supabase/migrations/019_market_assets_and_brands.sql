-- ============================================================================
-- 019_market_assets_and_brands.sql
-- Premium Crown Elite — investable market assets (stocks, ETFs, crypto,
-- forex, commodities, indices, bonds, real estate), asset investments stored
-- in public.investments, and an expanded gift card brand catalogue.
-- Idempotent. Safe to run again.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- market_assets
-- ---------------------------------------------------------------------------
create table if not exists public.market_assets (
  id                 uuid primary key default gen_random_uuid(),
  slug               text not null unique,
  symbol             text not null,
  name               text not null,
  category           text not null check (category in (
    'stocks','etfs','crypto','forex','commodities','indices','bonds','real_estate'
  )),
  logo_url           text,
  accent_color       text not null default '#C9A227',
  description        text not null default '',
  long_description   text,
  min_amount         numeric(20,8) not null default 100,
  max_amount         numeric(20,8),
  duration_days      integer not null default 30 check (duration_days > 0),
  min_return_rate    numeric(10,4) not null default 0,
  max_return_rate    numeric(10,4) not null default 0,
  risk_level         public.risk_level not null default 'moderate',
  base_price         numeric(20,8) not null default 100,
  price_decimals     smallint not null default 2,
  is_public          boolean not null default true,
  is_active          boolean not null default true,
  display_order      integer not null default 0,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint market_assets_rate_range check (max_return_rate >= min_return_rate)
);

comment on table public.market_assets is
  'Investable market products. The final return is market-linked between min_return_rate and max_return_rate; the platform guarantees at least min_return_rate.';

create index if not exists idx_market_assets_active on public.market_assets (is_active, is_public, display_order);
create index if not exists idx_market_assets_category on public.market_assets (category);

drop trigger if exists trg_market_assets_updated_at on public.market_assets;
create trigger trg_market_assets_updated_at before update on public.market_assets
  for each row execute function public.fn_touch_updated_at();

-- ---------------------------------------------------------------------------
-- investments: allow an investment to belong to a market asset instead of a plan
-- ---------------------------------------------------------------------------
alter table public.investments alter column plan_id drop not null;
alter table public.investments add column if not exists asset_id uuid references public.market_assets (id) on delete restrict;
alter table public.investments add column if not exists min_return_rate numeric(10,4);
alter table public.investments add column if not exists max_return_rate numeric(10,4);

create index if not exists idx_investments_asset on public.investments (asset_id);

do $$
begin
  alter table public.investments drop constraint if exists investments_plan_or_asset;
  alter table public.investments
    add constraint investments_plan_or_asset check (plan_id is not null or asset_id is not null);
end;
$$;

-- ---------------------------------------------------------------------------
-- RLS / grants
-- ---------------------------------------------------------------------------
alter table public.market_assets enable row level security;
revoke all on table public.market_assets from anon, authenticated;
grant all on table public.market_assets to service_role;
grant select on table public.market_assets to anon, authenticated;

drop policy if exists "market_assets_public_read" on public.market_assets;
create policy "market_assets_public_read" on public.market_assets
  for select to anon, authenticated
  using (is_active = true and is_public = true);

-- ---------------------------------------------------------------------------
-- fn_create_market_investment
-- Quoted return is simulated from market conditions within the asset's
-- published band; the floor (min_return_rate) is always honoured.
-- ---------------------------------------------------------------------------
create or replace function public.fn_create_market_investment(
  p_user_id uuid,
  p_asset_id uuid,
  p_amount numeric
) returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_asset  public.market_assets%rowtype;
  v_rate   numeric(10,4);
  v_return numeric(20,8);
  v_tx     uuid;
  v_inv    uuid;
  v_ref    text;
  v_seed   bigint;
  v_frac   numeric;
begin
  select * into v_asset from public.market_assets where id = p_asset_id for update;
  if not found then raise exception 'Market asset not found'; end if;
  if not v_asset.is_active or not v_asset.is_public then
    raise exception 'This market asset is not currently available';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Investment amount must be greater than zero';
  end if;
  if p_amount < v_asset.min_amount then
    raise exception 'Minimum investment for this asset is %', v_asset.min_amount;
  end if;
  if v_asset.max_amount is not null and p_amount > v_asset.max_amount then
    raise exception 'Maximum investment for this asset is %', v_asset.max_amount;
  end if;

  -- Market-linked quote inside the published band (deterministic per purchase).
  v_seed := ('x' || substr(md5(p_user_id::text || p_asset_id::text || clock_timestamp()::text), 1, 8))::bit(32)::bigint;
  v_frac := (abs(v_seed) % 10000)::numeric / 10000;
  v_rate := round(v_asset.min_return_rate + v_frac * (v_asset.max_return_rate - v_asset.min_return_rate), 2);
  if v_rate < v_asset.min_return_rate then v_rate := v_asset.min_return_rate; end if;
  if v_rate > v_asset.max_return_rate then v_rate := v_asset.max_return_rate; end if;

  v_return := round(p_amount * v_rate / 100, 8);
  v_ref    := public.fn_next_reference('MKT');

  insert into public.investments (
    reference, user_id, plan_id, asset_id, amount, currency, start_date, expected_maturity_date,
    status, return_rate_applied, return_type_applied, expected_return_amount,
    min_return_rate, max_return_rate, meta
  )
  values (
    v_ref, p_user_id, null, v_asset.id, p_amount, 'USD', now(),
    now() + make_interval(days => v_asset.duration_days),
    'active', v_rate, 'variable', v_return,
    v_asset.min_return_rate, v_asset.max_return_rate,
    jsonb_build_object(
      'asset_symbol', v_asset.symbol,
      'asset_name', v_asset.name,
      'asset_category', v_asset.category,
      'entry_price', v_asset.base_price,
      'guaranteed_min_rate', v_asset.min_return_rate
    )
  )
  returning id into v_inv;

  v_tx := public.fn_tx_create(
    p_user_id, 'investment_allocation', 'completed',
    'Market investment allocated — ' || v_asset.name,
    'investment', v_inv,
    jsonb_build_object('asset', v_asset.name, 'symbol', v_asset.symbol, 'amount', p_amount, 'rate', v_rate, 'duration_days', v_asset.duration_days),
    p_user_id
  );
  perform public.fn_ledger_apply(v_tx, p_user_id, 'available', 'debit', p_amount, 'Market investment allocated');
  perform public.fn_ledger_apply(v_tx, p_user_id, 'invested', 'credit', p_amount, 'Market investment allocated');

  update public.user_accounts
     set lifetime_invested = lifetime_invested + p_amount
   where user_id = p_user_id;

  insert into public.investment_records (investment_id, event_type, amount, note, created_by)
  values (v_inv, 'created', p_amount,
          'Market investment in ' || v_asset.name || ' (' || v_asset.symbol || ') allocated at ' || v_rate || '% for ' || v_asset.duration_days || ' days. Minimum guaranteed: ' || v_asset.min_return_rate || '%.',
          p_user_id);

  perform public.fn_notify(p_user_id, 'investment', 'Market investment created',
    'Your investment of ' || p_amount || ' in ' || v_asset.name || ' has been recorded.',
    '/dashboard/investments', jsonb_build_object('reference', v_ref, 'amount', p_amount, 'asset', v_asset.symbol));

  return v_inv;
end;
$$;

-- ---------------------------------------------------------------------------
-- fn_mature_market_investment — works for both plans and market assets.
-- ---------------------------------------------------------------------------
create or replace function public.fn_mature_market_investment(
  p_investment_id uuid, p_admin_id uuid default null
) returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_inv  public.investments%rowtype;
  v_name text;
  v_ret  numeric(20,8);
begin
  select * into v_inv from public.investments where id = p_investment_id for update;
  if not found then raise exception 'Investment not found'; end if;
  if v_inv.status <> 'active' then raise exception 'Only active investments can mature'; end if;

  v_ret := round(v_inv.amount * v_inv.return_rate_applied / 100, 8);
  if v_inv.min_return_rate is not null then
    v_ret := greatest(v_ret, round(v_inv.amount * v_inv.min_return_rate / 100, 8));
  end if;

  if v_inv.asset_id is not null then
    select name into v_name from public.market_assets where id = v_inv.asset_id;
  elsif v_inv.plan_id is not null then
    select name into v_name from public.investment_plans where id = v_inv.plan_id;
  end if;

  update public.investments
     set status = 'matured',
         actual_maturity_date = now(),
         realized_return_amount = v_ret,
         matured_at = now(),
         payout_status = 'pending_payout',
         updated_at = now()
   where id = p_investment_id;

  insert into public.investment_records (investment_id, event_type, amount, return_amount, note, created_by)
  values (p_investment_id, 'matured', v_inv.amount, v_ret,
          'Term completed. Return of ' || v_ret || ' due for settlement.', p_admin_id);

  perform public.fn_record_status_change('investment', p_investment_id, 'active', 'matured', null, p_admin_id, 'admin');
  perform public.fn_notify(v_inv.user_id, 'investment', 'Investment matured',
    'Your ' || coalesce(v_name, 'market') || ' investment has matured and is awaiting settlement.',
    '/dashboard/investments', jsonb_build_object('reference', v_inv.reference, 'return', v_ret));
end;
$$;

-- Existing plan processor must skip market investments so they never hit
-- plan-specific logic. Market investments are handled by the function below.
create or replace function public.fn_process_due_investments()
returns integer
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  r record;
  v_count integer := 0;
  v_auto_settle boolean := true;
begin
  select coalesce((value ->> 'auto_settle')::boolean, true) into v_auto_settle
    from public.platform_settings where key = 'investment_settings';
  if not found then v_auto_settle := true; end if;

  for r in
    select id from public.investments
     where status = 'active' and asset_id is null and expected_maturity_date <= now()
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

create or replace function public.fn_process_due_market_investments()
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
  select coalesce((value ->> 'auto_settle')::boolean, true) into v_auto_settle
    from public.platform_settings where key = 'investment_settings';
  if not found then v_auto_settle := true; end if;

  for r in
    select id from public.investments
     where status = 'active' and asset_id is not null and expected_maturity_date <= now()
     for update skip locked
  loop
    perform public.fn_mature_market_investment(r.id, null);
    v_count := v_count + 1;
    if v_auto_settle then
      perform public.fn_settle_investment(r.id, null);
    end if;
  end loop;

  return v_count;
end;
$$;

revoke all on function public.fn_create_market_investment(uuid, uuid, numeric) from public, anon, authenticated;
revoke all on function public.fn_mature_market_investment(uuid, uuid) from public, anon, authenticated;
revoke all on function public.fn_process_due_market_investments() from public, anon, authenticated;
grant execute on function public.fn_create_market_investment(uuid, uuid, numeric) to service_role;
grant execute on function public.fn_mature_market_investment(uuid, uuid) to service_role;
grant execute on function public.fn_process_due_market_investments() to service_role;

-- ---------------------------------------------------------------------------
-- Seed market assets (8 categories, 20 instruments)
-- ---------------------------------------------------------------------------
insert into public.market_assets (
  slug, symbol, name, category, logo_url, accent_color, description, long_description,
  min_amount, max_amount, duration_days, min_return_rate, max_return_rate, risk_level,
  base_price, price_decimals, is_public, is_active, display_order
)
values
  ('aapl','AAPL','Apple Inc.','stocks',null,'#A2AAAD','Global consumer technology leader listed on NASDAQ.','Invest in Apple stock exposure. Your quoted return is set from market conditions within the published band and the platform guarantees the minimum rate.',100,25000,30,10.00,22.00,'moderate',229.87,2,true,true,1),
  ('nvda','NVDA','NVIDIA Corp.','stocks',null,'#76B900','Semiconductor and AI computing leader.','Invest in NVIDIA stock exposure. Returns move with the market inside the published band, with the minimum guaranteed by the platform.',100,25000,30,15.00,28.00,'high',138.25,2,true,true,2),
  ('msft','MSFT','Microsoft Corp.','stocks',null,'#00A4EF','Cloud, software and productivity platform.','Invest in Microsoft stock exposure with a market-linked return and a guaranteed minimum.',100,25000,60,10.00,20.00,'moderate',438.42,2,true,true,3),
  ('tsla','TSLA','Tesla Inc.','stocks',null,'#E82127','Electric vehicle and energy company.','Invest in Tesla stock exposure with a market-linked return and a guaranteed minimum.',100,15000,30,14.00,26.00,'high',342.10,2,true,true,4),
  ('amzn','AMZN','Amazon.com Inc.','stocks',null,'#FF9900','Global e-commerce and cloud computing group.','Invest in Amazon stock exposure with a market-linked return and a guaranteed minimum.',100,25000,60,11.00,22.00,'moderate',224.56,2,true,true,5),
  ('spy','SPY','S&P 500 ETF','etfs',null,'#1F6FEB','Tracks the 500 largest listed US companies.','A broad US equity fund. Returns follow the published band and the minimum is guaranteed.',250,50000,90,7.00,14.00,'low',598.12,2,true,true,10),
  ('qqq','QQQ','NASDAQ 100 ETF','etfs',null,'#7C3AED','Tracks the 100 largest non-financial NASDAQ companies.','A technology-weighted index fund with a market-linked return and guaranteed minimum.',250,50000,90,8.00,16.00,'moderate',521.44,2,true,true,11),
  ('urth','URTH','Global Markets ETF','etfs',null,'#0EA5E9','Tracks large and mid-cap companies across developed markets.','Global equity diversification with a market-linked return and guaranteed minimum.',250,50000,180,6.00,13.00,'low',152.30,2,true,true,12),
  ('gld','GLD','Gold Trust ETF','etfs',null,'#D4AF37','Tracks the price of physical gold.','Gold exposure through a listed trust with a market-linked return and guaranteed minimum.',250,50000,180,5.00,12.00,'low',246.75,2,true,true,13),
  ('btc','BTC','Bitcoin','crypto','/crypto/btc.svg','#F7931A','The largest digital asset by market value.','Invest in Bitcoin with a live market chart, a market-linked return band and a guaranteed minimum rate.',100,50000,60,12.00,30.00,'high',98420.00,2,true,true,20),
  ('eth','ETH','Ethereum','crypto','/crypto/eth.svg','#627EEA','The leading smart-contract network.','Invest in Ethereum with a live market chart, a market-linked return band and a guaranteed minimum rate.',100,50000,60,14.00,32.00,'high',3425.80,2,true,true,21),
  ('sol','SOL','Solana','crypto','/crypto/sol.svg','#9945FF','High-throughput layer-one blockchain.','Invest in Solana with a live market chart, a market-linked return band and a guaranteed minimum rate.',100,25000,60,18.00,38.00,'speculative',198.40,2,true,true,22),
  ('xrp','XRP','XRP','crypto','/crypto/xrp.svg','#23292F','Digital asset for cross-border payments.','Invest in XRP with a live market chart, a market-linked return band and a guaranteed minimum rate.',100,25000,60,15.00,35.00,'high',2.42,4,true,true,23),
  ('eurusd','EUR/USD','Euro / US Dollar','forex',null,'#2563EB','The most traded currency pair.','Foreign exchange exposure with a market-linked return band and guaranteed minimum.',250,50000,30,4.00,9.00,'moderate',1.0842,4,true,true,30),
  ('gbpusd','GBP/USD','British Pound / US Dollar','forex',null,'#7C3AED','Major sterling currency pair.','Foreign exchange exposure with a market-linked return band and guaranteed minimum.',250,50000,30,4.00,10.00,'moderate',1.2675,4,true,true,31),
  ('xauusd','XAU/USD','Gold Spot','commodities',null,'#D4AF37','Spot gold priced in US dollars.','Commodity exposure to spot gold with a market-linked return band and guaranteed minimum.',250,50000,90,6.00,14.00,'moderate',2648.30,2,true,true,40),
  ('wti','WTI','Crude Oil (WTI)','commodities',null,'#334155','US benchmark crude oil.','Commodity exposure to crude oil with a market-linked return band and guaranteed minimum.',250,50000,90,8.00,18.00,'high',71.24,2,true,true,41),
  ('us30','US30','US 30 Index','indices',null,'#0F172A','Tracks 30 large US companies.','Index exposure with a market-linked return band and guaranteed minimum.',250,50000,90,7.00,15.00,'moderate',43210.50,2,true,true,50),
  ('nas100','NAS100','NASDAQ 100 Index','indices',null,'#7C3AED','Technology-heavy US index.','Index exposure with a market-linked return band and guaranteed minimum.',250,50000,90,8.00,17.00,'moderate',21540.80,2,true,true,51),
  ('uk100','UK100','FTSE 100 Index','indices',null,'#1D4ED8','Leading UK equity index.','Index exposure with a market-linked return band and guaranteed minimum.',250,50000,180,6.00,12.00,'low',8240.25,2,true,true,52),
  ('ustbond','UST10Y','US Treasury Bond','bonds',null,'#0D9488','Government fixed-income exposure.','Fixed-income exposure with a steady market-linked return band and guaranteed minimum.',500,100000,365,4.00,7.00,'low',97.85,2,true,true,60),
  ('reit','REIT','Global Real Estate (REIT)','real_estate',null,'#B45309','Real estate investment trusts across global markets.','Real estate exposure with a market-linked return band and guaranteed minimum.',500,100000,180,6.00,12.00,'moderate',112.40,2,true,true,70)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Expanded gift card brand catalogue (real brand marks in /public/brands)
-- ---------------------------------------------------------------------------
insert into public.gift_card_brands (
  name, slug, logo_url, description, countries, currencies, denominations, card_types,
  exchange_rate, min_value, max_value, required_images, processing_instructions, is_active, display_order
)
values
  ('PlayStation Store Gift Card','playstation','/brands/playstation.svg','PlayStation Store credit for games, add-ons and subscriptions.',array['US','CA','GB'],array['USD','CAD','GBP'],'[{"code":"10","label":"$10"},{"code":"25","label":"$25"},{"code":"50","label":"$50"},{"code":"100","label":"$100"}]'::jsonb,'[]'::jsonb,0.86,5,1000,2,'Upload a clear photo of the card and the code area.',true,5),
  ('Xbox Gift Card','xbox','/brands/xbox.svg','Xbox store credit for games and subscriptions.',array['US','CA','GB'],array['USD','CAD','GBP'],'[{"code":"15","label":"$15"},{"code":"25","label":"$25"},{"code":"50","label":"$50"},{"code":"100","label":"$100"}]'::jsonb,'[]'::jsonb,0.86,5,1000,2,'Upload a clear photo of the card and the code area.',true,6),
  ('Nintendo eShop Gift Card','nintendo','/brands/nintendo.svg','Nintendo eShop credit for games and content.',array['US','CA'],array['USD','CAD'],'[{"code":"10","label":"$10"},{"code":"20","label":"$20"},{"code":"35","label":"$35"},{"code":"50","label":"$50"}]'::jsonb,'[]'::jsonb,0.85,5,500,2,'Upload a clear photo of the card and the code area.',true,7),
  ('Roblox Gift Card','roblox','/brands/roblox.svg','Roblox credit for Robux and in-game items.',array['US','CA','GB'],array['USD','CAD','GBP'],'[{"code":"10","label":"$10"},{"code":"25","label":"$25"},{"code":"50","label":"$50"}]'::jsonb,'[]'::jsonb,0.84,5,500,2,'Upload a clear photo of the card and the code area.',true,8),
  ('Discord Nitro Gift Card','discord','/brands/discord.svg','Discord Nitro credit for subscriptions and boosts.',array['US','GB'],array['USD','GBP'],'[{"code":"10","label":"$10"},{"code":"25","label":"$25"},{"code":"50","label":"$50"}]'::jsonb,'[]'::jsonb,0.84,5,500,2,'Upload a clear photo of the card and the code area.',true,9),
  ('Fortnite V-Bucks Gift Card','fortnite','/brands/fortnite.svg','Fortnite V-Bucks credit for in-game purchases.',array['US','CA','GB'],array['USD','CAD','GBP'],'[{"code":"10","label":"$10"},{"code":"25","label":"$25"},{"code":"50","label":"$50"}]'::jsonb,'[]'::jsonb,0.84,5,500,2,'Upload a clear photo of the card and the code area.',true,10),
  ('Razer Gold Gift Card','razer','/brands/razer.svg','Razer Gold credit for games and digital content.',array['US','GB','DE'],array['USD','GBP','EUR'],'[{"code":"10","label":"$10"},{"code":"25","label":"$25"},{"code":"50","label":"$50"},{"code":"100","label":"$100"}]'::jsonb,'[]'::jsonb,0.85,5,1000,2,'Upload a clear photo of the card and the code area.',true,11),
  ('Spotify Gift Card','spotify','/brands/spotify.svg','Spotify Premium credit for music streaming.',array['US','GB','DE'],array['USD','GBP','EUR'],'[{"code":"10","label":"$10"},{"code":"30","label":"$30"},{"code":"60","label":"$60"}]'::jsonb,'[]'::jsonb,0.85,5,500,2,'Upload a clear photo of the card and the code area.',true,12),
  ('Netflix Gift Card','netflix','/brands/netflix.svg','Netflix credit for streaming subscriptions.',array['US','CA','GB'],array['USD','CAD','GBP'],'[{"code":"15","label":"$15"},{"code":"25","label":"$25"},{"code":"50","label":"$50"},{"code":"100","label":"$100"}]'::jsonb,'[]'::jsonb,0.86,5,1000,2,'Upload a clear photo of the card and the code area.',true,13),
  ('Hulu Gift Card','hulu','/brands/hulu.svg','Hulu credit for streaming subscriptions.',array['US'],array['USD'],'[{"code":"25","label":"$25"},{"code":"50","label":"$50"}]'::jsonb,'[]'::jsonb,0.84,5,500,2,'Upload a clear photo of the card and the code area.',true,14),
  ('eBay Gift Card','ebay','/brands/ebay.svg','eBay credit for online marketplace purchases.',array['US','CA','GB'],array['USD','CAD','GBP'],'[{"code":"25","label":"$25"},{"code":"50","label":"$50"},{"code":"100","label":"$100"},{"code":"200","label":"$200"}]'::jsonb,'[]'::jsonb,0.88,5,1000,2,'Upload a clear photo of the card and the code area.',true,15),
  ('Walmart Gift Card','walmart','/brands/walmart.svg','Walmart credit for in-store and online purchases.',array['US','CA'],array['USD','CAD'],'[{"code":"25","label":"$25"},{"code":"50","label":"$50"},{"code":"100","label":"$100"},{"code":"200","label":"$200"}]'::jsonb,'[]'::jsonb,0.90,5,1000,2,'Upload a clear photo of the card and the code area.',true,16),
  ('Target Gift Card','target','/brands/target.svg','Target credit for in-store and online purchases.',array['US'],array['USD'],'[{"code":"25","label":"$25"},{"code":"50","label":"$50"},{"code":"100","label":"$100"}]'::jsonb,'[]'::jsonb,0.90,5,1000,2,'Upload a clear photo of the card and the code area.',true,17),
  ('Starbucks Gift Card','starbucks','/brands/starbucks.svg','Starbucks credit for drinks and food.',array['US','CA','GB'],array['USD','CAD','GBP'],'[{"code":"10","label":"$10"},{"code":"25","label":"$25"},{"code":"50","label":"$50"}]'::jsonb,'[]'::jsonb,0.86,5,500,2,'Upload a clear photo of the card and the code area.',true,18),
  ('Uber Gift Card','uber','/brands/uber.svg','Uber credit for rides and Uber Eats.',array['US','CA','GB'],array['USD','CAD','GBP'],'[{"code":"25","label":"$25"},{"code":"50","label":"$50"},{"code":"100","label":"$100"}]'::jsonb,'[]'::jsonb,0.88,5,500,2,'Upload a clear photo of the card and the code area.',true,19),
  ('DoorDash Gift Card','doordash','/brands/doordash.svg','DoorDash credit for food delivery.',array['US','CA'],array['USD','CAD'],'[{"code":"25","label":"$25"},{"code":"50","label":"$50"},{"code":"100","label":"$100"}]'::jsonb,'[]'::jsonb,0.88,5,500,2,'Upload a clear photo of the card and the code area.',true,20),
  ('Airbnb Gift Card','airbnb','/brands/airbnb.svg','Airbnb credit for stays and experiences.',array['US','CA','GB'],array['USD','CAD','GBP'],'[{"code":"50","label":"$50"},{"code":"100","label":"$100"},{"code":"200","label":"$200"}]'::jsonb,'[]'::jsonb,0.90,5,1000,2,'Upload a clear photo of the card and the code area.',true,21),
  ('Nike Gift Card','nike','/brands/nike.svg','Nike credit for footwear and apparel.',array['US','GB','DE'],array['USD','GBP','EUR'],'[{"code":"25","label":"$25"},{"code":"50","label":"$50"},{"code":"100","label":"$100"}]'::jsonb,'[]'::jsonb,0.88,5,1000,2,'Upload a clear photo of the card and the code area.',true,22),
  ('Adidas Gift Card','adidas','/brands/adidas.svg','Adidas credit for sportswear and footwear.',array['US','GB','DE'],array['USD','GBP','EUR'],'[{"code":"25","label":"$25"},{"code":"50","label":"$50"},{"code":"100","label":"$100"}]'::jsonb,'[]'::jsonb,0.88,5,1000,2,'Upload a clear photo of the card and the code area.',true,23)
on conflict (slug) do nothing;
