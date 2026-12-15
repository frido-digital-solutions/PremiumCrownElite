import type { Partnership } from "@/lib/types";

export function Partnerships({
  partnerships,
}: {
  partnerships: Partnership[];
}) {
  if (!partnerships.length) return null;

  return (
    <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
      {partnerships.map((partnership) => {
        const content = (
          <div className="flex h-full flex-col items-center justify-center gap-3 rounded-card border border-line bg-surface px-4 py-7 text-center shadow-card transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-panel">
            {partnership.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={partnership.logo_url}
                alt={partnership.name}
                className="h-9 w-auto max-w-[120px] object-contain opacity-80 transition-opacity hover:opacity-100"
              />
            ) : (
              <span className="flex size-9 items-center justify-center rounded-lg bg-surface-2 text-[12px] font-semibold uppercase text-muted">
                {partnership.name.slice(0, 2)}
              </span>
            )}
            <p className="text-[12.5px] font-medium leading-snug text-body">
              {partnership.name}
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
          <div key={partnership.id} className="h-full">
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
