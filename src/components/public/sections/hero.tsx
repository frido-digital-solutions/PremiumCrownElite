import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Lock,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { buttonStyles } from "@/components/ui/button-styles";
import { cn } from "@/lib/utils";

export function Hero({
  eyebrow,
  title,
  subtitle,
  ctaPrimary,
  ctaSecondary,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaPrimary: string;
  ctaSecondary: string;
}) {
  return (
    <section className="relative overflow-hidden bg-ink">
      {/* Decorative background */}
      <div className="surface-grid absolute inset-0 opacity-[0.16]" aria-hidden />
      <div
        className="absolute -right-40 top-[-10%] size-[560px] rounded-full opacity-30 blur-[110px]"
        style={{
          background: "radial-gradient(circle, var(--vc-brand), transparent 65%)",
        }}
        aria-hidden
      />
      <div
        className="absolute -left-32 bottom-[-20%] size-[440px] rounded-full opacity-20 blur-[110px]"
        style={{
          background: "radial-gradient(circle, var(--vc-accent), transparent 68%)",
        }}
        aria-hidden
      />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-ink-soft/60 to-transparent" aria-hidden />

      <div className="relative mx-auto grid max-w-[1200px] items-center gap-14 px-5 pb-24 pt-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:pb-28 lg:pt-24 xl:px-8">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/5 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-brand backdrop-blur">
            <span className="size-1.5 rounded-full bg-brand" />
            {eyebrow}
          </span>

          <h1 className="mt-6 max-w-[15ch] text-[38px] font-semibold leading-[1.08] tracking-[-0.03em] text-white sm:text-[46px] lg:text-[52px]">
            {(() => {
              const words = title.trim().split(/\s+/);
              const accentFrom = Math.max(words.length - 3, 0);
              return words.map((word, index) =>
                index >= accentFrom ? (
                  <span key={index} className="text-gradient-brand">
                    {word}
                    {index < words.length - 1 ? " " : ""}
                  </span>
                ) : (
                  <span key={index}>
                    {word}
                    {index < words.length - 1 ? " " : ""}
                  </span>
                ),
              );
            })()}
          </h1>

          <p className="mt-6 max-w-[46ch] text-[15px] leading-relaxed text-slate-400">
            {subtitle}
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/register"
              className={buttonStyles({ variant: "primary", size: "lg" })}
            >
              {ctaPrimary}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link
              href="/investment-plans"
              className={buttonStyles({
                variant: "secondary",
                size: "lg",
                className:
                  "!border-white/20 !bg-white/5 !text-white hover:!bg-white/10",
              })}
            >
              {ctaSecondary}
            </Link>
          </div>

          <ul className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
            {[
              { icon: <ShieldCheck className="size-4" aria-hidden />, label: "Verified before credited" },
              { icon: <Lock className="size-4" aria-hidden />, label: "Encrypted card details" },
              { icon: <CheckCircle2 className="size-4" aria-hidden />, label: "Full transaction ledger" },
            ].map((item) => (
              <li
                key={item.label}
                className="flex items-center gap-2 text-[12.5px] text-slate-400"
              >
                <span className="text-brand">{item.icon}</span>
                {item.label}
              </li>
            ))}
          </ul>
        </div>

        {/* Financial visual */}
        <div className="relative animate-fade-up [animation-delay:120ms]">
          <AccountVisual />
        </div>
      </div>
    </section>
  );
}

function AccountVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[430px]">
      {/* glow */}
      <div
        className="absolute -inset-8 rounded-[40px] opacity-40 blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 30% 20%, var(--vc-brand), transparent 60%)",
        }}
        aria-hidden
      />

      <div className="relative rounded-panel border border-white/10 bg-white/[0.04] p-4 shadow-[0_28px_70px_-24px_rgba(0,0,0,0.65)] backdrop-blur-xl">
        {/* Balance card */}
        <div className="rounded-[18px] border border-white/10 bg-gradient-to-br from-white/[0.09] to-white/[0.02] p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                Available balance
              </p>
              <p className="mt-2 text-[30px] font-semibold leading-none tracking-tight text-white tabular">
                $24,860<span className="text-[19px] text-slate-400">.00</span>
              </p>
            </div>
            <span className="flex size-9 items-center justify-center rounded-lg bg-brand/15 text-brand">
              <TrendingUp className="size-[18px]" aria-hidden />
            </span>
          </div>

          <div className="mt-5 flex items-center gap-1.5">
            {[
              34, 46, 38, 55, 48, 62, 58, 72, 66, 84, 78, 92,
            ].map((height, index) => (
              <span
                key={index}
                className="w-full rounded-t bg-gradient-to-t from-brand/25 to-brand"
                style={{ height: `${height * 0.45}px` }}
              />
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">Jan</span>
            <span className="font-medium text-accent">+12.4% this period</span>
            <span className="text-slate-500">Dec</span>
          </div>
        </div>

        {/* Activity rows */}
        <div className="mt-3 space-y-2">
          {[
            { label: "Deposit approved", meta: "Bank transfer · 2h ago", amount: "+$2,500.00", up: true },
            { label: "Investment allocated", meta: "Growth plan · 1d ago", amount: "−$5,000.00", up: false },
            { label: "Gift card exchange", meta: "Approved · 3d ago", amount: "+$145.00", up: true },
          ].map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.03] px-3.5 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-medium text-white">
                  {row.label}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-slate-500">
                  {row.meta}
                </p>
              </div>
              <span
                className={cn(
                  "shrink-0 text-[12.5px] font-semibold tabular",
                  row.up ? "text-accent" : "text-slate-300",
                )}
              >
                {row.amount}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* floating chip */}
      <div className="absolute -bottom-5 -left-3 hidden items-center gap-2.5 rounded-xl border border-white/12 bg-ink-soft/90 px-3.5 py-2.5 shadow-panel backdrop-blur sm:flex">
        <span className="flex size-7 items-center justify-center rounded-lg bg-accent/15 text-accent">
          <CheckCircle2 className="size-4" aria-hidden />
        </span>
        <div>
          <p className="text-[11.5px] font-semibold text-white">Deposit credited</p>
          <p className="text-[10.5px] text-slate-500">Verified in 3h 12m</p>
        </div>
      </div>
    </div>
  );
}
