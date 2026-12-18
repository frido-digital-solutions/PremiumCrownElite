import { cn } from "@/lib/utils";

/**
 * An infinite horizontal marquee.
 *
 * The children are rendered twice and the track is translated by exactly half
 * its own width, so the loop is seamless at any content width. Hovering pauses
 * it, which keeps the logos readable.
 */
export function Marquee({
  children,
  className,
  innerClassName,
}: {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
}) {
  return (
    <div className={cn("lp-marquee overflow-hidden", className)}>
      <div className={cn("lp-marquee-track flex w-max items-center", innerClassName)}>
        <div className="flex shrink-0 items-center">{children}</div>
        <div className="flex shrink-0 items-center" aria-hidden>
          {children}
        </div>
      </div>
    </div>
  );
}
