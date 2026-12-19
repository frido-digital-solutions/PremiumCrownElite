"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface SegmentedTab {
  id: string;
  label: string;
  content: ReactNode;
}

/**
 * A clean two-or-more option switch that shows one panel at a time.
 * Panels stay mounted so forms inside them keep their state.
 */
export function SegmentedSwitch({
  tabs,
  defaultValue,
  className,
  size = "md",
}: {
  tabs: SegmentedTab[];
  defaultValue?: string;
  className?: string;
  size?: "sm" | "md";
}) {
  const [active, setActive] = useState(defaultValue ?? tabs[0]?.id ?? "");

  return (
    <div className={className}>
      <div
        role="tablist"
        className="inline-flex w-full max-w-md rounded-xl border border-line bg-surface-2 p-1 sm:w-auto"
      >
        {tabs.map((tab) => {
          const selected = tab.id === active;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActive(tab.id)}
              className={cn(
                "flex-1 whitespace-nowrap rounded-lg px-4 font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                size === "sm" ? "py-1.5 text-[12px]" : "py-2 text-[13px]",
                selected
                  ? "bg-surface text-brand-strong shadow-card"
                  : "text-muted hover:text-body",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          hidden={tab.id !== active}
          className="mt-5"
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
