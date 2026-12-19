import { KeyRound, ScrollText, ShieldCheck } from "lucide-react";
import { Reveal } from "@/components/public/landing/reveal";

const NOTES = [
  {
    icon: ShieldCheck,
    title: "Verified before credited",
    body: "Deposits and gift card exchanges are reviewed against the evidence you send before any balance is moved.",
  },
  {
    icon: KeyRound,
    title: "Authorised by your PIN",
    body: "Every deposit, withdrawal and investment is authorised with a 4-digit transaction PIN before the request is accepted.",
  },
  {
    icon: ScrollText,
    title: "Recorded line by line",
    body: "Each request carries a reference, a status and an activity history you can read in your own dashboard.",
  },
];

/**
 * The controls band.
 *
 * A deep navy card on the cream ground, with a gold lock render at the top
 * and the three controls that guard every movement. Each line describes
 * something the platform actually does — no claim we cannot evidence.
 */
export function SecurityBand() {
  return (
    <section className="bg-[#f4ede4] pb-20 sm:pb-24 lg:pb-28">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
        <div className="relative isolate overflow-hidden rounded-[36px] bg-[#0b1220] px-6 pb-10 pt-14 text-center sm:px-10 lg:px-16 lg:pb-14 lg:pt-16">
          <div aria-hidden className="absolute inset-0 -z-10">
            <div className="absolute left-1/2 top-[-20%] h-[440px] w-[720px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(201,162,39,0.2),transparent_64%)] blur-[80px]" />
            <div className="absolute bottom-[-30%] left-[-10%] h-[360px] w-[360px] rounded-full bg-[radial-gradient(circle,rgba(58,108,190,0.18),transparent_65%)] blur-[90px]" />
            <div className="surface-grid absolute inset-0 opacity-[0.05]" />
          </div>

          <Reveal className="mx-auto max-w-[680px]">
            <p className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-gold-soft">
              <span className="size-1.5 rotate-45 bg-gold" aria-hidden />
              Controls on every movement
            </p>

            <h2 className="mt-6 font-display text-[34px] font-medium leading-[1.05] tracking-[-0.015em] text-white text-balance sm:text-[46px] lg:text-[54px]">
              Your capital only moves when{" "}
              <span className="italic text-gold-soft">you say so.</span>
            </h2>

            <p className="mx-auto mt-5 max-w-[54ch] text-[15px] leading-relaxed text-slate-300">
              A deposit is an instruction, not an instant credit. The same
              applies to every withdrawal, exchange and investment on the
              platform — there is a review step, an authorisation step and a
              record of both.
            </p>
          </Reveal>

          <Reveal delay={100}>
            <div className="relative mx-auto mt-4 w-full max-w-[360px]">
              <div
                aria-hidden
                className="absolute inset-6 rounded-full bg-[radial-gradient(circle,rgba(201,162,39,0.35),transparent_68%)] blur-2xl"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/security/lock.jpg"
                alt="Gold security lock"
                loading="lazy"
                className="relative mx-auto aspect-square w-full [mask-image:radial-gradient(ellipse_at_center,black_48%,transparent_72%)]"
              />
            </div>
          </Reveal>

          <ul className="relative mt-2 grid gap-4 text-left md:grid-cols-3">
            {NOTES.map((note, index) => {
              const Icon = note.icon;
              return (
                <Reveal key={note.title} delay={index * 80}>
                  <li className="flex h-full flex-col rounded-[24px] border border-white/10 bg-white/[0.045] p-6 backdrop-blur-sm">
                    <span className="flex size-11 items-center justify-center rounded-2xl bg-gold/12 text-gold-soft">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <h3 className="mt-5 text-[16px] font-semibold tracking-tight text-white">
                      {note.title}
                    </h3>
                    <p className="mt-2 text-[13px] leading-relaxed text-slate-400">
                      {note.body}
                    </p>
                  </li>
                </Reveal>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
