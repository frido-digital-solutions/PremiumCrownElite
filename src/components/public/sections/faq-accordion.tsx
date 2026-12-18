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
    <div className="mx-auto mt-12 max-w-3xl divide-y divide-black/[0.07] overflow-hidden rounded-[26px] border border-black/[0.07] bg-white">
      {visible.map((faq, index) => {
        const isOpen = open === index;
        return (
          <div key={faq.id}>
            <h3>
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : index)}
                aria-expanded={isOpen}
                className="flex w-full items-start justify-between gap-5 px-6 py-5 text-left transition-colors hover:bg-[#faf8f4] sm:px-8"
              >
                <span className="text-[15px] font-medium leading-snug text-ink">
                  {faq.question}
                </span>
                <span
                  className={cn(
                    "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border transition-colors duration-300",
                    isOpen
                      ? "border-gold/40 bg-gold/10 text-gold-deep"
                      : "border-black/10 text-muted",
                  )}
                >
                  <ChevronDown
                    className={cn(
                      "size-4 transition-transform duration-300",
                      isOpen && "rotate-180",
                    )}
                    aria-hidden
                  />
                </span>
              </button>
            </h3>
            <div
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-300",
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
              )}
            >
              <div className="overflow-hidden">
                <p className="px-6 pb-6 text-[14px] leading-relaxed text-muted sm:px-8">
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
