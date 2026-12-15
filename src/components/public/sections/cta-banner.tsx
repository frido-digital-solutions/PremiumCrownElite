import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { buttonStyles } from "@/components/ui/button-styles";

export function CtaBanner({
  title = "Ready to build your position?",
  description = "Open an account to access investment plans, multi-rail deposits, gift card exchange and withdrawals — all in one place, with every movement recorded.",
  primaryLabel = "Create an account",
  primaryHref = "/register",
  secondaryLabel = "Talk to our team",
  secondaryHref = "/contact",
}: {
  title?: string;
  description?: string;
  primaryLabel?: string;
  primaryHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
}) {
  return (
    <section className="relative overflow-hidden bg-ink">
      <div className="surface-dots absolute inset-0 opacity-[0.13]" aria-hidden />
      <div
        className="absolute -bottom-32 left-1/2 size-[520px] -translate-x-1/2 rounded-full opacity-25 blur-[110px]"
        style={{
          background: "radial-gradient(circle, var(--vc-brand), transparent 65%)",
        }}
        aria-hidden
      />

      <div className="relative mx-auto max-w-[1200px] px-5 py-16 text-center sm:px-6 lg:px-8 lg:py-20">
        <h2 className="mx-auto max-w-[20ch] text-[28px] font-semibold leading-[1.2] tracking-[-0.02em] text-white sm:text-[34px]">
          {title}
        </h2>
        <p className="mx-auto mt-4 max-w-[56ch] text-[14.5px] leading-relaxed text-slate-400">
          {description}
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href={primaryHref}
            className={buttonStyles({ variant: "primary", size: "lg" })}
          >
            {primaryLabel}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
          <Link
            href={secondaryHref}
            className={buttonStyles({
              variant: "secondary",
              size: "lg",
              className: "!border-white/20 !bg-white/5 !text-white hover:!bg-white/10",
            })}
          >
            <MessageCircle className="size-4" aria-hidden />
            {secondaryLabel}
          </Link>
        </div>
      </div>
    </section>
  );
}
