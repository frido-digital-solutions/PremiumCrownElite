import { Reveal } from "@/components/public/landing/reveal";
import { SectionHeading } from "@/components/public/section";

/**
 * The figures band.
 *
 * Every number here is read from the platform itself — accounts, published
 * plans, services on the account and the volume actually deposited and
 * credited. Nothing is projected and nothing is borrowed.
 */
export function TrustStats({
  stats,
  about,
  mission,
}: {
  stats: {
    deposited: number;
    plans: number;
    services: number;
    accounts: number;
  };
  about?: string;
  mission?: string;
}) {
  const money = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(stats.deposited);

  const figures = [
    {
      value: stats.deposited > 0 ? `${money}+` : money,
      label: "Deposited and credited to date",
      note: "Completed deposits verified into client accounts.",
    },
    {
      value: String(stats.plans),
      label: "Published investment plans",
      note: "Each with its duration, return and risk stated.",
    },
    {
      value: String(stats.services),
      label: "Services on one account",
      note: "Deposits, exchanges, investments and withdrawals.",
    },
    {
      value: String(stats.accounts),
      label: "Accounts opened on the platform",
      note: "Every one with a full activity history.",
    },
  ];

  return (
    <section className="relative overflow-hidden bg-[#f7f3ec] py-20 sm:py-24 lg:py-32">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
        <div className="grid items-center gap-14 lg:grid-cols-[0.95fr_1.05fr] lg:gap-20">
          <Reveal>
            <SectionHeading
              align="left"
              eyebrow="The house in numbers"
              title="We publish our own figures, not the market's."
              description="Most investment pages lead with returns. This one leads with what the platform has actually done — the accounts opened, the plans published and the capital deposited and credited, read straight from the ledger."
            />

            <div className="mt-9 rounded-[26px] border border-black/[0.07] bg-white p-7">
              <p className="font-display text-[26px] leading-snug text-ink sm:text-[30px]">
                {mission?.trim() ? mission.trim() : "Every deposit is checked against its source before a single unit of balance moves."}
              </p>
              <p className="mt-4 text-[12.5px] font-medium uppercase tracking-[0.18em] text-gold-deep">
                Our mission
              </p>
              {about?.trim() ? (
                <p className="mt-4 text-[13px] leading-relaxed text-muted">
                  {about.trim()}
                </p>
              ) : null}
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[26px] border border-black/[0.07] bg-black/[0.07]">
              {figures.map((figure, index) => (
                <div
                  key={figure.label}
                  className="relative bg-white p-7 sm:p-9"
                >
                  {index === 0 ? (
                    <svg
                      viewBox="0 0 220 40"
                      className="pointer-events-none absolute right-4 top-6 h-8 w-32 text-gold/35"
                      aria-hidden
                    >
                      <path
                        d="M4 26c26-18 46 14 72-2s48 10 72-6 44 8 68-6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    </svg>
                  ) : null}

                  <p className="font-display text-[38px] font-medium leading-none tracking-[-0.02em] text-ink tabular sm:text-[50px]">
                    {figure.value}
                  </p>
                  <p className="mt-4 text-[13.5px] font-medium leading-snug text-body">
                    {figure.label}
                  </p>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
                    {figure.note}
                  </p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
