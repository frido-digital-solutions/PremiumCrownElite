import { cn, initials } from "@/lib/utils";

const SIZES = {
  xs: "size-7 text-[11px]",
  sm: "size-9 text-[12.5px]",
  md: "size-11 text-[14px]",
  lg: "size-14 text-[17px]",
  xl: "size-20 text-[24px]",
} as const;

const TONES = [
  "bg-slate-200 text-slate-700",
  "bg-sky-100 text-sky-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-violet-100 text-violet-700",
  "bg-rose-100 text-rose-700",
] as const;

function toneFor(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return TONES[hash % TONES.length];
}

export function Avatar({
  name,
  src,
  size = "md",
  className,
  rounded = "full",
}: {
  name?: string | null;
  src?: string | null;
  size?: keyof typeof SIZES;
  className?: string;
  rounded?: "full" | "lg";
}) {
  const label = name?.trim() || "User";
  const radius = rounded === "full" ? "rounded-full" : "rounded-xl";

  if (src) {
    return (
      <img
        src={src}
        alt={label}
        className={cn(
          "shrink-0 object-cover ring-1 ring-black/5",
          radius,
          SIZES[size],
          className,
        )}
      />
    );
  }

  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center font-semibold uppercase",
        radius,
        SIZES[size],
        toneFor(label),
        className,
      )}
    >
      {initials(label)}
    </span>
  );
}
