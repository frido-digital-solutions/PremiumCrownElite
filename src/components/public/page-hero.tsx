import { cn } from "@/lib/utils";

/** Dark banner used at the top of every public sub-page. */
export function PageHero({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-ink">
      <div className="surface-grid absolute inset-0 opacity-[0.14]" aria-hidden />
      <div
        className="absolute -right-24 -top-24 size-[420px] rounded-full opacity-25 blur-[100px]"
        style={{
          background: "radial-gradient(circle, var(--vc-brand), transparent 65%)",
        }}
        aria-hidden
      />

      <div className="relative mx-auto max-w-[1200px] px-5 py-14 sm:px-6 lg:px-8 lg:py-18">
        {eyebrow ? (
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="mt-2.5 max-w-[24ch] text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] text-white sm:text-[38px]">
          {title}
        </h1>
        {description ? (
          <p className="mt-4 max-w-[62ch] text-[14.5px] leading-relaxed text-slate-400">
            {description}
          </p>
        ) : null}
        {children ? <div className="mt-7">{children}</div> : null}
      </div>
    </section>
  );
}

/** Breadcrumb trail for nested public pages. */
export function Breadcrumbs({
  items,
  className,
}: {
  items: { label: string; href?: string }[];
  className?: string;
}) {
  return (
    <nav aria-label="Breadcrumb" className={cn("text-[12.5px]", className)}>
      <ol className="flex flex-wrap items-center gap-1.5 text-muted">
        {items.map((item, index) => (
          <li key={item.label} className="flex items-center gap-1.5">
            {index > 0 ? <span className="text-line">/</span> : null}
            {item.href ? (
              <a href={item.href} className="transition-colors hover:text-body">
                {item.label}
              </a>
            ) : (
              <span className="text-body">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
