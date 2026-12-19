import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonStyles } from "@/components/ui/button-styles";
import { Reveal } from "@/components/public/landing/reveal";

const SHOWCASE = [
  "/services/investment-management.jpg",
  "/services/account-management.jpg",
  "/services/crypto-deposits.jpg",
];

export const DEFAULT_STAT_DEPOSITED = "$593.88M";
export const DEFAULT_STAT_INVESTORS = "27.3M";

function CircledStat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <div className="relative inline-flex items-center justify-center px-10 py-4 sm:px-14">
        <svg
          viewBox="0 0 320 160"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden
          className="pointer-events-none absolute inset-0 h-full w-full text-gold"
        >
          <path
            d="M300 82C303 34 240 12 158 11C72 10 10 34 9 80C8 126 70 148 162 149C250 150 306 128 303 86C302 64 286 48 262 38"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </svg>
        <p className="relative font-display text-[54px] font-medium leading-none tracking-[-0.02em] text-ink tabular sm:text-[76px]">
          {value}
        </p>
      </div>
      <p className="mt-3 text-center text-[12px] font-medium uppercase tracking-[0.18em] text-muted">
        {label}
      </p>
    </div>
  );
}

/**
 * The figures band.
 */
export function TrustStats({
  about,
  mission,
  deposited,
  investors,
}: {
  about?: string;
  mission?: string;
  deposited?: string;
  investors?: string;
}) {
  const headlineStats = [
    {
      value: deposited?.trim() || DEFAULT_STAT_DEPOSITED,
      label: "Deposited and credited to date",
    },
    {
      value: investors?.trim() || DEFAULT_STAT_INVESTORS,
      label: "Investors served worldwide",
    },
  ];
  return (
    <section className="relative overflow-hidden bg-[#f4ede4] py-20 sm:py-24 lg:py-28">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
        <Reveal className="flex flex-col items-center text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-black/10 px-4 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-gold-deep">
            <span className="size-1.5 rotate-45 bg-gold" aria-hidden />
            The house in numbers
          </p>

          <div className="mt-7 flex flex-col items-center gap-8 sm:flex-row sm:items-start sm:justify-center sm:gap-4 lg:gap-16">
            {headlineStats.map((stat) => (
              <CircledStat
                key={stat.label}
                value={stat.value}
                label={stat.label}
              />
            ))}
          </div>

          <h2 className="mt-8 max-w-[22ch] font-display text-[34px] font-medium leading-[1.05] tracking-[-0.015em] text-ink text-balance sm:text-[46px] lg:text-[54px]">
            Clients trust us to move their{" "}
            <span className="italic text-gold-deep">capital.</span>
          </h2>

          <p className="mt-5 max-w-[62ch] text-[15.5px] leading-relaxed text-muted">
            Every deposit is checked against its evidence before it is credited.
            Every withdrawal is confirmed by PIN. Every movement stays on your
            account record.
          </p>

          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
            <Link
              href="/register"
              className={buttonStyles({
                variant: "primary",
                size: "lg",
                className:
                  "!h-[52px] !rounded-full !bg-ink !px-7 !text-[15px] !text-white hover:!bg-[#16233a]",
              })}
            >
              Start growing your wealth
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link
              href="/about"
              className="text-[13.5px] font-medium text-gold-deep transition-colors hover:text-gold"
            >
              About the house
            </Link>
          </div>
        </Reveal>

        <Reveal delay={160}>
          <div className="relative mx-auto mt-16 max-w-[980px] [perspective:1400px]">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-10 top-1/2 h-72 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(201,162,39,0.3),transparent)] blur-2xl"
            />
            <div className="lp-tilt relative grid grid-cols-3 items-center gap-3 sm:gap-6">
              {SHOWCASE.map((src, i) => (
                <div
                  key={src}
                  className={
                    i === 1
                      ? "overflow-hidden rounded-[18px] border border-white/10 bg-[#0b1220] shadow-[0_36px_70px_-30px_rgba(11,18,32,0.7)] sm:rounded-[28px]"
                      : "translate-y-5 overflow-hidden rounded-[16px] border border-white/10 bg-[#0b1220] shadow-[0_26px_50px_-28px_rgba(11,18,32,0.6)] sm:rounded-[24px]"
                  }
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt=""
                    loading="lazy"
                    className="aspect-[4/3] h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        {mission?.trim() ? (
          <Reveal delay={120}>
            <div className="mx-auto mt-20 max-w-[820px] text-center">
              <p className="font-display text-[24px] leading-snug text-ink sm:text-[30px]">
                “{mission.trim()}”
              </p>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-deep">
                Our mission
              </p>
              {about?.trim() ? (
                <p className="mx-auto mt-4 max-w-[62ch] text-[13px] leading-relaxed text-muted">
                  {about.trim()}
                </p>
              ) : null}
            </div>
          </Reveal>
        ) : null}
      </div>
    </section>
  );
}
