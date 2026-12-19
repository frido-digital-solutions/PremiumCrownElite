/**
 * Application types mirroring the PostgreSQL schema in /supabase/migrations.
 */

export type AccountStatus = "active" | "suspended" | "pending_verification" | "closed";
export type KycStatus = "unverified" | "pending" | "verified" | "rejected";

export type TxType =
  | "deposit"
  | "gift_card_exchange"
  | "investment_allocation"
  | "investment_settlement"
  | "investment_return"
  | "withdrawal"
  | "withdrawal_fee"
  | "refund"
  | "adjustment"
  | "fee"
  | "bonus"
  | "chargeback";

export type TxStatus =
  | "pending"
  | "processing"
  | "under_review"
  | "info_requested"
  | "approved"
  | "declined"
  | "paid"
  | "completed"
  | "failed"
  | "reversed"
  | "expired"
  | "cancelled";

export type TxDirection = "credit" | "debit";
export type BalanceBucket = "available" | "reserved" | "invested" | "pending";

export type InvestmentStatus =
  | "pending"
  | "active"
  | "matured"
  | "completed"
  | "cancelled"
  | "suspended";

export type RequestStatus =
  | "pending"
  | "under_review"
  | "info_requested"
  | "approved"
  | "declined"
  | "processing"
  | "paid"
  | "expired"
  | "cancelled"
  | "completed";

export type DepositMethodType = "bank" | "crypto";
export type TicketStatus =
  | "open"
  | "in_progress"
  | "awaiting_user"
  | "awaiting_admin"
  | "resolved"
  | "closed";
export type TicketPriority = "low" | "normal" | "high" | "urgent";
export type SenderType = "user" | "admin" | "system";
export type NotificationType =
  | "deposit"
  | "gift_card"
  | "investment"
  | "withdrawal"
  | "support"
  | "security"
  | "system"
  | "announcement"
  | "account"
  | "info_requested";
export type PlanStatus = "draft" | "active" | "inactive" | "archived";
export type RiskLevel = "low" | "moderate" | "high" | "speculative";
export type InvestmentReturnType = "fixed" | "tiered" | "variable";
export type ReturnSchedule = "lump_sum" | "periodic";

