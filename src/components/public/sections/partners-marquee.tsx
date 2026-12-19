import type { Partnership } from "@/lib/types";
import { Marquee } from "@/components/public/landing/marquee";

/**
 * The partners band.
 *
 * A dark strip directly under the hero. Each partner mark sits on its own
 * white chip, so the logo keeps its true colours on the dark ground.
 */
export function PartnersMarquee({
  partners,
}: {
  partners: Partnership[];
}) {
  if (!partners.length) return null;

  return (
    <section className="relative overflow-hidden border-y border-white/[0.06] bg-[#070c17] py-11 lg:py-12">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
        <p className="text-center text-[10.5px] font-semibold uppercase tracking-[0.28em] text-slate-400">
          In partnership with
        </p>
      </div>

      <Marquee className="lp-marquee-mask mt-7">
        {partners.map((partnership) => {
          const mark = (
            <span className="flex items-center gap-3 px-3 sm:px-4">
              <span className="flex h-[54px] items-center justify-center rounded-2xl bg-white px-5 shadow-[0_10px_30px_-18px_rgba(0,0,0,0.8)]">
                {partnership.logo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={partnership.logo_url}
                    alt={partnership.name}
                    className="h-6 w-auto max-w-[110px] object-contain sm:h-7"
                  />
                ) : (
                  <span className="text-[13px] font-semibold uppercase tracking-[0.14em] text-ink">
                    {partnership.name}
                  </span>
                )}
              </span>
            </span>
          );

          return partnership.website_url ? (
            <a
              key={partnership.id}
              href={partnership.website_url}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0"
              aria-label={partnership.name}
            >
              {mark}
            </a>
          ) : (
            <span key={partnership.id} className="shrink-0">
              {mark}
            </span>
          );
        })}
      </Marquee>
    </section>
  );
}
