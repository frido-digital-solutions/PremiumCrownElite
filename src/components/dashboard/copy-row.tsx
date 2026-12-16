"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A value with a copy button.
 *
 * The value is copied to the clipboard as soon as the row is pressed, and the
 * button confirms that it worked.
 */
export function CopyRow({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1800);
        } catch {
          setCopied(false);
        }
      }}
      className={cn(
        "flex w-full items-center justify-between gap-3 rounded-lg border border-line bg-surface-2 px-3 py-2.5 text-left transition-colors hover:border-brand/40",
        className,
      )}
    >
      <span className="min-w-0">
        <span className="block text-[11px] uppercase tracking-[0.06em] text-muted">
          {label}
        </span>
        <span className="mt-0.5 block truncate font-mono text-[12.5px] text-body">
          {value}
        </span>
      </span>
      <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-surface text-muted">
        {copied ? (
          <Check className="size-3.5 text-accent-strong" aria-hidden />
        ) : (
          <Copy className="size-3.5" aria-hidden />
        )}
      </span>
    </button>
  );
}
