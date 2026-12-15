"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export interface TabItem {
  value: string;
  label: React.ReactNode;
  badge?: React.ReactNode;
}

/** Underlined tab strip used across the dashboards. */
export function Tabs({
  items,
  defaultValue,
  value,
  onValueChange,
  className,
  children,
}: {
  items: TabItem[];
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  className?: string;
  children?: React.ReactNode;
}) {
  const [internal, setInternal] = useState(defaultValue ?? items[0]?.value ?? "");
  const active = value ?? internal;

  const select = (next: string) => {
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  };

  return (
    <div className={cn("w-full", className)}>
      <div
        role="tablist"
        className="flex gap-1 overflow-x-auto border-b border-line"
      >
        {items.map((item) => {
          const isActive = item.value === active;
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => select(item.value)}
              className={cn(
                "relative flex shrink-0 items-center gap-2 whitespace-nowrap px-3.5 pb-2.5 pt-2 text-[13px] font-medium transition-colors",
                isActive
                  ? "text-body after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-brand"
                  : "text-muted hover:text-body",
              )}
            >
              {item.label}
              {item.badge ? (
                <span className="rounded-full bg-surface-3 px-1.5 py-0.5 text-[10.5px] font-semibold text-muted tabular">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      {children ? <div className="pt-5">{children}</div> : null}
    </div>
  );
}

/** Pill-style segmented control for filters. */
export function SegmentedControl({
  items,
  value,
  onValueChange,
  className,
}: {
  items: { value: string; label: React.ReactNode; count?: number }[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "inline-flex flex-wrap gap-1 rounded-lg bg-surface-2 p-1",
        className,
      )}
    >
      {items.map((item) => {
        const isActive = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            onClick={() => onValueChange(item.value)}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-all",
              isActive
                ? "bg-surface text-body shadow-card"
                : "text-muted hover:text-body",
            )}
          >
            {item.label}
            {typeof item.count === "number" ? (
              <span className="text-[10.5px] text-muted tabular">{item.count}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
