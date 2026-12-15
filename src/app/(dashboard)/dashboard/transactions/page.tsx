import type { Metadata } from "next";
import { ArrowDownLeft, ArrowUpRight, History, Search } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { getSessionProfile } from "@/lib/supabase/server";
import { getTransactions } from "@/lib/services/user";
import { TRANSACTION_TYPE_LABELS } from "@/lib/constants";
import { buildQuery, formatCurrency, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Transactions",
  description: "Your complete transaction history.",
};

const FILTERS = [
  { value: "all", label: "All types" },
  { value: "deposit", label: "Deposits" },
  { value: "gift_card_exchange", label: "Gift cards" },
  { value: "investment_allocation", label: "Investments" },
  { value: "investment_settlement", label: "Settlements" },
  { value: "investment_return", label: "Returns" },
  { value: "withdrawal", label: "Withdrawals" },
  { value: "withdrawal_fee", label: "Fees" },
  { value: "refund", label: "Refunds" },
  { value: "adjustment", label: "Adjustments" },
];

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{
    type?: string;
    status?: string;
    q?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;
  const { user } = await getSessionProfile();
  if (!user) return null;

  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const type = params.type ?? "all";
  const status = params.status ?? "all";
  const search = params.q ?? "";

  const result = await getTransactions(user.id, {
    type,
    status,
    search,
    page,
    pageSize: 20,
  });

  const query = (overrides: Record<string, string | number | undefined>) =>
    buildQuery({
      type: type !== "all" ? type : undefined,
      status: status !== "all" ? status : undefined,
      q: search || undefined,
      page: page > 1 ? page : undefined,
      ...overrides,
    });

  return (
    <>
      <PageHeader
        eyebrow="Transactions"
        title="Transaction history"
        description="Every movement on your account with its reference, type, status and the exact amount that was applied."
      />

      {/* Filters */}
      <form method="get" className="mb-5">
        <Card>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                aria-hidden
              />
              <input
                type="search"
                name="q"
                defaultValue={search}
                placeholder="Search by reference or description"
                className="h-10 w-full rounded-[10px] border border-line bg-surface pl-9 pr-3.5 text-[13px] text-body placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>

            <select
              name="type"
              defaultValue={type}
              className="h-10 rounded-[10px] border border-line bg-surface px-3 text-[13px] text-body focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            >
              {FILTERS.map((filter) => (
                <option key={filter.value} value={filter.value}>
                  {filter.label}
                </option>
              ))}
            </select>

            <select
              name="status"
              defaultValue={status}
              className="h-10 rounded-[10px] border border-line bg-surface px-3 text-[13px] text-body focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            >
              {[
                { value: "all", label: "All statuses" },
                { value: "pending", label: "Pending" },
                { value: "processing", label: "Processing" },
                { value: "completed", label: "Completed" },
                { value: "paid", label: "Paid" },
                { value: "approved", label: "Approved" },
                { value: "declined", label: "Declined" },
                { value: "reversed", label: "Reversed" },
              ].map((filter) => (
                <option key={filter.value} value={filter.value}>
                  {filter.label}
                </option>
              ))}
            </select>

            <button
              type="submit"
              className="h-10 shrink-0 rounded-[10px] bg-ink px-4 text-[13px] font-medium text-white transition-colors hover:bg-ink-soft"
            >
              Apply
            </button>
          </CardContent>
        </Card>
      </form>

      {/* Results */}
      <Card>
        <CardContent className="p-0">
          {result.rows.length ? (
            <ul className="divide-y divide-line">
              {result.rows.map((transaction) => (
                <li
                  key={transaction.id}
                  className="flex flex-wrap items-center gap-3.5 px-5 py-4 transition-colors hover:bg-surface-2"
                >
                  <span
                    className={
                      transaction.direction === "credit"
                        ? "flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-accent-strong"
                        : "flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-muted"
                    }
                  >
                    {transaction.direction === "credit" ? (
                      <ArrowDownLeft className="size-[18px]" aria-hidden />
                    ) : (
                      <ArrowUpRight className="size-[18px]" aria-hidden />
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-medium text-body">
                      {TRANSACTION_TYPE_LABELS[transaction.type] ?? transaction.type}
                    </p>
                    <p className="mt-0.5 truncate text-[11.5px] text-muted">
                      {transaction.description || transaction.reference}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted tabular">
                      {transaction.reference} ·{" "}
                      {formatDateTime(transaction.created_at)}
                    </p>
                  </div>

                  <div className="flex w-32 flex-col items-end gap-1.5">
                    <p
                      className={
                        transaction.direction === "credit"
                          ? "text-[14px] font-semibold text-accent-strong tabular"
                          : "text-[14px] font-semibold text-body tabular"
                      }
                    >
                      {transaction.direction === "credit" ? "+" : "−"}
                      {formatCurrency(transaction.amount, transaction.currency)}
                    </p>
                    <StatusBadge status={transaction.status} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={<History className="size-6" aria-hidden />}
              title="No transactions match"
              description={
                search || type !== "all" || status !== "all"
                  ? "Try clearing the filters or searching for a different reference."
                  : "Your deposits, exchanges, investments and withdrawals will appear here."
              }
            />
          )}
        </CardContent>
      </Card>

      {result.totalPages > 1 ? (
        <nav
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface px-4 py-3"
          aria-label="Pagination"
        >
          <p className="text-[12.5px] text-muted">
            Showing{" "}
            <span className="font-medium text-body tabular">
              {(page - 1) * result.pageSize + 1}
            </span>
            –
            <span className="font-medium text-body tabular">
              {Math.min(page * result.pageSize, result.count)}
            </span>{" "}
            of{" "}
            <span className="font-medium text-body tabular">
              {result.count.toLocaleString("en-US")}
            </span>{" "}
            transactions
          </p>

          <div className="flex items-center gap-1.5">
            {page > 1 ? (
              <a
                href={`/dashboard/transactions${query({ page: page - 1 })}`}
                className="rounded-lg border border-line bg-surface px-3.5 py-2 text-[12.5px] font-medium text-body transition-colors hover:bg-surface-2"
              >
                Previous
              </a>
            ) : null}
            {page < result.totalPages ? (
              <a
                href={`/dashboard/transactions${query({ page: page + 1 })}`}
                className="rounded-lg border border-line bg-surface px-3.5 py-2 text-[12.5px] font-medium text-body transition-colors hover:bg-surface-2"
              >
                Next
              </a>
            ) : null}
          </div>
        </nav>
      ) : null}
    </>
  );
}
