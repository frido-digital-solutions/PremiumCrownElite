import {
  CreditCard,
  Headset,
  LineChart,
  ShieldCheck,
} from "lucide-react";
import { Reveal } from "@/components/public/landing/reveal";

const PAYMENT_MARKS = [
  { src: "/partners/visa.svg", alt: "Visa" },
  { src: "/partners/mastercard.svg", alt: "Mastercard" },
  { src: "/partners/swift.svg", alt: "SWIFT" },
  { src: "/crypto/btc.svg", alt: "Bitcoin" },
  { src: "/crypto/eth.svg", alt: "Ethereum" },
  { src: "/crypto/usdt.svg", alt: "USDT" },
  { src: "/crypto/usdc.svg", alt: "USDC" },
];

/**
 * The four trust pillars, in the same order a global trading platform uses:
 * compliance, payments, support and pricing.
 */
export function TrustPillars() {
  return (
    <section className="bg-[#f4ede4] py-20 sm:py-24 lg:py-28">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-[720px] text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-black/10 px-4 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-gold-deep">
            <span className="size-1.5 rotate-45 bg-gold" aria-hidden />
            Built for trust
          </p>
          <h2 className="mt-6 font-display text-[34px] font-medium leading-[1.05] tracking-[-0.015em] text-ink text-balance sm:text-[46px] lg:text-[54px]">
            Built for trust.{" "}
            <span className="italic text-gold-deep">Engineered for investors.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-[56ch] text-[15px] leading-relaxed text-muted">
            The essentials that matter most when real capital is on the line:
            strong controls, simple funding, always-on support and pricing you
            can see before you commit.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-5 md:grid-cols-2 lg:gap-6">
          <Reveal delay={40}>
            <article className="flex h-full flex-col rounded-[28px] border border-black/[0.06] bg-white p-7 shadow-[0_24px_60px_-40px_rgba(11,18,32,0.45)] sm:p-8">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-gold/12 text-gold-deep">
                <ShieldCheck className="size-5" aria-hidden />
              </span>
              <h3 className="mt-6 font-display text-[26px] font-medium leading-tight text-ink">
                Global regulatory compliance
              </h3>
              <p className="mt-3 text-[14px] leading-relaxed text-muted">
                Identity checks, audited transaction records and separate
                balance buckets protect every account. Gift card codes are
                encrypted before they are stored, and privileged actions are
                restricted to authorised administrators.
              </p>
              <ul className="mt-6 flex flex-wrap gap-2">
                {["Identity checks", "Encrypted records", "Segregated buckets"].map(
                  (item) => (
                    <li
                      key={item}
                      className="rounded-full border border-black/10 bg-[#f7f3ec] px-3 py-1 text-[11.5px] font-medium text-body"
                    >
                      {item}
                    </li>
                  ),
                )}
              </ul>
            </article>
          </Reveal>

          <Reveal delay={80}>
            <article className="flex h-full flex-col rounded-[28px] border border-black/[0.06] bg-white p-7 shadow-[0_24px_60px_-40px_rgba(11,18,32,0.45)] sm:p-8">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-gold/12 text-gold-deep">
                <CreditCard className="size-5" aria-hidden />
              </span>
              <h3 className="mt-6 font-display text-[26px] font-medium leading-tight text-ink">
                Seamless payments
              </h3>
              <p className="mt-3 text-[14px] leading-relaxed text-muted">
                Fund your account and withdraw through bank transfer, card
                rails and major crypto networks. Each deposit is verified
                before it is credited, and every withdrawal is confirmed with
                your PIN.
              </p>
              <ul className="mt-6 flex flex-wrap items-center gap-2.5">
                {PAYMENT_MARKS.map((mark) => (
                  <li
                    key={mark.alt}
                    className="flex h-10 items-center justify-center rounded-xl border border-black/[0.07] bg-[#f7f3ec] px-3.5"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={mark.src}
                      alt={mark.alt}
                      loading="lazy"
                      className="h-4 w-auto max-w-[64px] object-contain"
                    />
                  </li>
                ))}
              </ul>
            </article>
          </Reveal>

          <Reveal delay={120}>
            <article className="flex h-full flex-col rounded-[28px] border border-black/[0.06] bg-white p-7 shadow-[0_24px_60px_-40px_rgba(11,18,32,0.45)] sm:p-8">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-gold/12 text-gold-deep">
                <Headset className="size-5" aria-hidden />
              </span>
              <h3 className="mt-6 font-display text-[26px] font-medium leading-tight text-ink">
                24/7 dedicated support
              </h3>
              <p className="mt-3 text-[14px] leading-relaxed text-muted">
                Our client desk answers at any hour through the secure ticket
                centre in your dashboard. Attach documents, follow each reply
                and keep every conversation on record.
              </p>
              <p className="mt-6 text-[12px] font-medium text-gold-deep">
                In-app ticket centre · email updates · named agents
              </p>
            </article>
          </Reveal>

          <Reveal delay={160}>
            <article className="flex h-full flex-col rounded-[28px] border border-black/[0.06] bg-[#0b1220] p-7 text-white shadow-[0_30px_70px_-36px_rgba(11,18,32,0.75)] sm:p-8">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-gold/15 text-gold-soft">
                <LineChart className="size-5" aria-hidden />
              </span>
              <h3 className="mt-6 font-display text-[26px] font-medium leading-tight text-white">
                Competitive spreads. Clear pricing.
              </h3>
              <p className="mt-3 text-[14px] leading-relaxed text-slate-300">
                No hidden markups. Every fee is shown before you confirm a
                deposit, exchange, investment or withdrawal. Fixed company
                plans publish their exact return, and market assets publish
                their full return band with a guaranteed minimum.
              </p>
              <ul className="mt-6 grid gap-2 text-[12.5px] text-slate-300 sm:grid-cols-2">
                {[
                  "Fees shown upfront",
                  "Exact return on fixed plans",
                  "Guaranteed minimum on market assets",
                  "Full transaction ledger",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span className="size-1.5 rotate-45 bg-gold" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            </article>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
