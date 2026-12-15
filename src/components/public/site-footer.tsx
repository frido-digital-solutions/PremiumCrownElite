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
import { getCompanyIdentity } from "@/lib/services/settings";

const SOCIAL_ICONS = {
  twitter: XIcon,
  linkedin: LinkedInIcon,
  facebook: FacebookIcon,
  telegram: TelegramIcon,
  instagram: InstagramIcon,
} as const;

export async function SiteFooter() {
  const [identity, services, legalPages] = await Promise.all([
    getCompanyIdentity(),
    getServices(),
    getAllLegalPages(),
  ]);

  const socials = Object.entries(identity.socialLinks ?? {}).filter(
    ([, value]) => Boolean(value),
  );

  const legalLinks = legalPages.map((page) => ({
    href: `/${page.slug}`,
    label: page.title,
  }));

  return (
    <footer className="border-t border-line bg-ink text-slate-400">
      <div className="mx-auto max-w-[1200px] px-5 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          {/* About */}
          <div>
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-brand text-ink">
                <svg viewBox="0 0 24 24" className="size-5" fill="none" aria-hidden>
                  <path
                    d="M3 17l6-6 4 4 7-7"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="text-[16px] font-semibold tracking-tight text-white">
                {identity.name}
              </span>
            </Link>

            <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-slate-400">
              {identity.description}
            </p>

            {socials.length ? (
              <div className="mt-6 flex items-center gap-2">
                {socials.map(([network, url]) => {
                  const Icon = SOCIAL_ICONS[network as keyof typeof SOCIAL_ICONS] ?? TelegramIcon;
                  return (
                    <a
                      key={network}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={network}
                      className="flex size-9 items-center justify-center rounded-lg bg-white/5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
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
            <h3 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-white">
              Services
            </h3>
            <ul className="mt-4 space-y-2.5">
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
            <h3 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-white">
              Company
            </h3>
            <ul className="mt-4 space-y-2.5">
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
            <h3 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-white">
              Get in touch
            </h3>
            <ul className="mt-4 space-y-3">
              {identity.email ? (
                <li className="flex items-start gap-2.5 text-[13px]">
                  <Mail className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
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
                  <Phone className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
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
                  <MapPin className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                  <span className="text-slate-400">{identity.address}</span>
                </li>
              ) : null}
            </ul>
          </div>
        </div>

        {/* Legal */}
        {legalLinks.length ? (
          <div className="mt-12 border-t border-white/10 pt-8">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Important links
            </h3>
            <ul className="mt-3.5 flex flex-wrap gap-x-6 gap-y-2.5">
              {legalLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-[12.5px] text-slate-400 transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/cookie-policy"
                  className="text-[12.5px] text-slate-400 transition-colors hover:text-white"
                >
                  Cookie policy
                </Link>
              </li>
            </ul>
          </div>
        ) : null}

        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-7 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12px] text-slate-500">
            © {new Date().getFullYear()} {identity.name}. All rights reserved.
          </p>
          <p className="max-w-xl text-[11.5px] leading-relaxed text-slate-500">
            Investments involve risk and capital is at risk. Returns shown on
            this site describe the terms applicable at the time of subscription
            and are not a guarantee of future performance.
          </p>
        </div>
      </div>
    </footer>
  );
}