export interface Profile {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  country: string | null;
  avatar_url: string | null;
  account_number: string;
  status: AccountStatus;
  kyc_status: KycStatus;
  is_email_verified: boolean;
  email_verified_at: string | null;
  phone_verified_at: string | null;
  date_of_birth: string | null;
  address_line: string | null;
  city: string | null;
  state_region: string | null;
  postal_code: string | null;
  notification_email: string | null;
  last_login_at: string | null;
  suspended_reason: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface UserSettings {
  user_id: string;
  email_on_deposit: boolean;
  email_on_withdrawal: boolean;
  email_on_investment: boolean;
  email_on_gift_card: boolean;
  email_on_support: boolean;
  email_on_security: boolean;
  email_on_marketing: boolean;
  in_app_notifications: boolean;
  theme: string;
  language: string;
  two_factor_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserAccount {
  user_id: string;
  currency: string;
  available_balance: number;
  reserved_balance: number;
  invested_balance: number;
  pending_balance: number;
  lifetime_deposited: number;
  lifetime_withdrawn: number;
  lifetime_invested: number;
  lifetime_returns: number;
  created_at: string;
  updated_at: string;
}

export interface FinancialSummary {
  available_balance: number;
  reserved_balance: number;
  invested_balance: number;
  pending_balance: number;
  total_balance: number;
  lifetime_deposited: number;
  lifetime_withdrawn: number;
  lifetime_invested: number;
  lifetime_returns: number;
  pending_deposits: number;
  pending_deposit_count: number;
  pending_withdrawals: number;
  pending_withdrawal_count: number;
  pending_gift_count: number;
  active_investments: number;
  active_investment_count: number;
  completed_investments: number;
  completed_investment_count: number;
  total_invested: number;
  realized_returns: number;
  unread_notifications: number;
}

export interface Transaction {
  id: string;
  reference: string;
  user_id: string;
  type: TxType;
  status: TxStatus;
  direction: TxDirection | null;
  amount: number;
  currency: string;
  bucket: BalanceBucket | null;
  description: string;
  notes: string | null;
  meta: Record<string, unknown>;
  related_type: string | null;
  related_id: string | null;
  admin_id: string | null;
  created_by: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface LedgerEntry {
  id: string;
  transaction_id: string;
  user_id: string;
  bucket: BalanceBucket;
  direction: TxDirection;
  amount: number;
  balance_before: number;
  balance_after: number;
  description: string | null;
  created_at: string;
}

export interface InvestmentCategory {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface InvestmentPlan {
  id: string;
  slug: string;
  name: string;
  description: string;
  long_description: string | null;
  min_amount: number;
  max_amount: number | null;
  duration_days: number;
  return_type: InvestmentReturnType;
  return_rate: number;
  return_schedule: ReturnSchedule;
  category_id: string | null;
  risk_level: RiskLevel;
  terms: string | null;
  risk_disclosure: string | null;
  eligibility: string | null;
  status: PlanStatus;
  is_public: boolean;
  requires_approval: boolean;
  display_order: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  category?: InvestmentCategory | null;
  return_schedules?: InvestmentReturnSchedule[];
}

export interface InvestmentReturnSchedule {
  id: string;
  plan_id: string;
  tier_label: string;
  min_amount: number;
  max_amount: number | null;
  return_rate: number;
  lock_period_days: number | null;
  notes: string | null;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export type MarketCategory =
  | "stocks"
  | "etfs"
  | "crypto"
  | "forex"
  | "commodities"
  | "indices"
  | "bonds"
  | "real_estate";

export interface MarketAsset {
  id: string;
  slug: string;
  symbol: string;
  name: string;
  category: MarketCategory;
  logo_url: string | null;
  accent_color: string;
  description: string;
  long_description: string | null;
  min_amount: number;
  max_amount: number | null;
  duration_days: number;
  min_return_rate: number;
  max_return_rate: number;
  risk_level: RiskLevel;
  base_price: number;
  price_decimals: number;
  is_public: boolean;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface Investment {
  id: string;
  reference: string;
  user_id: string;
  plan_id: string | null;
  asset_id?: string | null;
  min_return_rate?: number | null;
  max_return_rate?: number | null;
  asset?: Pick<
    MarketAsset,
    "id" | "slug" | "symbol" | "name" | "category" | "logo_url" | "accent_color" | "base_price" | "price_decimals" | "min_return_rate" | "max_return_rate" | "duration_days" | "risk_level"
  > | null;
  amount: number;
  currency: string;
  start_date: string;
  expected_maturity_date: string;
  actual_maturity_date: string | null;
  status: InvestmentStatus;
  return_rate_applied: number;
  return_type_applied: InvestmentReturnType;
  expected_return_amount: number;
  realized_return_amount: number;
  payout_status: string;
  auto_renew: boolean;
  admin_notes: string | null;
  meta: Record<string, unknown>;
  matured_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
  plan?: Pick<InvestmentPlan, "id" | "name" | "slug" | "risk_level" | "duration_days"> | null;
  records?: InvestmentRecord[];
}

export interface InvestmentRecord {
  id: string;
  investment_id: string;
  event_type: string;
  amount: number | null;
  balance_before: number | null;
  balance_after: number | null;
  return_amount: number | null;
  note: string | null;
  created_by: string | null;
  created_at: string;
}

export interface GiftCardBrand {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  description: string;
  countries: string[];
  currencies: string[];
  denominations: GiftCardDenomination[];
  card_types: GiftCardCardType[];
  exchange_rate: number;
  min_value: number;
  max_value: number | null;
  required_images: number;
  processing_instructions: string | null;
  requires_code: boolean;
  requires_pin: boolean;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface GiftCardDenomination {
  code: string;
  label: string;
  value?: number;
}

export interface GiftCardCardType {
  code: string;
  label: string;
}

export interface GiftCardExchangeRequest {
  id: string;
  reference: string;
  user_id: string;
  brand_id: string;
  card_type: string | null;
  denomination: string | null;
  card_value: number;
  currency: string;
  country: string | null;
  card_code_last4: string | null;
  card_pin_last4: string | null;
  image_urls: string[];
  additional_info: string | null;
  exchange_rate: number;
  approved_value: number | null;
  status: RequestStatus;
  user_note: string | null;
  info_requested_at: string | null;
  processed_at: string | null;
  created_at: string;
  updated_at: string;
  brand?: GiftCardBrand | null;
  /** Present only on the restricted admin processing view. */
  card_code_encrypted?: string | null;
  card_pin_encrypted?: string | null;
  admin_notes?: string | null;
  processed_by?: string | null;
}

export interface DepositMethod {
  id: string;
  name: string;
  slug: string;
  method_type: DepositMethodType;
  description: string | null;
  icon: string | null;
  min_amount: number | null;
  max_amount: number | null;
  processing_time: string | null;
  instructions: string | null;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface BankAccount {
  id: string;
  deposit_method_id: string;
  bank_name: string;
  account_name: string;
  account_number: string;
  routing_number: string | null;
  swift_code: string | null;
  iban: string | null;
  currency: string;
  country: string | null;
  instructions: string | null;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface CryptoNetwork {
  id: string;
  deposit_method_id: string;
  asset: string;
  network: string;
  wallet_address: string;
  qr_code_url: string | null;
  explorer_url: string | null;
  min_amount: number | null;
  max_amount: number | null;
  confirmations: number;
  session_ttl_minutes: number;
  instructions: string | null;
  is_active: boolean;
  display_order: number;
  logo_url: string | null;
  brand_color: string | null;
  created_at: string;
  updated_at: string;
}

export interface CryptoPaymentSession {
  id: string;
  reference: string;
  amount: number;
  currency: string;
  asset: string;
  network: string;
  walletAddress: string;
  expiresAt: string;
  confirmations: number;
  instructions: string | null;
  minAmount: number;
  maxAmount: number;
  logoUrl: string | null;
  brandColor: string | null;
}

export interface DepositRequest {
  id: string;
  reference: string;
  user_id: string;
  method_type: DepositMethodType;
  deposit_method_id: string | null;
  bank_account_id: string | null;
  crypto_network_id: string | null;
  amount: number;
  paid_amount: number | null;
  currency: string;
  payment_reference: string | null;
  evidence_urls: string[];
  notes: string | null;
  admin_notes: string | null;
  user_note: string | null;
  status: RequestStatus;
  verified_via: string;
  expires_at: string | null;
  processed_by: string | null;
  processed_at: string | null;
  created_at: string;
  updated_at: string;
  bank_account?: BankAccount | null;
  crypto_network?: CryptoNetwork | null;
}

export interface CryptoVerification {
  id: string;
  deposit_request_id: string;
  asset: string;
  network: string;
  tx_hash: string;
  confirmed_amount: number | null;
  confirmations: number;
  required_confirmations: number;
  explorer_url: string | null;
  provider: string | null;
  raw_response: unknown;
  status: "pending" | "verified" | "failed" | "manual";
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
}

export interface WithdrawalMethod {
  id: string;
  name: string;
  slug: string;
  method_type: string;
  network: string | null;
  icon: string | null;
  currency: string;
  min_amount: number;
  max_amount: number | null;
  charge_type: "fixed" | "percent";
  charge_value: number;
  processing_info: string | null;
  address_label: string;
  requires_address: boolean;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface WithdrawalRequest {
  id: string;
  reference: string;
  user_id: string;
  withdrawal_method_id: string;
  amount: number;
  fee: number;
  net_amount: number;
  currency: string;
  destination_details: Record<string, string>;
  payment_reference: string | null;
  status: RequestStatus;
  admin_notes: string | null;
  user_note: string | null;
  processed_by: string | null;
  processed_at: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
  withdrawal_method?: WithdrawalMethod | null;
}

export interface SupportTicket {
  id: string;
  reference: string;
  user_id: string;
  subject: string;
  category: string;
  priority: TicketPriority;
  status: TicketStatus;
  description: string;
  assigned_to: string | null;
  last_reply_at: string | null;
  last_reply_by: SenderType | null;
  resolved_at: string | null;
  closed_at: string | null;
  reopened_count: number;
  unread_admin: number;
  unread_user: number;
  created_at: string;
  updated_at: string;
  messages?: SupportMessage[];
  profile?: Pick<Profile, "id" | "first_name" | "last_name" | "email"> | null;
}

export interface SupportMessage {
  id: string;
  ticket_id: string;
  sender_id: string | null;
  sender_type: SenderType;
  sender_name: string;
  body: string;
  is_internal_note: boolean;
  read_by_user_at: string | null;
  read_by_admin_at: string | null;
  created_at: string;
  attachments?: SupportAttachment[];
}

export interface SupportAttachment {
  id: string;
  message_id: string;
  ticket_id: string;
  file_name: string;
  file_path: string;
  mime_type: string | null;
  size_bytes: number | null;
  uploaded_by: string | null;
  created_at: string;
  /** Short-lived signed URL, added on the server for display only. */
  signed_url?: string | null;
}

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string;
  link: string | null;
  meta: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
}

export interface PlatformSetting {
  id: string;
  key: string;
  value: unknown;
  group_name: string;
  label: string | null;
  value_type: string;
  description: string | null;
  is_public: boolean;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Currency {
  id: string;
  code: string;
  name: string;
  symbol: string;
  decimals: number;
  rate_to_base: number;
  is_base: boolean;
  is_active: boolean;
  display_order: number;
}

export interface ServiceOffering {
  id: string;
  slug: string;
  name: string;
  short_name: string | null;
  description: string;
  long_description: string | null;
  icon: string | null;
  features: string[];
  link: string | null;
  image_url: string | null;
  is_active: boolean;
  display_order: number;
}

export interface LegalPage {
  id: string;
  slug: string;
  title: string;
  content: string;
  status: "draft" | "published" | "archived";
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Faq {
  id: string;
  question: string;
  answer: string;
  category: string;
  display_order: number;
  is_active: boolean;
}

export interface Testimonial {
  id: string;
  author_name: string;
  author_role: string | null;
  author_avatar: string | null;
  company: string | null;
  content: string;
  rating: number;
  is_approved: boolean;
  is_featured: boolean;
  display_order: number;
}

export interface Partnership {
  id: string;
  name: string;
  logo_url: string | null;
  website_url: string | null;
  description: string | null;
  is_active: boolean;
  display_order: number;
}

export interface WebsiteContent {
  id: string;
  key: string;
  title: string | null;
  subtitle: string | null;
  body: string | null;
  meta: Record<string, unknown>;
  page_key: string;
  is_active: boolean;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  severity: string;
  audience: string;
  link: string | null;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
}

export interface AdminRole {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  permissions: string[];
  is_system: boolean;
  created_at: string;
}

export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role_id: string;
  avatar_url: string | null;
  is_active: boolean;
  is_superadmin: boolean;
  two_factor_enabled: boolean;
  last_login_at: string | null;
  created_at: string;
  role?: AdminRole | null;
}

export interface ActivityLog {
  id: string;
  admin_id: string | null;
  admin_email: string | null;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  description: string | null;
  meta: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
}

export interface EmailTemplate {
  id: string;
  key: string;
  name: string;
  category: string;
  subject: string;
  html_body: string;
  text_body: string | null;
  is_active: boolean;
  is_system: boolean;
  updated_at: string;
}

export interface EmailLog {
  id: string;
  to_email: string;
  template_key: string;
  subject: string;
  status: "queued" | "sent" | "failed" | "skipped";
  provider: string;
  provider_message_id: string | null;
  error: string | null;
  user_id: string | null;
  ticket_id: string | null;
  created_at: string;
  sent_at: string | null;
}

export interface FeeSetting {
  id: string;
  name: string;
  scope: string;
  charge_type: "fixed" | "percent";
  value: number;
  min_amount: number | null;
  max_amount: number | null;
  currency: string;
  description: string | null;
  is_active: boolean;
}

/** A paginated list response returned by the admin API. */
export interface Paginated<T> {
  rows: T[];
  count: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
