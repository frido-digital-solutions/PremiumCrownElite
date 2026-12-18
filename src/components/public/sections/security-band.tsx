import { KeyRound, ScrollText, ShieldCheck } from "lucide-react";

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
 * Three sentences, each one describing something the platform actually does —
 * no "bank-grade", no "military-grade", no claim we cannot evidence.
 */
export function SecurityBand() {
  return (
    <section className="bg-white py-20 sm:py-24 lg:py-28">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[32px] bg-[#0b1220] px-7 py-14 sm:px-12 lg:px-16 lg:py-20">
          <div aria-hidden className="absolute inset-0">
            <div className="absolute -right-24 -top-32 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(201,162,39,0.16),transparent_65%)] blur-[70px]" />
            <div className="surface-grid absolute inset-0 opacity-[0.05]" />
          </div>

          <div className="relative grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16">
            <div>
              <p className="inline-flex items-center gap-2.5 rounded-full border border-white/15 px-4 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-gold-soft">
                <span className="size-1.5 rotate-45 bg-gold" aria-hidden />
                Controls on every movement
              </p>

              <h2 className="mt-7 max-w-[16ch] font-display text-[34px] font-medium leading-[1.06] tracking-[-0.015em] text-white text-balance sm:text-[44px] lg:text-[52px]">
                Your capital only moves when{" "}
                <span className="italic text-gold-soft">you say so.</span>
              </h2>

              <p className="mt-6 max-w-[52ch] text-[15.5px] leading-relaxed text-slate-300">
                A deposit is an instruction, not an instant credit. The same
                applies to every withdrawal, exchange and investment on the
                platform — there is a review step, an authorisation step and a
                record of both.
              </p>
            </div>

            <ul className="grid gap-px overflow-hidden rounded-[22px] bg-white/10">
              {NOTES.map((note) => {
                const Icon = note.icon;
                return (
                  <li key={note.title} className="flex gap-4 bg-[#0f1728] p-6">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gold/12 text-gold-soft">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <div>
                      <h3 className="text-[15px] font-semibold tracking-tight text-white">
                        {note.title}
                      </h3>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-slate-400">
                        {note.body}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
