import { cn } from "@/lib/utils";

export interface BrandMarkProps {
  className?: string;
  /** Rendered size in pixels. */
  size?: number;
  /** `solid` adds a rounded dark tile behind the emblem (app icons). */
  variant?: "solid" | "bare";
  /** Draws the monoline on mount instead of showing it finished. */
  animated?: boolean;
  title?: string;
}

/**
 * The Premium Crown Elite mark: a monogram seal.
 *
 * A thin ring carries one monoline device — a "P" bowl over an "E", sharing a
 * single stem, so the three initials of the house read as one mark instead of
 * three letters. Nothing in the device is decorative, and all of it is
 * `currentColor`, so the same geometry serves a dark ground, a light ground,
 * an app tile or a 16px favicon without a second drawing.
 */
export function BrandMark({
  className,
  size = 32,
  variant = "bare",
  animated = false,
  title = "Premium Crown Elite",
}: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role="img"
      aria-label={title}
      className={cn("shrink-0", className)}
    >
      {variant === "solid" ? (
        <rect width="64" height="64" rx="15" fill="#0B1220" />
      ) : null}

      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="butt"
        strokeLinejoin="miter"
        className={animated ? "pce-mark-draw" : undefined}
      >
        {/* seal */}
        <circle cx="32" cy="32" r="26" />
        {/* shared stem */}
        <path d="M23 14V50" />
        {/* P bowl */}
        <path d="M23 14H32A8.5 8.5 0 0 1 32 31.5" />
        {/* E arms */}
        <path d="M23 31.5H40.5" />
        <path d="M23 40.75H40.5" />
        <path d="M23 50H40.5" />
      </g>
    </svg>
  );
}
