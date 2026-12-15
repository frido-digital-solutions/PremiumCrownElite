"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { Faq } from "@/lib/types";
import { cn } from "@/lib/utils";

export function FaqAccordion({
  faqs,
  showAll = false,
}: {
  faqs: Faq[];
  showAll?: boolean;
}) {
  const [open, setOpen] = useState<number | null>(0);
  const visible = showAll ? faqs : faqs.slice(0, 6);

  if (!visible.length) return null;

  return (
    <div className="mx-auto mt-12 max-w-3xl divide-y divide-line overflow-hidden rounded-card border border-line bg-surface shadow-card">
      {visible.map((faq, index) => {
        const isOpen = open === index;
        return (
          <div key={faq.id}>
            <h3>
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : index)}
                aria-expanded={isOpen}
                className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-surface-2"
              >
                <span className="text-[14px] font-medium leading-snug text-body">
                  {faq.question}
                </span>
                <ChevronDown
                  className={cn(
                    "mt-0.5 size-4 shrink-0 text-muted transition-transform duration-200",
                    isOpen && "rotate-180 text-brand",
                  )}
                  aria-hidden
                />
              </button>
            </h3>
            <div
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-300",
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
              )}
            >
              <div className="overflow-hidden">
                <p className="px-5 pb-5 text-[13.5px] leading-relaxed text-muted">
                  {faq.answer}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
