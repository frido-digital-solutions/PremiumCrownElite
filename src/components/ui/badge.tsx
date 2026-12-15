import { cn } from "@/lib/utils";

type Tone =
  | "neutral"
  | "brand"
  | "positive"
  | "negative"
  | "warning"
  | "info"
  | "violet"
  | "muted";

const TONES: Record<Tone, string> = {
  neutral: "bg-slate-100 text-slate-700 ring-slate-200",
  muted: "bg-surface-3 text-muted ring-line",
  brand: "bg-brand-soft text-brand-strong ring-amber-200",
  positive: "bg-emerald-50 text-accent-strong ring-emerald-200",
  negative: "bg-rose-50 text-danger ring-rose-200",
  warning: "bg-amber-50 text-amber-700 ring-amber-200",
  info: "bg-sky-50 text-sky-700 ring-sky-200",
  violet: "bg-violet-50 text-violet-700 ring-violet-200",
};

export function Badge({
  tone = "neutral",
  className,
  children,
  dot = false,
}: {
  tone?: Tone;
  className?: string;
  children: React.ReactNode;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium ring-1 ring-inset",
        TONES[tone],
        className,
      )}
    >
      {dot ? <span className="size-1.5 rounded-full bg-current opacity-70" /> : null}
      {children}
    </span>
  );
}

/** Maps a workflow status onto a tone + human label. */
const STATUS_MAP: Record<string, { tone: Tone; label: string }> = {
  pending: { tone: "warning", label: "Pending" },
  processing: { tone: "info", label: "Processing" },
  under_review: { tone: "info", label: "Under review" },
  info_requested: { tone: "warning", label: "Info requested" },
  approved: { tone: "positive", label: "Approved" },
  paid: { tone: "positive", label: "Paid" },
  completed: { tone: "positive", label: "Completed" },
  declined: { tone: "negative", label: "Declined" },
  rejected: { tone: "negative", label: "Rejected" },
  failed: { tone: "negative", label: "Failed" },
  reversed: { tone: "neutral", label: "Reversed" },
  expired: { tone: "muted", label: "Expired" },
  cancelled: { tone: "muted", label: "Cancelled" },
  refunded: { tone: "info", label: "Refunded" },
  active: { tone: "positive", label: "Active" },
  matured: { tone: "info", label: "Matured" },
  suspended: { tone: "negative", label: "Suspended" },
  draft: { tone: "muted", label: "Draft" },
  inactive: { tone: "muted", label: "Inactive" },
  archived: { tone: "muted", label: "Archived" },
  open: { tone: "info", label: "Open" },
  in_progress: { tone: "info", label: "In progress" },
  awaiting_user: { tone: "warning", label: "Awaiting you" },
  awaiting_admin: { tone: "brand", label: "Awaiting reply" },
  resolved: { tone: "positive", label: "Resolved" },
  closed: { tone: "muted", label: "Closed" },
  unverified: { tone: "muted", label: "Unverified" },
  verified: { tone: "positive", label: "Verified" },
  credit: { tone: "positive", label: "Credit" },
  debit: { tone: "negative", label: "Debit" },
};

export function StatusBadge({
  status,
  className,
}: {
  status: string | null | undefined;
  className?: string;
}) {
  const key = (status ?? "").toLowerCase();
  const entry = STATUS_MAP[key] ?? { tone: "neutral" as Tone, label: status ?? "—" };
  return (
    <Badge tone={entry.tone} dot className={className}>
      {entry.label}
    </Badge>
  );
}
