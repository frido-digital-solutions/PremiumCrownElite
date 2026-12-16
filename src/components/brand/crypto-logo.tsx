"use client";

import { cn } from "@/lib/utils";

export interface CryptoLogoProps {
  /** Asset ticker, e.g. `BTC`. */
  asset: string;
  /** Path or URL of the logo. Falls back to a branded monogram when empty. */
  logoUrl?: string | null;
  /** Brand colour used for the monogram, e.g. `#F7931A`. */
  brandColor?: string | null;
  /** Rendered size in pixels. */
  size?: number;
  className?: string;
}

/**
 * The logo of a cryptocurrency network.
 *
 * The icons are vendored under `/public/crypto`, so a wallet address is never
 * sent to an external image service and the branding works offline. When a
 * network has no logo the component falls back to a monogram drawn in the
 * network's brand colour.
 */
export function CryptoLogo({
  asset,
  logoUrl,
  brandColor,
  size = 40,
  className,
}: CryptoLogoProps) {
  const style = { width: size, height: size };

  if (logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logoUrl}
        alt={`${asset} logo`}
        width={size}
        height={size}
        className={cn("shrink-0 rounded-full object-contain", className)}
        style={style}
      />
    );
  }

  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-semibold text-white",
        className,
      )}
      style={{
        ...style,
        backgroundColor: brandColor || "#0B1220",
        fontSize: Math.max(9, Math.round(size * 0.32)),
        letterSpacing: "0.01em",
      }}
      aria-hidden
    >
      {asset.slice(0, 4).toUpperCase()}
    </span>
  );
}
