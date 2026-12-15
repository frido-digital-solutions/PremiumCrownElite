import { cn } from "@/lib/utils";

/** Consistent page section wrapper. */
export function Section({
  children,
  className,
  tone = "surface",
  id,
}: {
  children: React.ReactNode;
  className?: string;
  tone?: "surface" | "canvas" | "ink";
  id?: string;
}) {
  const tones = {
    surface: "bg-surface",
    canvas: "bg-canvas",
    ink: "bg-ink text-white",
  } as const;

  return (
    <section
      id={id}
      className={cn("py-16 sm:py-20 lg:py-24", tones[tone], className)}
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">{children}</div>
    </section>
  );
}

/** Eyebrow + heading + optional supporting copy. */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  invert = false,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "center" | "left";
  invert?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl",
        className,
      )}
    >
      {eyebrow ? (
        <p
          className={cn(
            "text-[11px] font-semibold uppercase tracking-[0.14em]",
            invert ? "text-brand" : "text-brand-strong",
          )}
        >
          {eyebrow}
        </p>
      ) : null}
      <h2
        className={cn(
          "mt-2.5 text-[27px] font-semibold leading-[1.2] tracking-[-0.02em] sm:text-[32px]",
          invert ? "text-white" : "text-body",
        )}
      >
        {title}
      </h2>
      {description ? (
        <p
          className={cn(
            "mt-3.5 text-[14px] leading-relaxed",
            invert ? "text-slate-400" : "text-muted",
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
