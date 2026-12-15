import Link from "next/link";
import { buildQuery, cn } from "@/lib/utils";

/**
 * Server-side pagination for the admin tables.
 * Links preserve the current search and filter values.
 */
export function AdminPagination({
  page,
  pageSize,
  count,
  totalPages,
  basePath,
  params,
  className,
}: {
  page: number;
  pageSize: number;
  count: number;
  totalPages: number;
  basePath: string;
  params: Record<string, string | number | undefined>;
  className?: string;
}) {
  if (count === 0) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, count);

  const href = (target: number) =>
    `${basePath}${buildQuery({ ...params, page: target > 1 ? target : undefined })}`;

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-between gap-3 rounded-card border border-line bg-surface px-4 py-3 sm:flex-row",
        className,
      )}
    >
      <p className="text-[12.5px] text-muted">
        Showing{" "}
        <span className="font-medium text-body tabular">{from}</span>–
        <span className="font-medium text-body tabular">{to}</span> of{" "}
        <span className="font-medium text-body tabular">
          {count.toLocaleString("en-US")}
        </span>
      </p>

      <div className="flex items-center gap-1.5">
        {page > 1 ? (
          <Link
            href={href(page - 1)}
            className="rounded-lg border border-line bg-surface px-3.5 py-2 text-[12.5px] font-medium text-body transition-colors hover:bg-surface-2"
          >
            Previous
          </Link>
        ) : null}
        <span className="px-2 text-[12.5px] text-muted tabular">
          Page {page} of {totalPages}
        </span>
        {page < totalPages ? (
          <Link
            href={href(page + 1)}
            className="rounded-lg border border-line bg-surface px-3.5 py-2 text-[12.5px] font-medium text-body transition-colors hover:bg-surface-2"
          >
            Next
          </Link>
        ) : null}
      </div>
    </div>
  );
}

/** Search + filter bar for the admin tables. */
export function AdminFilters({
  basePath,
  params,
  searchPlaceholder = "Search…",
  searchKey = "q",
  selects = [],
}: {
  basePath: string;
  params: Record<string, string | undefined>;
  searchPlaceholder?: string;
  searchKey?: string;
  selects?: {
    name: string;
    label: string;
    options: { value: string; label: string }[];
  }[];
}) {
  return (
    <form method="get" action={basePath} className="mb-4">
      <div className="flex flex-col gap-2.5 rounded-card border border-line bg-surface p-3 sm:flex-row">
        <input
          type="search"
          name={searchKey}
          defaultValue={params[searchKey] ?? ""}
          placeholder={searchPlaceholder}
          className="h-10 flex-1 rounded-[10px] border border-line bg-surface px-3.5 text-[13px] text-body placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
        />

        {selects.map((select) => (
          <select
            key={select.name}
            name={select.name}
            defaultValue={params[select.name] ?? "all"}
            className="h-10 rounded-[10px] border border-line bg-surface px-3 text-[13px] text-body focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          >
            <option value="all">{select.label}</option>
            {select.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        ))}

        <button
          type="submit"
          className="h-10 shrink-0 rounded-[10px] bg-ink px-4 text-[13px] font-medium text-white transition-colors hover:bg-ink-soft"
        >
          Apply
        </button>

        <Link
          href={basePath}
          className="flex h-10 shrink-0 items-center rounded-[10px] border border-line bg-surface px-4 text-[13px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-body"
        >
          Reset
        </Link>
      </div>
    </form>
  );
}
