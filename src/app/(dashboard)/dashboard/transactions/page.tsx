import type { Metadata } from "next";
import { History, Search } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { TransactionsList } from "@/components/dashboard/transactions-list";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { getSessionProfile } from "@/lib/supabase/server";
import { getTransactions } from "@/lib/services/user";
import { buildQuery } from "@/lib/utils";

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

const STATUS_FILTERS = [
  { value: "all", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "processing", label: "Processing" },
  { value: "completed", label: "Completed" },
  { value: "paid", label: "Paid" },
  { value: "approved", label: "Approved" },
  { value: "declined", label: "Declined" },
  { value: "reversed", label: "Reversed" },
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
      <PageHeader eyebrow="Transactions" title="Transaction history" />

      {/* Filters */}
      <form method="get" className="mb-5">
        <Card>
          <CardContent className="space-y-2.5">
            <div className="relative">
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

            {/* Type and status always sit in one row, including on phones. */}
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2">
              <select
                name="type"
                defaultValue={type}
                aria-label="Transaction type"
                className="h-10 w-full min-w-0 rounded-[10px] border border-line bg-surface px-2.5 text-[12.5px] text-body focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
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
                aria-label="Transaction status"
                className="h-10 w-full min-w-0 rounded-[10px] border border-line bg-surface px-2.5 text-[12.5px] text-body focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              >
                {STATUS_FILTERS.map((filter) => (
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
            </div>
          </CardContent>
        </Card>
      </form>

      {/* Results */}
      <Card>
        <CardContent className="p-0">
          {result.rows.length ? (
            <TransactionsList rows={result.rows} variant="full" />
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
