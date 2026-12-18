import Link from "next/link";

import { cn } from "@/lib/utils";
import { BrandMark } from "./brand-mark";

export interface BrandLockupProps {
  className?: string;
  /** `light` for dark backgrounds, `dark` for light backgrounds. */
  tone?: "light" | "dark";
  size?: number;
  href?: string | null;
  /** Renders the "Private wealth house" line under the wordmark. */
  showTagline?: boolean;
  animated?: boolean;
}

/**
 * The Premium Crown Elite lockup: the monogram seal beside a stacked
 * wordmark. The seal carries the colour, the wordmark stays typographic, so
 * the identity reads the same at every size.
 */
export function BrandLockup({
  className,
  tone = "dark",
  size = 34,
  href = "/",
  showTagline = false,
  animated = false,
}: BrandLockupProps) {
  const light = tone === "light";
  const content = (
    <span className={cn("flex items-center gap-3", className)}>
      <BrandMark
        size={size}
        animated={animated}
        className={light ? "text-gold-soft" : "text-ink"}
      />
      <span className="flex min-w-0 flex-col leading-none">
        <span
          className={cn(
            "font-display text-[19px] font-semibold leading-none tracking-[0.01em]",
            light ? "text-white" : "text-ink",
          )}
        >
          Premium Crown
        </span>
        <span className="mt-1.5 flex items-center gap-2">
          <span className={cn("h-px w-4", light ? "bg-gold-soft/60" : "bg-gold")} />
          <span
            className={cn(
              "text-[9.5px] font-semibold uppercase tracking-[0.42em]",
              light ? "text-gold-soft" : "text-gold-deep",
            )}
          >
            Elite
          </span>
        </span>
        {showTagline ? (
          <span
            className={cn(
              "mt-1.5 text-[10px] font-medium uppercase tracking-[0.22em]",
              light ? "text-white/45" : "text-muted",
            )}
          >
            Private wealth house
          </span>
        ) : null}
      </span>
    </span>
  );

  if (!href) return content;

  return (
    <Link href={href} className="inline-flex" aria-label="Premium Crown Elite — home">
      {content}
    </Link>
  );
}
