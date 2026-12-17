const PRINCIPLES = [
  {
    title: "Terms before commitment",
    body: "Minimums, duration, return and risk are written down before a single dollar moves.",
  },
  {
    title: "Verified, then credited",
    body: "Every deposit is checked against its source and posted to a ledger you can read line by line.",
  },
  {
    title: "A desk that answers",
    body: "Real people review exchanges and withdrawals, and reply to you by name.",
  },
];

export function Heritage({ establishedYear }: { establishedYear: number }) {
  const years = Math.max(new Date().getFullYear() - establishedYear, 1);
  return (
    <section className="bg-surface py-20 sm:py-28">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
        <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-deep">
          <span className="h-px w-10 bg-gold" aria-hidden />
          Our house
        </p>
        <p className="mt-8 max-w-4xl font-display text-[32px] font-medium leading-[1.12] text-ink text-balance sm:text-[46px] lg:text-[56px]">
          For {years} years we have kept one promise:{" "}
          <span className="italic text-gold-deep">
            say what we do, then do exactly that.
          </span>
        </p>

        <div className="mt-16 grid gap-px overflow-hidden rounded-card border border-line bg-line md:grid-cols-3">
          {PRINCIPLES.map((item) => (
            <div key={item.title} className="bg-surface p-7 lg:p-9">
              <span className="block h-px w-8 bg-gold" aria-hidden />
              <h3 className="mt-6 font-display text-[24px] font-semibold leading-tight text-ink">
                {item.title}
              </h3>
              <p className="mt-3 text-[14px] leading-relaxed text-muted text-pretty">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
