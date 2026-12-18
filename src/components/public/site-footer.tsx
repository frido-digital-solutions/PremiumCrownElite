import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import {
  FacebookIcon,
  InstagramIcon,
  LinkedInIcon,
  TelegramIcon,
  XIcon,
} from "@/components/public/social-icons";
import { getAllLegalPages, getServices } from "@/lib/services/public-content";
import { getCompanyIdentity, getPublicSetting } from "@/lib/services/settings";
import { BrandLockup } from "@/components/brand/brand-lockup";
import {
  DEFAULT_ESTABLISHED_YEAR,
  formatYearRange,
  normaliseYear,
} from "@/lib/brand";

const SOCIAL_ICONS = {
  twitter: XIcon,
  linkedin: LinkedInIcon,
  facebook: FacebookIcon,
  telegram: TelegramIcon,
  instagram: InstagramIcon,
} as const;

export async function SiteFooter() {
  const [identity, services, legalPages, establishedRaw] = await Promise.all([
    getCompanyIdentity(),
    getServices(),
    getAllLegalPages(),
    getPublicSetting<number>("company_established_year", DEFAULT_ESTABLISHED_YEAR),
  ]);
  const establishedYear = normaliseYear(establishedRaw);

  const socials = Object.entries(identity.socialLinks ?? {}).filter(
    ([, value]) => Boolean(value),
  );

  const legalLinks = legalPages.map((page) => ({
    href: `/${page.slug}`,
    label: page.title,
  }));

  return (
    <footer className="relative overflow-hidden bg-[#0b1220] text-slate-400">
      <div aria-hidden className="absolute inset-0">
        <div className="absolute left-1/2 top-0 h-[320px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(201,162,39,0.14),transparent_65%)] blur-[80px]" />
        <div className="surface-grid absolute inset-0 opacity-[0.04]" />
      </div>

      <div className="relative mx-auto max-w-[1200px] px-5 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr_1fr_1.1fr]">
          {/* House */}
          <div>
            <BrandLockup tone="light" size={42} href="/" showTagline />
            <p className="mt-5 max-w-sm text-[13.5px] leading-relaxed text-slate-400">
              {identity.description}
            </p>

            {socials.length ? (
              <div className="mt-7 flex items-center gap-2">
                {socials.map(([network, url]) => {
                  const Icon =
                    SOCIAL_ICONS[network as keyof typeof SOCIAL_ICONS] ??
                    TelegramIcon;
                  return (
                    <a
                      key={network}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={network}
                      className="flex size-9 items-center justify-center rounded-full border border-white/10 text-slate-400 transition-colors hover:border-gold/40 hover:text-gold-soft"
                    >
                      <Icon className="size-4" aria-hidden />
                    </a>
                  );
                })}
              </div>
            ) : null}
          </div>

          {/* Services */}
          <div>
            <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-gold-soft">
              Services
            </h3>
            <ul className="mt-5 space-y-3">
              {services.slice(0, 6).map((service) => (
                <li key={service.id}>
                  <Link
                    href={service.link ?? `/services#${service.slug}`}
                    className="text-[13px] text-slate-400 transition-colors hover:text-white"
                  >
                    {service.short_name ?? service.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-gold-soft">
              Company
            </h3>
            <ul className="mt-5 space-y-3">
              {[
                { href: "/about", label: "About us" },
                { href: "/how-it-works", label: "How it works" },
                { href: "/investment-plans", label: "Investment plans" },
                { href: "/gift-card-exchange", label: "Gift card exchange" },
                { href: "/faq", label: "FAQ" },
                { href: "/contact", label: "Contact" },
              ].map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-[13px] text-slate-400 transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-gold-soft">
              Get in touch
            </h3>
            <ul className="mt-5 space-y-3.5">
              {identity.email ? (
                <li className="flex items-start gap-2.5 text-[13px]">
                  <Mail className="mt-0.5 size-4 shrink-0 text-gold-soft" aria-hidden />
                  <a
                    href={`mailto:${identity.email}`}
                    className="break-all text-slate-400 transition-colors hover:text-white"
                  >
                    {identity.email}
                  </a>
                </li>
              ) : null}
              {identity.phone ? (
                <li className="flex items-start gap-2.5 text-[13px]">
                  <Phone className="mt-0.5 size-4 shrink-0 text-gold-soft" aria-hidden />
                  <a
                    href={`tel:${identity.phone.replace(/[^\d+]/g, "")}`}
                    className="text-slate-400 transition-colors hover:text-white"
                  >
                    {identity.phone}
                  </a>
                </li>
              ) : null}
              {identity.address ? (
                <li className="flex items-start gap-2.5 text-[13px]">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-gold-soft" aria-hidden />
                  <span className="text-slate-400">{identity.address}</span>
                </li>
              ) : null}
            </ul>
          </div>
        </div>

        {/* Legal */}
        <div className="mt-14 border-t border-white/10 pt-9">
          <div className="flex flex-wrap gap-x-7 gap-y-3">
            {legalLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-[12.5px] text-slate-500 transition-colors hover:text-white"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/cookie-policy"
              className="text-[12.5px] text-slate-500 transition-colors hover:text-white"
            >
              Cookie policy
            </Link>
          </div>

          <p className="mt-8 max-w-[92ch] text-[11.5px] leading-relaxed text-slate-500">
            {identity.name} operates a private wealth management platform. The
            terms of every investment plan published on this site — including
            its duration, applicable return, minimum and maximum amount, and
            risk level — are shown before subscription and form part of the
            agreement you accept. Investments involve risk and capital is at
            risk; returns shown describe the terms applicable at the time of
            subscription and are not a guarantee of future performance. No
            deposit is credited until it has been reviewed against the evidence
            supplied. {identity.address ? `Registered address: ${identity.address}.` : ""}
          </p>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-7 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12px] text-slate-500">
            © {formatYearRange(establishedYear)} {identity.name}. All rights
            reserved.
          </p>
          <p className="text-[12px] text-slate-500">
            {identity.tagline || "Private wealth, precisely managed."}
          </p>
        </div>
      </div>

      {/* Oversized wordmark */}
      <div className="relative select-none overflow-hidden px-5 pb-6 sm:px-6 lg:px-8">
        <p
          aria-hidden
          className="whitespace-nowrap text-center font-display text-[13vw] font-medium leading-none tracking-[-0.02em] text-white/[0.05]"
        >
          Premium Crown Elite
        </p>
      </div>
    </footer>
  );
}
