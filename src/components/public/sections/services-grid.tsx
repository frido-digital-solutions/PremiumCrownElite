import Link from "next/link";
import {
  ArrowRight,
  Bitcoin,
  Gift,
  Landmark,
  Send,
  TrendingUp,
  Wallet,
} from "lucide-react";
import type { ServiceOffering } from "@/lib/types";
import { ServiceArtwork } from "@/components/public/landing/artwork";
import { Reveal } from "@/components/public/landing/reveal";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  TrendingUp,
  Gift,
  Landmark,
  Bitcoin,
  Wallet,
  Send,
};

/**
 * The service catalogue.
 *
 * Each service is presented the way a product line should be: an illustration
 * that belongs to it, the plain description, the things it actually does, and
 * one way in.
 */
export function ServicesGrid({ services }: { services: ServiceOffering[] }) {
  if (!services.length) return null;

  return (
    <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {services.map((service, index) => {
        const Icon = ICONS[service.icon ?? "Wallet"] ?? Wallet;
        const features = Array.isArray(service.features)
          ? (service.features as string[])
          : [];

        return (
          <Reveal key={service.id} delay={index * 70}>
            <article
              id={service.slug}
              className="group flex h-full flex-col overflow-hidden rounded-[28px] border border-black/[0.07] bg-white transition-[transform,box-shadow,border-color] duration-500 hover:-translate-y-1.5 hover:border-gold/35 hover:shadow-[0_28px_60px_-30px_rgba(11,18,32,0.45)]"
            >
              <div className="relative aspect-[16/10] overflow-hidden">
                <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.04]">
                  <ServiceArtwork slug={service.slug} />
                </div>
                <span className="absolute left-5 top-5 flex size-11 items-center justify-center rounded-2xl bg-white/95 text-ink shadow-[0_8px_20px_-10px_rgba(11,18,32,0.6)] backdrop-blur">
                  <Icon className="size-5" aria-hidden />
                </span>
              </div>

              <div className="flex flex-1 flex-col p-7">
                <h3 className="font-display text-[25px] font-medium leading-tight text-ink">
                  {service.name}
                </h3>
                <p className="mt-3 flex-1 text-[14px] leading-relaxed text-muted">
                  {service.description}
                </p>

                {features.length ? (
                  <ul className="mt-5 space-y-2">
                    {features.slice(0, 4).map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2.5 text-[13px] leading-snug text-body/80"
                      >
                        <span
                          className="mt-1.5 size-1.5 shrink-0 rotate-45 bg-gold"
                          aria-hidden
                        />
                        {feature}
                      </li>
                    ))}
                  </ul>
                ) : null}

                <Link
                  href={service.link ?? `/services#${service.slug}`}
                  className="mt-7 inline-flex w-fit items-center gap-2 rounded-full border border-black/10 px-5 py-2.5 text-[13px] font-medium text-ink transition-colors duration-300 hover:border-gold/50 hover:bg-gold/[0.06] hover:text-gold-deep"
                >
                  {service.short_name ? `Explore ${service.short_name.toLowerCase()}` : "Explore"}
                  <ArrowRight
                    className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              </div>
            </article>
          </Reveal>
        );
      })}
    </div>
  );
}
