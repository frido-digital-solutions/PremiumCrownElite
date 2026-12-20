"use client";

import { useEffect, useRef } from "react";
import { lockBodyScroll, unlockBodyScroll } from "@/lib/modal-scroll";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Bottom sheet used across the customer dashboard.
 *
 * Slides up from the bottom of the screen on every size, with a grab handle,
 * a scrollable body and safe-area padding so it sits correctly on phones.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current();
      }
    };
    document.addEventListener("keydown", onKey);
    lockBodyScroll();
    return () => {
      document.removeEventListener("keydown", onKey);
      unlockBodyScroll();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center" role="presentation">
      <div
        className="absolute inset-0 animate-fade-in bg-ink/55 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : undefined}
        className={cn(
          "relative z-10 flex max-h-[88vh] w-full animate-sheet-up flex-col rounded-t-[22px] bg-surface shadow-panel sm:max-w-xl",
          className,
        )}
      >
        <div className="flex justify-center pt-2.5" aria-hidden>
          <span className="h-1 w-10 rounded-full bg-slate-300" />
        </div>

        <div className="flex items-start justify-between gap-4 px-5 pb-3.5 pt-2.5">
          <div className="min-w-0">
            <h2 className="text-[16px] font-semibold tracking-tight text-body">{title}</h2>
            {subtitle ? (
              <p className="mt-0.5 text-[12.5px] text-muted">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-1 rounded-lg p-1.5 text-muted transition-colors hover:bg-surface-2 hover:text-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          >
            <X className="size-4.5" aria-hidden />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">{children}</div>

        {footer ? (
          <div className="border-t border-line bg-surface-2 px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        ) : (
          <div className="pb-[env(safe-area-inset-bottom)]" aria-hidden />
        )}
      </div>
    </div>
  );
}
