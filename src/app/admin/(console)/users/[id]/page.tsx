import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Ban,
  CircleDollarSign,
  Gift,
  Landmark,
  LifeBuoy,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { AdminActionForm } from "@/components/admin/processing-forms";
import { UserDangerZone } from "@/components/admin/user-danger-zone";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { createAdminClient } from "@/lib/supabase/admin";
import { adjustBalanceAction, updateUserStatusAction } from "@/app/actions/admin";
import { TRANSACTION_TYPE_LABELS } from "@/lib/constants";
import {
  ANNUAL_INCOME_BANDS,
  EMPLOYMENT_STATUS,
  INDUSTRIES,
  INTENDED_INVESTMENT_BANDS,
  INVESTING_EXPERIENCE,
  INVESTMENT_HORIZON,
  INVESTMENT_OBJECTIVES,
  LIQUID_NET_WORTH_BANDS,
  NET_WORTH_BANDS,
  REFERRAL_SOURCES,
  RISK_TOLERANCE,
  SOURCE_OF_FUNDS,
  type Option,
} from "@/lib/onboarding/steps";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatRelative,
} from "@/lib/utils";

/** Resolves a stored questionnaire value to its human label. */
function setupLabel(options: Option[], value: string | null | undefined) {
  if (!value) return "—";
  return options.find((option) => option.value === value)?.label ?? value;
}

