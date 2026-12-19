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

/** 3D product artwork for each service, keyed by service slug. */
export const SERVICE_IMAGES: Record<string, string> = {
  "investment-management": "/services/investment-management.jpg",
  "gift-card-exchange": "/services/gift-card-exchange.jpg",
  "bank-deposits": "/services/bank-deposits.jpg",
  "crypto-deposits": "/services/crypto-deposits.jpg",
  "account-management": "/services/account-management.jpg",
  withdrawals: "/services/withdrawals.jpg",
};

/**
 * The service catalogue.
 *
 * Six large product cards on a warm ground. Each card is a deep navy panel so
 * the 3D render of that service sits on the same ground and reads as a single
 * object, the same way a product shot sits on its studio backdrop.
 */
export function ServicesGrid({ services }: { services: ServiceOffering[] }) {
  if (!services.length) return null;

  return (
    <div className="mt-14 grid gap-5 md:grid-cols-2 lg:gap-6">
      {services.map((service, index) => {
        const Icon = ICONS[service.icon ?? "Wallet"] ?? Wallet;
        const features = Array.isArray(service.features)
          ? (service.features as string[])
          : [];
        const image = service.image_url ?? SERVICE_IMAGES[service.slug];

        return (
          <Reveal key={service.id} delay={index * 60}>
            <article
              id={service.slug}
              className="group relative flex h-full min-h-[440px] flex-col overflow-hidden rounded-[30px] bg-[#0b1220] text-white transition-[transform,box-shadow] duration-500 hover:-translate-y-1.5 hover:shadow-[0_34px_70px_-34px_rgba(11,18,32,0.75)] md:flex-row"
            >
              <div
                aria-hidden
                className="pointer-events-none absolute -right-24 -top-24 h-[320px] w-[320px] rounded-full bg-[radial-gradient(circle,rgba(201,162,39,0.18),transparent_65%)] blur-2xl transition-opacity duration-500 group-hover:opacity-100 md:opacity-70"
              />
              <div
                aria-hidden
                className="surface-grid pointer-events-none absolute inset-0 opacity-[0.04]"
              />

              <div className="relative z-10 flex flex-1 flex-col p-8 sm:p-9">
                <div className="flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-2xl border border-gold/25 bg-gold/[0.08] text-gold-soft">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-gold-soft">
                    {service.short_name ?? "Service"}
                  </span>
                </div>

                <h3 className="mt-7 max-w-[14ch] font-display text-[30px] font-medium leading-[1.05] tracking-[-0.01em] text-white sm:text-[34px]">
                  {service.name}
                </h3>

                <p className="mt-3.5 max-w-[38ch] text-[14px] leading-relaxed text-slate-300">
                  {service.description}
                </p>

                {features.length ? (
                  <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2">
                    {features.slice(0, 3).map((feature) => (
                      <li
                        key={feature}
                        className="flex items-center gap-2 text-[12px] text-slate-400"
                      >
                        <span
                          className="size-1 rotate-45 bg-gold"
                          aria-hidden
                        />
                        {feature}
                      </li>
                    ))}
                  </ul>
                ) : null}

                <Link
                  href={service.link ?? `/services#${service.slug}`}
                  className="mt-auto inline-flex w-fit items-center gap-2 pt-8 text-[13.5px] font-medium text-gold-soft transition-colors hover:text-white"
                >
                  <span className="inline-flex h-10 items-center gap-2 rounded-full border border-white/20 px-5 transition-colors group-hover:border-gold/50 group-hover:bg-white/[0.06]">
                    {service.short_name
                      ? `Explore ${service.short_name.toLowerCase()}`
                      : "Explore"}
                    <ArrowRight
                      className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </span>
                </Link>
              </div>

              <div className="relative min-h-[220px] w-full overflow-hidden md:min-h-0 md:w-[44%]">
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={image}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05] md:[mask-image:linear-gradient(to_right,transparent_0%,black_22%)]"
                  />
                ) : (
                  <div className="absolute inset-0">
                    <ServiceArtwork slug={service.slug} />
                  </div>
                )}
              </div>
            </article>
          </Reveal>
        );
      })}
    </div>
  );
}
