import Link from "next/link";

import { cn } from "@/lib/utils";
import { BrandMark } from "./brand-mark";

export interface BrandLockupProps {
  className?: string;
  /** `light` for dark backgrounds, `dark` for light backgrounds. */
  tone?: "light" | "dark";
  size?: number;
  href?: string | null;
  /** Renders the small "Premium wealth management" line under the wordmark. */
  showTagline?: boolean;
  animated?: boolean;
}

/**
 * The Premium Crown Elite lockup: crown mark + wordmark.
 */
export function BrandLockup({
  className,
  tone = "dark",
  size = 34,
  href = "/",
  showTagline = false,
  animated = false,
}: BrandLockupProps) {
  const content = (
    <span className={cn("flex items-center gap-3", className)}>
      <BrandMark size={size} animated={animated} />
      <span className="flex min-w-0 flex-col leading-none">
        <span
          className={cn(
            "font-display text-[15px] font-semibold tracking-[0.16em] uppercase",
            tone === "light" ? "text-white" : "text-ink",
          )}
        >
          Premium Crown
          <span className={tone === "light" ? "text-gold-soft" : "text-brand-strong"}>
            {" "}
            Elite
          </span>
        </span>
        {showTagline ? (
          <span
            className={cn(
              "mt-1 text-[10px] font-medium tracking-[0.22em] uppercase",
              tone === "light" ? "text-white/45" : "text-muted",
            )}
          >
            Private wealth management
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