export const metadata: Metadata = {
  title: "User details",
  description: "Full account record for a Premium Crown Elite client.",
};

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = createAdminClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!profile) notFound();

  const { data: account } = await supabase
    .from("user_accounts")
    .select("*")
    .eq("user_id", id)
    .maybeSingle();

  const [
    transactions,
    investments,
    deposits,
    withdrawals,
    giftCards,
    tickets,
    ledger,
  ] = await Promise.all([
    supabase
      .from("transactions")
      .select("*")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(12),
    supabase
      .from("investments")
      .select("*, plan:investment_plans(name)")
      .eq("user_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("deposit_requests")
      .select("*")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("withdrawal_requests")
      .select("*")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("gift_card_exchange_requests")
      .select("*, brand:gift_card_brands(name)")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("support_tickets")
      .select("*")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("ledger_entries")
      .select("*, transactions!inner(reference, type)")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(15),
  ]);

  const balances = [
    { label: "Available", value: Number(account?.available_balance ?? 0) },
    { label: "Reserved", value: Number(account?.reserved_balance ?? 0) },
    { label: "Invested", value: Number(account?.invested_balance ?? 0) },
    { label: "Pending", value: Number(account?.pending_balance ?? 0) },
  ];

  return (
    <>
      <Link
        href="/admin/users"
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted transition-colors hover:text-body"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        Back to users
      </Link>

      <PageHeader
        eyebrow={profile.account_number}
        title={`${profile.first_name} ${profile.last_name}`.trim() || profile.email}
        description={`${profile.email}${profile.phone ? ` · ${profile.phone}` : ""}${profile.country ? ` · ${profile.country}` : ""}`}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status={profile.status} />
            <Badge tone={profile.is_email_verified ? "positive" : "warning"}>
              {profile.is_email_verified ? "Email verified" : "Email unverified"}
            </Badge>
          </div>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.7fr_1fr]">
        <div className="space-y-4">
          {/* Balances */}
          <Card>
            <CardHeader>
              <CardTitle>Balances</CardTitle>
              <p className="text-[12px] text-muted">
                Updated {formatRelative(account?.updated_at)}
              </p>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-4">
                {balances.map((balance) => (
                  <div
                    key={balance.label}
                    className="rounded-xl bg-surface-2 p-3.5"
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-[0.07em] text-muted">
                      {balance.label}
                    </p>
                    <p className="mt-1.5 text-[16px] font-semibold text-body tabular">
                      {formatCurrency(balance.value)}
                    </p>
                  </div>
                ))}
              </div>

              <dl className="mt-4 grid gap-x-6 gap-y-2.5 border-t border-line pt-4 sm:grid-cols-2">
                {[
                  { label: "Lifetime deposited", value: account?.lifetime_deposited },
                  { label: "Lifetime withdrawn", value: account?.lifetime_withdrawn },
                  { label: "Lifetime invested", value: account?.lifetime_invested },
                  { label: "Lifetime returns", value: account?.lifetime_returns },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-3 text-[12.5px]"
                  >
                    <dt className="text-muted">{row.label}</dt>
                    <dd className="font-medium text-body tabular">
                      {formatCurrency(Number(row.value ?? 0))}
                    </dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>

          {/* Transactions */}
          <Card>
            <CardHeader>
              <CardTitle>Transaction history</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {transactions.data?.length ? (
                <ul className="divide-y divide-line">
                  {transactions.data.map((transaction) => (
                    <li
                      key={transaction.id}
                      className="flex items-center gap-3 px-5 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] font-medium text-body">
                          {TRANSACTION_TYPE_LABELS[transaction.type] ??
                            transaction.type}
                        </p>
                        <p className="truncate text-[11px] text-muted tabular">
                          {transaction.reference} ·{" "}
                          {formatDateTime(transaction.created_at)}
                        </p>
                      </div>
                      <StatusBadge status={transaction.status} />
                      <span className="w-24 shrink-0 text-right text-[12.5px] font-semibold text-body tabular">
                        {transaction.direction === "credit" ? "+" : "−"}
                        {formatCurrency(transaction.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState compact title="No transactions" description="This account has no ledger entries yet." />
              )}
            </CardContent>
          </Card>

          {/* Investments */}
          <Card>
            <CardHeader>
              <CardTitle>Investments</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {investments.data?.length ? (
                <ul className="divide-y divide-line">
                  {investments.data.map((investment) => (
                    <li
                      key={investment.id}
                      className="flex items-center gap-3 px-5 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] font-medium text-body">
                          {(investment.plan as { name?: string } | null)?.name ??
                            "Investment"}
                        </p>
                        <p className="truncate text-[11px] text-muted tabular">
                          {investment.reference} · matures{" "}
                          {formatDate(investment.expected_maturity_date)}
                        </p>
                      </div>
                      <StatusBadge status={investment.status} />
                      <span className="w-24 shrink-0 text-right text-[12.5px] font-semibold text-body tabular">
                        {formatCurrency(investment.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState compact title="No investments" description="This customer has no investment subscriptions." />
              )}
            </CardContent>
          </Card>

          {/* Requests */}
          <div className="grid gap-4 lg:grid-cols-3">
            <RequestList
              title="Deposits"
              icon={<Landmark className="size-4" aria-hidden />}
              rows={(deposits.data ?? []).map((row) => ({
                id: row.id,
                label: row.reference,
                meta: `${formatCurrency(row.amount)} · ${formatDate(row.created_at)}`,
                status: row.status,
              }))}
            />
            <RequestList
              title="Withdrawals"
              icon={<Wallet className="size-4" aria-hidden />}
              rows={(withdrawals.data ?? []).map((row) => ({
                id: row.id,
                label: row.reference,
                meta: `${formatCurrency(row.net_amount)} · ${formatDate(row.created_at)}`,
                status: row.status,
              }))}
            />
            <RequestList
              title="Gift cards"
              icon={<Gift className="size-4" aria-hidden />}
              rows={(giftCards.data ?? []).map((row) => ({
                id: row.id,
                label: row.reference,
                meta: `${formatCurrency(row.card_value)} · ${formatDate(row.created_at)}`,
                status: row.status,
              }))}
            />
          </div>

          {/* Ledger */}
          <Card>
            <CardHeader>
              <CardTitle>Ledger entries</CardTitle>
              <p className="text-[12px] text-muted">
                Every balance movement with the balance before and after.
              </p>
            </CardHeader>
            <CardContent className="p-0">
              {ledger.data?.length ? (
                <ul className="divide-y divide-line">
                  {ledger.data.map((entry) => {
                    const tx = entry.transactions as unknown as {
                      reference?: string;
                      type?: string;
                    };
                    return (
                      <li
                        key={entry.id}
                        className="flex items-center gap-3 px-5 py-3 text-[12px]"
                      >
                        <Badge tone={entry.direction === "credit" ? "positive" : "muted"}>
                          {entry.direction === "credit" ? "Credit" : "Debit"}
                        </Badge>
                        <span className="w-20 shrink-0 capitalize text-muted">
                          {entry.bucket}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-body">
                            {tx?.reference ?? "—"}
                          </p>
                          <p className="truncate text-[11px] text-muted">
                            {tx?.type ?? ""} · {formatDateTime(entry.created_at)}
                          </p>
                        </div>
                        <span className="w-24 shrink-0 text-right font-medium text-body tabular">
                          {formatCurrency(entry.amount)}
                        </span>
                        <span className="w-24 shrink-0 text-right text-[11px] text-muted tabular">
                          {Number(entry.balance_after).toLocaleString("en-US")}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EmptyState compact title="No ledger entries" description="No balance movements recorded." />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Account</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-2.5 text-[12.5px]">
                {[
                  { label: "Account number", value: profile.account_number },
                  { label: "Joined", value: formatDate(profile.created_at) },
                  {
                    label: "Last sign in",
                    value: profile.last_login_at
                      ? formatDateTime(profile.last_login_at)
                      : "—",
                  },
                  { label: "Country", value: profile.country ?? "—" },
                  { label: "Date of birth", value: profile.date_of_birth ?? "—" },
                  {
                    label: "Email verified at",
                    value: profile.email_verified_at
                      ? formatDate(profile.email_verified_at)
                      : "—",
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-3 border-b border-line pb-2.5 last:border-0 last:pb-0"
                  >
                    <dt className="text-muted">{row.label}</dt>
                    <dd className="text-right font-medium text-body">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>

              {profile.suspended_reason ? (
                <p className="mt-4 rounded-lg border-l-2 border-danger bg-rose-50 p-3 text-[12px] leading-relaxed text-rose-900">
                  {profile.suspended_reason}
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <CardTitle>Account setup</CardTitle>
                <Badge tone={profile.onboarding_completed_at ? "positive" : "warning"}>
                  {profile.onboarding_completed_at
                    ? "Complete"
                    : `Step ${profile.onboarding_step ?? 0} of 5`}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <dl className="space-y-2.5 text-[12.5px]">
                {[
                  {
                    label: "Employment",
                    value: setupLabel(EMPLOYMENT_STATUS, profile.employment_status),
                  },
                  { label: "Employer", value: profile.employer_name ?? "—" },
                  { label: "Occupation", value: profile.occupation ?? "—" },
                  {
                    label: "Industry",
                    value: setupLabel(INDUSTRIES, profile.industry),
                  },
                  {
                    label: "Annual income",
                    value: setupLabel(ANNUAL_INCOME_BANDS, profile.annual_income_band),
                  },
                  {
                    label: "Net worth",
                    value: setupLabel(NET_WORTH_BANDS, profile.net_worth_band),
                  },
                  {
                    label: "Liquid net worth",
                    value: setupLabel(
                      LIQUID_NET_WORTH_BANDS,
                      profile.liquid_net_worth_band,
                    ),
                  },
                  {
                    label: "Source of funds",
                    value:
                      (profile.source_of_funds ?? [])
                        .map((value: string) => setupLabel(SOURCE_OF_FUNDS, value))
                        .join(", ") || "—",
                  },
                  {
                    label: "Objective",
                    value: setupLabel(
                      INVESTMENT_OBJECTIVES,
                      profile.investment_objective,
                    ),
                  },
                  {
                    label: "Risk tolerance",
                    value: setupLabel(RISK_TOLERANCE, profile.risk_tolerance),
                  },
                  {
                    label: "Horizon",
                    value: setupLabel(INVESTMENT_HORIZON, profile.investment_horizon),
                  },
                  {
                    label: "Experience",
                    value: setupLabel(
                      INVESTING_EXPERIENCE,
                      profile.investing_experience,
                    ),
                  },
                  {
                    label: "6-month intent",
                    value: setupLabel(
                      INTENDED_INVESTMENT_BANDS,
                      profile.intended_investment_band,
                    ),
                  },
                  {
                    label: "Found us via",
                    value: setupLabel(REFERRAL_SOURCES, profile.referral_source),
                  },
                  {
                    label: "Referral detail",
                    value: profile.referral_detail ?? "—",
                  },
                  {
                    label: "Marketing opt-in",
                    value: profile.marketing_opt_in ? "Yes" : "No",
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-3 border-b border-line pb-2.5 last:border-0 last:pb-0"
                  >
                    <dt className="text-muted">{row.label}</dt>
                    <dd className="text-right font-medium text-body">
                      {row.value || "—"}
                    </dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-brand-strong" aria-hidden />
                Account status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                {(
                  [
                    { value: "active", label: "Reactivate" },
                    { value: "suspended", label: "Deactivate" },
                    { value: "closed", label: "Close" },
                  ] as const
                ).map((option) => (
                  <AdminStatusForm
                    key={option.value}
                    userId={profile.id}
                    status={option.value}
                    label={option.label}
                    current={profile.status}
                  />
                ))}
              </div>
              <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
                Deactivating or closing an account blocks sign-in immediately.
                Existing balances and records stay on the ledger. Reactivating
                the account restores access.
              </p>
            </CardContent>
          </Card>

          <UserDangerZone
            userId={profile.id}
            email={profile.email}
            fullName={`${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim()}
            status={profile.status}
          />

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CircleDollarSign className="size-4 text-brand-strong" aria-hidden />
                Balance adjustment
              </CardTitle>
            </CardHeader>
            <CardContent>
              <AdminActionForm
                action={adjustBalanceAction}
                submitLabel="Apply adjustment"
                className="space-y-3.5"
              >
                <input type="hidden" name="userId" value={profile.id} />

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-[12.5px] font-medium text-body">
                      Direction
                    </label>
                    <select
                      name="direction"
                      className="h-10 w-full rounded-[10px] border border-line bg-surface px-3 text-[13px] text-body focus:border-brand focus:outline-none"
                    >
                      <option value="credit">Credit</option>
                      <option value="debit">Debit</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[12.5px] font-medium text-body">
                      Type
                    </label>
                    <select
                      name="type"
                      className="h-10 w-full rounded-[10px] border border-line bg-surface px-3 text-[13px] text-body focus:border-brand focus:outline-none"
                    >
                      <option value="adjustment">Adjustment</option>
                      <option value="refund">Refund</option>
                      <option value="bonus">Bonus</option>
                      <option value="fee">Fee</option>
                      <option value="chargeback">Chargeback</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[12.5px] font-medium text-body">
                    Amount
                  </label>
                  <input
                    name="amount"
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    className="h-10 w-full rounded-[10px] border border-line bg-surface px-3.5 text-[13px] text-body focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[12.5px] font-medium text-body">
                    Reason
                  </label>
                  <input
                    name="reason"
                    required
                    placeholder="Why this adjustment is being made"
                    className="h-10 w-full rounded-[10px] border border-line bg-surface px-3.5 text-[13px] text-body placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[12.5px] font-medium text-body">
                    Reference
                  </label>
                  <input
                    name="reference"
                    placeholder="Optional external reference"
                    className="h-10 w-full rounded-[10px] border border-line bg-surface px-3.5 text-[13px] text-body placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>
              </AdminActionForm>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <LifeBuoy className="size-4 text-brand-strong" aria-hidden />
                Support history
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {tickets.data?.length ? (
                <ul className="divide-y divide-line">
                  {tickets.data.map((ticket) => (
                    <li key={ticket.id} className="px-5 py-3">
                      <Link
                        href={`/admin/support/${ticket.id}`}
                        className="block truncate text-[12.5px] font-medium text-body hover:text-brand"
                      >
                        {ticket.subject}
                      </Link>
                      <div className="mt-1 flex items-center gap-2">
                        <StatusBadge status={ticket.status} />
                        <span className="text-[11px] text-muted tabular">
                          {ticket.reference}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState compact title="No tickets" description="This customer has not contacted support." />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

function RequestList({
  title,
  icon,
  rows,
}: {
  title: string;
  icon: React.ReactNode;
  rows: { id: string; label: string; meta: string; status: string }[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-[13.5px]">
          {icon}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length ? (
          <ul className="divide-y divide-line">
            {rows.map((row) => (
              <li key={row.id} className="px-4 py-3">
                <p className="truncate font-mono text-[11.5px] text-body">{row.label}</p>
                <p className="mt-0.5 text-[11px] text-muted">{row.meta}</p>
                <div className="mt-1">
                  <StatusBadge status={row.status} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState compact title="None" description="No requests recorded." />
        )}
      </CardContent>
    </Card>
  );
}

function AdminStatusForm({
  userId,
  status,
  label,
  current,
}: {
  userId: string;
  status: string;
  label: string;
  current: string;
}) {
  if (current === status) {
    return (
      <span className="flex h-9 flex-1 items-center justify-center rounded-lg border border-line bg-surface-2 text-[12px] font-medium text-muted">
        {label}
      </span>
    );
  }

  return (
    <AdminActionForm
      action={updateUserStatusAction}
      submitLabel={label}
      variant={status === "suspended" ? "danger" : "secondary"}
      className="flex-1"
    >
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="status" value={status} />
      <input
        name="reason"
        placeholder="Reason (optional)"
        className="h-9 w-full rounded-lg border border-line bg-surface px-3 text-[12px] text-body placeholder:text-slate-400 focus:border-brand focus:outline-none"
      />
    </AdminActionForm>
  );
}
