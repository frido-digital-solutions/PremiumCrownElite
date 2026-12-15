/**
 * Small helpers shared by the dashboard pages.
 * Keeps transaction-type wording consistent across every view.
 */

export { daysBetween, formatCurrency, formatRelative, formatDateTime } from "@/lib/utils";

export const TREND_LABEL: Record<string, string> = {
  deposit: "Deposit",
  gift_card_exchange: "Gift card exchange",
  investment_allocation: "Investment allocation",
  investment_settlement: "Investment settlement",
  investment_return: "Investment return",
  withdrawal: "Withdrawal",
  withdrawal_fee: "Withdrawal fee",
  refund: "Refund",
  adjustment: "Account adjustment",
  fee: "Fee",
  bonus: "Bonus",
  chargeback: "Chargeback",
};

/** Human label for a balance bucket. */
export const BUCKET_LABEL: Record<string, string> = {
  available: "Available",
  reserved: "Reserved",
  invested: "Invested",
  pending: "Pending",
};
