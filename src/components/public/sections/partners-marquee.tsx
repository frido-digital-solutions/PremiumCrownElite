import type { Partnership } from "@/lib/types";
import { Marquee } from "@/components/public/landing/marquee";

/**
 * The partners band.
 *
 * A continuous row of the organisations the platform works with, drifting
 * right to left. The marks are the organisations' own artwork, shown on a
 * light ground at full colour, because a recoloured logo is not their logo.
 */
export function PartnersMarquee({
  partners,
}: {
  partners: Partnership[];
}) {
  if (!partners.length) return null;

  return (
    <section className="border-y border-black/[0.06] bg-white py-14 lg:py-16">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <p className="inline-flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.26em] text-gold-deep">
            <span className="h-px w-8 bg-gold" aria-hidden />
            In partnership with
          </p>
          <p className="max-w-[46ch] text-[13.5px] leading-relaxed text-muted">
            The institutions that move money, settle cards and hold the assets
            this platform works with.
          </p>
        </div>
      </div>

      <Marquee className="mt-9">
        {partners.map((partnership) => {
          const mark = (
            <span className="flex items-center gap-4 px-8 sm:px-12">
              {partnership.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={partnership.logo_url}
                  alt={partnership.name}
                  className="h-7 w-auto max-w-[150px] object-contain opacity-70 transition-opacity duration-300 hover:opacity-100 sm:h-9"
                />
              ) : (
                <span className="font-display text-[17px] font-semibold uppercase tracking-[0.16em] text-ink/70">
                  {partnership.name}
                </span>
              )}
              <span className="h-6 w-px bg-black/10" aria-hidden />
            </span>
          );

          return partnership.website_url ? (
            <a
              key={partnership.id}
              href={partnership.website_url}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0"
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
