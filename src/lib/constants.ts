/** Shared constants used across forms and the public site. */

export const COUNTRIES = [
  "United States",
  "United Kingdom",
  "Canada",
  "Nigeria",
  "Ghana",
  "Kenya",
  "South Africa",
  "Australia",
  "Germany",
  "France",
  "Spain",
  "Italy",
  "Netherlands",
  "Ireland",
  "Singapore",
  "United Arab Emirates",
  "Saudi Arabia",
  "Brazil",
  "Mexico",
  "India",
  "China",
  "Japan",
  "New Zealand",
  "Switzerland",
  "Sweden",
  "Norway",
  "Denmark",
  "Finland",
  "Poland",
  "Portugal",
  "Belgium",
  "Austria",
  "Other",
] as const;

export const SUPPORT_CATEGORIES = [
  { value: "general", label: "General enquiry" },
  { value: "deposit", label: "Deposit" },
  { value: "withdrawal", label: "Withdrawal" },
  { value: "investment", label: "Investment" },
  { value: "gift_card", label: "Gift card exchange" },
  { value: "account", label: "Account and access" },
  { value: "verification", label: "Identity verification" },
  { value: "technical", label: "Technical issue" },
] as const;

export const TICKET_PRIORITIES = [
  { value: "low", label: "Low — no impact" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High — affecting my account" },
  { value: "urgent", label: "Urgent — funds are blocked" },
] as const;

export const ADMIN_PERMISSIONS = [
  { group: "Users", items: [
    { key: "users.read", label: "View users" },
    { key: "users.write", label: "Edit user profiles" },
    { key: "users.suspend", label: "Suspend and reactivate accounts" },
    { key: "users.verify", label: "Verify account information" },
  ]},
  { group: "Financial operations", items: [
    { key: "deposits.read", label: "View deposits" },
    { key: "deposits.process", label: "Approve or decline deposits" },
    { key: "giftcards.read", label: "View gift card exchanges" },
    { key: "giftcards.process", label: "Approve or decline exchanges" },
    { key: "crypto.read", label: "View cryptocurrency deposits" },
    { key: "crypto.process", label: "Approve or decline crypto deposits" },
    { key: "withdrawals.read", label: "View withdrawals" },
    { key: "withdrawals.process", label: "Approve, decline and pay withdrawals" },
    { key: "investments.read", label: "View investments" },
    { key: "investments.process", label: "Activate, mature and settle investments" },
    { key: "plans.read", label: "View investment plans" },
    { key: "plans.write", label: "Manage investment plans" },
  ]},
  { group: "Customer support", items: [
    { key: "support.read", label: "View support tickets" },
    { key: "support.reply", label: "Reply to support tickets" },
  ]},
  { group: "Platform management", items: [
    { key: "content.read", label: "View website content" },
    { key: "content.write", label: "Edit website content" },
    { key: "settings.read", label: "View platform settings" },
    { key: "settings.write", label: "Change platform settings" },
    { key: "email.read", label: "View email templates and logs" },
    { key: "email.write", label: "Edit email templates" },
  ]},
  { group: "System", items: [
    { key: "reports.read", label: "View reports" },
    { key: "logs.read", label: "View activity logs" },
    { key: "admin.manage", label: "Manage administrators and roles" },
  ]},
] as const;

export const TRANSACTION_TYPE_LABELS: Record<string, string> = {
  deposit: "Deposit",
  gift_card_exchange: "Gift card exchange",
  investment_allocation: "Investment allocation",
  investment_settlement: "Investment settlement",
  investment_return: "Investment return",
  withdrawal: "Withdrawal",
  withdrawal_fee: "Withdrawal fee",
  refund: "Refund",
  adjustment: "Adjustment",
  fee: "Fee",
  bonus: "Bonus",
  chargeback: "Chargeback",
};

export const BUCKET_LABELS: Record<string, string> = {
  available: "Available",
  reserved: "Reserved",
  invested: "Invested",
  pending: "Pending",
};

export const PUBLIC_STAT_EXAMPLES = [
  { label: "Active accounts", value: "0", hint: "Registered clients" },
  { label: "Published plans", value: "0", hint: "Available products" },
  { label: "Support response", value: "—", hint: "Average first reply" },
];
