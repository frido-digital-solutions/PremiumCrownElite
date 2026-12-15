"use client";

import { cn } from "@/lib/utils";

export interface Column<T> {
  /** Stable key for the column. */
  key: string;
  header: React.ReactNode;
  /** Cell renderer. */
  render: (row: T, index: number) => React.ReactNode;
  /** Extra classes for the header + body cells. */
  className?: string;
  align?: "left" | "right" | "center";
  /** Hide this column on the mobile card layout. */
  hideOnMobile?: boolean;
  /** Label used on the mobile card layout. */
  mobileLabel?: string;
  /** Render as a plain string on mobile (no node allowed). */
  mobileValue?: (row: T) => React.ReactNode;
}

const ALIGN = {
  left: "text-left",
  right: "text-right",
  center: "text-center",
} as const;

/**
 * A responsive data table.
 *
 * On md and above it renders a real table with sticky-friendly spacing.
 * On small screens each row collapses into a stacked card so no column is
 * ever horizontally squeezed into illegibility.
 */
export function ResponsiveTable<T>({
  columns,
  rows,
  getKey,
  empty,
  loading,
  className,
  onRowClick,
}: {
  columns: Column<T>[];
  rows: T[];
  getKey: (row: T, index: number) => string;
  empty?: React.ReactNode;
  loading?: boolean;
  className?: string;
  onRowClick?: (row: T) => void;
}) {
  if (loading) {
    return (
      <div className={cn("overflow-hidden rounded-card border border-line bg-surface", className)}>
        <div className="divide-y divide-line">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-5 py-4">
              <div className="skeleton h-3.5 w-24 rounded" />
              <div className="skeleton h-3.5 flex-1 rounded" />
              <div className="skeleton h-3.5 w-16 rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!rows.length) {
    return <div className={cn("rounded-card border border-line bg-surface", className)}>{empty}</div>;
  }

  return (
    <div className={cn("overflow-hidden rounded-card border border-line bg-surface", className)}>
      {/* Desktop */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-line bg-surface-2">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cn(
                    "px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted",
                    ALIGN[column.align ?? "left"],
                    column.className,
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row, index) => (
              <tr
                key={getKey(row, index)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  "transition-colors hover:bg-surface-2",
                  onRowClick && "cursor-pointer",
                )}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cn(
                      "px-5 py-3.5 align-middle text-[13px] text-body",
                      ALIGN[column.align ?? "left"],
                      column.className,
                    )}
                  >
                    {column.render(row, index)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile */}
      <ul className="divide-y divide-line md:hidden">
        {rows.map((row, index) => (
          <li
            key={getKey(row, index)}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            className={cn("px-4 py-3.5", onRowClick && "cursor-pointer active:bg-surface-2")}
          >
            <dl className="space-y-2">
              {columns
                .filter((column) => !column.hideOnMobile)
                .map((column) => (
                  <div
                    key={column.key}
                    className={cn(
                      "flex items-start justify-between gap-4",
                      column.align === "right" && "flex-row-reverse",
                      column.align === "center" && "flex-row-reverse",
                    )}
                  >
                    <dt className="shrink-0 text-[11.5px] font-medium uppercase tracking-[0.05em] text-muted">
                      {column.mobileLabel ?? column.header}
                    </dt>
                    <dd className="min-w-0 flex-1 text-right text-[13px] text-body">
                      {column.mobileValue
                        ? column.mobileValue(row)
                        : column.render(row, index)}
                    </dd>
                  </div>
                ))}
            </dl>
          </li>
        ))}
      </ul>
    </div>
  );
}
