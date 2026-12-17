import { useId } from "react";

import { cn } from "@/lib/utils";

export interface BrandMarkProps {
  className?: string;
  /** Rendered size in pixels. */
  size?: number;
  /** `solid` adds a rounded dark tile behind the emblem (app icons). */
  variant?: "solid" | "bare";
  /** Adds a slow shimmer sweep across the gold. */
  animated?: boolean;
  title?: string;
}

/**
 * The Premium Crown Elite emblem: a gold-edged shield carrying a five-point
 * crown. Drawn inline so the gold can be animated and stays crisp at any size.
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
  const edge = `pce-edge-${uid}`;
  const sweep = `pce-sweep-${uid}`;
  const clip = `pce-clip-${uid}`;
  const shield = "M32 2.5 57 10.5v19.2c0 15.2-10.2 26.2-25 31.8C17.2 55.900 7 44.900 7 29.700V10.500Z";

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
          <stop offset="0%" stopColor="#F7E7B0" />
          <stop offset="35%" stopColor="#E2BE62" />
          <stop offset="70%" stopColor="#C59B30" />
          <stop offset="100%" stopColor="#8E6A16" />
        </linearGradient>
        <linearGradient id={edge} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F2D98E" />
          <stop offset="100%" stopColor="#9C7418" />
        </linearGradient>
        <clipPath id={clip}>
          <path d={shield} />
        </clipPath>
        {animated ? (
          <linearGradient id={sweep} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        ) : null}
      </defs>

      {variant === "solid" ? (
        <rect width="64" height="64" rx="14" fill="#070C17" />
      ) : null}

      <path d={shield} fill="#0B1220" stroke={`url(#${edge})`} strokeWidth="2.4" strokeLinejoin="round" />
      <path
        d="M32 6.8 53 13.4v16.2c0 12.900-8.500 22.300-21 27.200C19.500 51.900 11 42.500 11 29.600V13.400Z"
        fill="none"
        stroke="#C59B30"
        strokeOpacity=".35"
        strokeWidth=".8"
      />

      {/* five-point crown */}
      <path
        fill={`url(#${gold})`}
        d="M16.500 40.500 14.800 21.800 24.600 30 32 16.500 39.400 30 49.200 21.800 47.500 40.500Z"
      />
      <path fill="#0B1220" fillOpacity=".2" d="M32 16.500 24.600 30 14.800 21.800 16.500 40.500H32Z" />
      <circle cx="14.800" cy="20" r="2.200" fill={`url(#${gold})`} />
      <circle cx="32" cy="14.600" r="2.600" fill={`url(#${gold})`} />
      <circle cx="49.200" cy="20" r="2.200" fill={`url(#${gold})`} />
      <rect x="16" y="42.600" width="32" height="5.400" rx="1.600" fill={`url(#${gold})`} />
      <path d="M32 43.900 34 45.300 32 46.700 30 45.300Z" fill="#0B1220" fillOpacity=".55" />

      {animated ? (
        <g clipPath={`url(#${clip})`}>
          <g className="pce-shimmer" style={{ mixBlendMode: "overlay" }}>
            <rect x="-64" y="0" width="64" height="64" fill={`url(#${sweep})`} />
          </g>
        </g>
      ) : null}
    </svg>
  );
}
