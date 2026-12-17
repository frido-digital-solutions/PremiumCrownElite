import type { Partnership } from "@/lib/types";

/**
 * The "In partnership with" strip.
 *
 * Each organisation is shown as a wordmark — the way a partner board reads on
 * a private-wealth site — rather than a placeholder image, so the band looks
 * the same on every screen and never shows a broken logo.
 */
export function Partnerships({
  partnerships,
}: {
  partnerships: Partnership[];
}) {
  if (!partnerships.length) return null;

  return (
    <div className="mt-10 grid grid-cols-5 gap-1.5 sm:gap-3 lg:gap-3.5">
      {partnerships.map((partnership) => {
        const content = (
          <div className="flex h-full flex-col items-center justify-center gap-1.5 rounded-card border border-line bg-surface px-1.5 py-4 text-center transition-[transform,box-shadow,border-color] duration-300 group-hover:-translate-y-0.5 group-hover:border-brand/40 group-hover:shadow-panel sm:gap-2.5 sm:px-3 sm:py-6 lg:px-4 lg:py-8">
            {partnership.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={partnership.logo_url}
                alt={partnership.name}
                className="h-5 w-auto max-w-full object-contain opacity-90 transition-opacity group-hover:opacity-100 sm:h-8 sm:max-w-[100px] lg:h-10 lg:max-w-[120px]"
              />
            ) : (
              <span className="font-display text-[9px] font-semibold uppercase tracking-[0.08em] text-ink sm:text-[13px] sm:tracking-[0.2em] lg:text-[16px]">
                {partnership.name}
              </span>
            )}

            <span
              className="h-px w-5 bg-brand/45 transition-colors group-hover:bg-brand/70 sm:w-7"
              aria-hidden
            />

            <p className="hidden text-[11.5px] leading-snug text-muted sm:block">
              {partnership.description ?? partnership.name}
            </p>
          </div>
        );

        return partnership.website_url ? (
          <a
            key={partnership.id}
            href={partnership.website_url}
            target="_blank"
            rel="noopener noreferrer"
            className="group block h-full"
          >
            {content}
          </a>
        ) : (
          <div key={partnership.id} className="group h-full">
            {content}
          </div>
        );
      })}
    </div>
  );
}

export function Stats({
  stats,
}: {
  stats: { label: string; value: string; hint?: string }[];
}) {
  if (!stats.length) return null;

  return (
    <div className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="rounded-card border border-white/10 bg-white/[0.04] p-6 text-center backdrop-blur"
        >
          <p className="text-[30px] font-semibold leading-none tracking-tight text-white tabular">
            {stat.value}
          </p>
          <p className="mt-2.5 text-[13px] font-medium text-brand">{stat.label}</p>
          {stat.hint ? (
            <p className="mt-1 text-[11.5px] text-slate-500">{stat.hint}</p>
          ) : null}
        </div>
      ))}
    </div>
  );
}
