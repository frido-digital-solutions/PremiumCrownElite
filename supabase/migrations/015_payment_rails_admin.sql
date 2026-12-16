-- ---------------------------------------------------------------------------
-- 015 — Payment rail administration
--
-- Adds the branding columns the administrator console needs for each
-- cryptocurrency network, publishes the catalogue of networks the platform
-- supports, and creates the single receiving bank account the deposit flow
-- publishes.
--
-- The logos referenced here are vendored in public/crypto so the site never
-- depends on an external image service (and no wallet address is ever sent to
-- a third party to be rendered).
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- Branding for a network
-- ---------------------------------------------------------------------------
alter table public.crypto_networks
  add column if not exists logo_url text,
  add column if not exists brand_color text;

comment on column public.crypto_networks.logo_url is
  'Path or URL of the network logo. When empty the interface draws a branded monogram.';
comment on column public.crypto_networks.brand_color is
  'Brand colour used for the monogram, e.g. #F7931A.';

-- ---------------------------------------------------------------------------
-- The supported catalogue
--
-- Each entry is an asset on a specific network, because the same asset can
-- settle on different chains. The receiving address is left empty on purpose:
-- an administrator must publish the address before customers can use it, and
-- the deposit page only offers networks that have one.
-- ---------------------------------------------------------------------------
insert into public.crypto_networks (
  deposit_method_id,
  asset, network, wallet_address, min_amount, max_amount,
  confirmations, session_ttl_minutes, instructions,
  is_active, display_order, brand_color, logo_url
)
select
  dm.id,
  v.asset,
  v.network,
  '',
  v.min_amount,
  v.max_amount,
  v.confirmations,
  v.session_ttl_minutes,
  v.instructions,
  false,
  v.display_order,
  v.brand_color,
  v.logo_url
from (values
  ('BTC',  'Bitcoin',            10::numeric, 1000000::numeric, 1,  30, 'Send Bitcoin (BTC) only on the Bitcoin network. After the transfer is confirmed on the network, submit the transaction hash.', '#F7931A', '/crypto/btc.svg', 1),
  ('ETH',  'Ethereum',           10::numeric, 1000000::numeric, 12, 30, 'Send Ethereum (ETH) or an ERC-20 token on the Ethereum network. After the transfer is confirmed on the network, submit the transaction hash.', '#627EEA', '/crypto/eth.svg', 2),
  ('USDT', 'Tether (TRC20)',     10::numeric, 1000000::numeric, 1,  15, 'Send Tether (USDT) on the Tron network. Choose the TRC-20 network in your wallet, not ERC-20.', '#26A17B', '/crypto/usdt.svg', 3),
  ('USDT', 'Tether (ERC20)',     10::numeric, 1000000::numeric, 12, 15, 'Send Tether (USDT) on the Ethereum network. Choose the ERC-20 network in your wallet, not TRC-20.', '#26A17B', '/crypto/usdt.svg', 4),
  ('USDC', 'USD Coin (ERC20)',   10::numeric, 1000000::numeric, 12, 15, 'Send USD Coin (USDC) on the Ethereum network. After the transfer is confirmed on the network, submit the transaction hash.', '#2775CA', '/crypto/usdc.svg', 5),
  ('TRX',  'Tron',               10::numeric, 1000000::numeric, 1,  15, 'Send Tron (TRX) on the Tron network. After the transfer is confirmed on the network, submit the transaction hash.', '#EB0029', '/crypto/trx.svg', 6),
  ('LTC',  'Litecoin',           10::numeric, 1000000::numeric, 3,  30, 'Send Litecoin (LTC) on the Litecoin network. After the transfer is confirmed on the network, submit the transaction hash.', '#345D9D', '/crypto/ltc.svg', 7),
  ('BCH',  'Bitcoin Cash',       10::numeric, 1000000::numeric, 3,  30, 'Send Bitcoin Cash (BCH) on the Bitcoin Cash network. After the transfer is confirmed on the network, submit the transaction hash.', '#0AC18E', '/crypto/bch.svg', 8),
  ('SOL',  'Solana',             10::numeric, 1000000::numeric, 1,  15, 'Send Solana (SOL) or an SPL token on the Solana network. After the transfer is confirmed on the network, submit the transaction hash.', '#9945FF', '/crypto/sol.svg', 9),
  ('XRP',  'XRP Ledger',         10::numeric, 1000000::numeric, 1,  15, 'Send XRP on the XRP Ledger network. After the transfer is confirmed on the network, submit the transaction hash.', '#23292F', '/crypto/xrp.svg', 10),
  ('DOGE', 'Dogecoin',           10::numeric, 1000000::numeric, 3,  30, 'Send Dogecoin (DOGE) on the Dogecoin network. After the transfer is confirmed on the network, submit the transaction hash.', '#C2A633', '/crypto/doge.svg', 11),
  ('MATIC','Polygon',            10::numeric, 1000000::numeric, 30, 15, 'Send Polygon (MATIC) or an ERC-20 token on the Polygon network. After the transfer is confirmed on the network, submit the transaction hash.', '#8247E5', '/crypto/poly.svg', 12),
  ('DAI',  'Dai (ERC20)',        10::numeric, 1000000::numeric, 12, 15, 'Send Dai (DAI) on the Ethereum network. After the transfer is confirmed on the network, submit the transaction hash.', '#F5AC37', '/crypto/dai.svg', 13),
  ('ADA',  'Cardano',            10::numeric, 1000000::numeric, 15, 15, 'Send Cardano (ADA) only on the Cardano network. After the transfer is confirmed on the network, submit the transaction hash.', '#0033AD', '/crypto/ada.svg', 14)
) as v(asset, network, min_amount, max_amount, confirmations, session_ttl_minutes, instructions, brand_color, logo_url, display_order)
join public.deposit_methods dm
  on dm.slug = 'cryptocurrency' and dm.method_type = 'crypto'
where not exists (
  select 1 from public.crypto_networks c
  where c.asset = v.asset and c.network = v.network
);

-- ---------------------------------------------------------------------------
-- The receiving bank account
--
-- The platform publishes one set of receiving account details. It is created
-- here so the administrator console has a record to edit rather than an empty
-- list, and the deposit method is resolved by slug instead of by UUID.
-- ---------------------------------------------------------------------------
insert into public.bank_accounts (
  deposit_method_id, bank_name, account_name, account_number,
  routing_number, swift_code, iban, currency, country, instructions,
  is_active, display_order
)
select
  dm.id,
  'Premium Crown Elite',
  'Premium Crown Elite',
  '',
  '',
  '',
  '',
  'USD',
  null,
  'Transfer the exact amount using your bank, then submit your payment reference and a copy of the transfer confirmation. Funds are credited once an administrator has verified the payment.',
  false,
  1
from public.deposit_methods dm
where dm.slug = 'bank-transfer'
  and not exists (select 1 from public.bank_accounts);

-- ---------------------------------------------------------------------------
-- Brand text left in the seed data
-- ---------------------------------------------------------------------------
update public.deposit_methods
set description = 'Transfer from your own bank account to a Premium Crown Elite receiving account.'
where description ilike '%Vertex Capital%';
