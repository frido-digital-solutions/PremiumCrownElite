import { cn } from "@/lib/utils";

/**
 * Consistent page section wrapper.
 *
 * The public site runs on a warm paper rhythm rather than the cool grey the
 * product dashboard uses, so the marketing pages read as their own surface.
 */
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
    surface: "bg-white",
    canvas: "bg-[#f4ede4]",
    ink: "bg-[#0b1220] text-white",
  } as const;

  return (
    <section
      id={id}
      className={cn("py-20 sm:py-24 lg:py-32", tones[tone], className)}
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">{children}</div>
    </section>
  );
}

/** Eyebrow pill + heading + optional supporting copy. */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  invert = false,
  highlight,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "center" | "left";
  invert?: boolean;
  /** A single word in the title that carries the accent colour. */
  highlight?: string;
  className?: string;
}) {
  const heading = highlight ? (
    <>
      {title.split(highlight)[0]}
      <span className={invert ? "text-gold-soft" : "text-gold-deep"}>{highlight}</span>
      {title.split(highlight)[1]}
    </>
  ) : (
    title
  );

  return (
    <div
      className={cn(
        align === "center" ? "mx-auto max-w-3xl text-center" : "max-w-3xl",
        className,
      )}
    >
      {eyebrow ? (
        <p
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.24em]",
            invert
              ? "border-white/20 text-gold-soft"
              : "border-gold/35 bg-gold/[0.06] text-gold-deep",
          )}
        >
          <span
            className={cn(
              "size-1.5 rotate-45",
              invert ? "bg-gold-soft" : "bg-gold",
            )}
            aria-hidden
          />
          {eyebrow}
        </p>
      ) : null}

      <h2
        className={cn(
          "mt-6 font-display text-[34px] font-medium leading-[1.06] tracking-[-0.015em] text-balance sm:text-[46px] lg:text-[56px]",
          invert ? "text-white" : "text-ink",
        )}
      >
        {heading}
      </h2>

      {description ? (
        <p
          className={cn(
            "mt-5 text-[15.5px] leading-relaxed",
            invert ? "text-slate-300" : "text-muted",
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
