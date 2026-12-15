import { useId } from "react";

import { cn } from "@/lib/utils";

export interface BrandMarkProps {
  className?: string;
  /** Rendered size in pixels. */
  size?: number;
  /** `solid` for a dark tile behind the mark, `bare` for the mark alone. */
  variant?: "solid" | "bare";
  /** Adds a slow, premium shimmer sweep across the gold. */
  animated?: boolean;
  title?: string;
}

/**
 * The Premium Crown Elite crown mark.
 *
 * Drawn inline rather than loaded as an <img> so the gradient can be
 * animated and so it inherits crisp rendering at every size.
 */
export function BrandMark({
  className,
  size = 32,
  variant = "bare",
  animated = false,
  title = "Premium Crown Elite",
}: BrandMarkProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const gold = `pce-gold-${uid}`;
  const goldSoft = `pce-gold-soft-${uid}`;
  const jewel = `pce-jewel-${uid}`;
  const sweep = `pce-sweep-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role="img"
      aria-label={title}
      className={cn("shrink-0", className)}
    >
      <defs>
        <linearGradient id={gold} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F6E3A6" />
          <stop offset="28%" stopColor="#E0BC63" />
          <stop offset="62%" stopColor="#C39A32" />
          <stop offset="100%" stopColor="#9C7418" />
        </linearGradient>
        <linearGradient id={goldSoft} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F2D98E" />
          <stop offset="100%" stopColor="#B98F27" />
        </linearGradient>
        <linearGradient id={jewel} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8FF0D6" />
          <stop offset="55%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#0A7F5C" />
        </linearGradient>
        {animated ? (
          <linearGradient id={sweep} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="45%" stopColor="#ffffff" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        ) : null}
      </defs>

      {variant === "solid" ? (
        <rect width="64" height="64" rx="14" fill="#0B1220" />
      ) : null}

      <path
        fill={`url(#${gold})`}
        d="M32 6.5 37.4 24.8 51.6 14.9 46.2 42.4 17.8 42.4 12.4 14.9 26.6 24.8Z"
      />
      <path
        fill="#0B1220"
        fillOpacity=".16"
        d="M32 6.5 26.6 24.8 12.4 14.9 17.8 42.4 32 42.4Z"
      />
      <path
        fill="#FFFFFF"
        fillOpacity=".14"
        d="M32 6.5 37.4 24.8 51.6 14.9 46.2 42.4 32 42.4Z"
      />
      <path fill={`url(#${jewel})`} d="M32 1.5 36.6 8.6 32 15.7 27.4 8.6Z" />
      <rect x="14.6" y="43.6" width="34.8" height="9.6" rx="2.8" fill={`url(#${goldSoft})`} />
      <circle cx="32" cy="48.4" r="2.5" fill="#0B1220" fillOpacity=".38" />

      {animated ? (
        <g className="pce-shimmer" style={{ mixBlendMode: "overlay" }}>
          <rect x="-64" y="0" width="64" height="64" fill={`url(#${sweep})`} />
        </g>
      ) : null}
    </svg>
  );
}
