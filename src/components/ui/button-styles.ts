import { cn } from "@/lib/utils";

/**
 * Button styling primitives.
 *
 * Kept in a separate module — without the "use client" directive — so that
 * server components can call `buttonStyles()` to style `<Link>` elements with
 * exactly the same classes as `<Button>`. A function exported from a client
 * module cannot be invoked during server rendering.
 */

export type Variant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger"
  | "link"
  | "success";

export type Size = "sm" | "md" | "lg" | "icon" | "icon-sm";

export const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-brand text-ink shadow-brand hover:bg-brand-strong active:bg-brand-strong disabled:hover:bg-brand",
  secondary:
    "bg-surface-2 text-body border border-line hover:bg-surface-3 hover:border-slate-300 disabled:hover:bg-surface-2",
  outline:
    "bg-transparent text-body border border-line hover:bg-surface-2 disabled:hover:bg-transparent",
  ghost:
    "bg-transparent text-muted hover:bg-surface-2 hover:text-body disabled:hover:bg-transparent",
  danger:
    "bg-danger text-white shadow-[0_8px_24px_-8px_rgb(225_29_72/0.5)] hover:bg-rose-700 active:bg-rose-800",
  success:
    "bg-accent text-white shadow-[0_8px_24px_-8px_rgb(16_185_129/0.5)] hover:bg-accent-strong",
  link: "bg-transparent text-brand underline-offset-4 hover:underline p-0 h-auto",
};

export const SIZES: Record<Size, string> = {
  sm: "h-9 px-3.5 text-[13px] gap-1.5 rounded-lg",
  md: "h-10 px-4 text-sm gap-2 rounded-[10px]",
  lg: "h-12 px-6 text-[15px] gap-2.5 rounded-xl",
  icon: "h-10 w-10 rounded-[10px]",
  "icon-sm": "h-8 w-8 rounded-lg",
};

/**
 * Class helper so `<Link>` elements can be styled exactly like `<Button>`.
 */
export function buttonStyles({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: Variant;
  size?: Size;
  className?: string;
} = {}) {
  return cn(
    "inline-flex items-center justify-center font-medium whitespace-nowrap",
    "transition-[background-color,box-shadow,transform,color] duration-150",
    "active:translate-y-px",
    "focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}
