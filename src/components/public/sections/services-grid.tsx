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
import { cn } from "@/lib/utils";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  TrendingUp,
  Gift,
  Landmark,
  Bitcoin,
  Wallet,
  Send,
};

export function ServicesGrid({ services }: { services: ServiceOffering[] }) {
  if (!services.length) return null;

  return (
    <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {services.map((service, index) => {
        const Icon = ICONS[service.icon ?? "Wallet"] ?? Wallet;
        const features = Array.isArray(service.features)
          ? (service.features as string[])
          : [];

        return (
          <article
            key={service.id}
            id={service.slug}
            className="group relative flex flex-col rounded-card border border-line bg-surface p-6 shadow-card transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-panel"
            style={{ animationDelay: `${index * 60}ms` }}
          >
            <span className="flex size-11 items-center justify-center rounded-xl bg-brand-soft text-brand-strong transition-colors group-hover:bg-brand group-hover:text-ink">
              <Icon className="size-5" aria-hidden />
            </span>

            <h3 className="mt-5 text-[16px] font-semibold tracking-tight text-body">
              {service.name}
            </h3>
            <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-muted">
              {service.description}
            </p>

            {features.length ? (
              <ul className="mt-4 space-y-2">
                {features.slice(0, 4).map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2 text-[12.5px] text-muted"
                  >
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand/60" />
                    {feature}
                  </li>
                ))}
              </ul>
            ) : null}

            <Link
              href={service.link ?? `/services#${service.slug}`}
              className={cn(
                "mt-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-brand",
                "transition-colors hover:text-brand-strong",
              )}
            >
              Learn more
              <ArrowRight
                className="size-3.5 transition-transform group-hover:translate-x-0.5"
                aria-hidden
              />
            </Link>
          </article>
        );
      })}
    </div>
  );
}
