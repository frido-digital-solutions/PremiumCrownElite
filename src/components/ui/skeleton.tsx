import { cn } from "@/lib/utils";

export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("skeleton rounded-md", className)} {...props} />;
}

/** Determinate progress bar, used for investment term progress. */
export function Progress({
  value,
  className,
  tone = "brand",
  showLabel = false,
}: {
  value: number;
  className?: string;
  tone?: "brand" | "accent" | "danger";
  showLabel?: boolean;
}) {
  const clamped = Math.min(Math.max(Number(value) || 0, 0), 100);
  const tones = {
    brand: "bg-brand",
    accent: "bg-accent",
    danger: "bg-danger",
  } as const;

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3"
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={cn("h-full rounded-full transition-[width] duration-700", tones[tone])}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showLabel ? (
        <span className="text-[11.5px] font-medium text-muted tabular">
          {Math.round(clamped)}%
        </span>
      ) : null}
    </div>
  );
}
