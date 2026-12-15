"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";
import { BrandMark } from "./brand-mark";

export interface BrandLoaderProps {
  title?: string;
  message?: string;
  /** Optional rotating status lines shown beneath the message. */
  steps?: string[];
  className?: string;
}

/**
 * The full-screen "completing setup" curtain.
 *
 * A frosted-glass panel over a deep navy field with the crown mark breathing,
 * a gold shimmer sweeping across it, and three droplets falling from the
 * points of the crown.
 */
export function BrandLoader({
  title = "Completing your account setup",
  message = "We are personalising your portfolio, your limits and your statements.",
  steps,
  className,
}: BrandLoaderProps) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!steps?.length) return;
    const timer = window.setInterval(() => {
      setStep((current) => (current + 1) % steps.length);
    }, 1400);
    return () => window.clearInterval(timer);
  }, [steps]);

  return (
    <div
      className={cn(
        "pce-loader fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-ink/95 backdrop-blur-2xl",
        className,
      )}
      role="status"
      aria-live="polite"
      aria-label={title}
    >
      {/* Ambient gold glow */}
      <div className="pce-loader-glow pointer-events-none absolute inset-0" />

      <div className="relative z-10 flex w-full max-w-md flex-col items-center px-6 text-center">
        <div className="pce-loader-crown relative">
          <BrandMark size={96} animated />
          <span className="pce-drip pce-drip-1" />
          <span className="pce-drip pce-drip-2" />
          <span className="pce-drip pce-drip-3" />
        </div>

        <p className="mt-10 font-display text-[13px] font-semibold tracking-[0.42em] text-gold-soft uppercase">
          Premium Crown Elite
        </p>

        <h2 className="mt-4 text-balance text-2xl font-semibold tracking-tight text-white">
          {title}
        </h2>

        {message ? (
          <p className="mt-3 max-w-sm text-pretty text-sm leading-relaxed text-white/55">
            {message}
          </p>
        ) : null}

        <div className="mt-9 h-[3px] w-full max-w-[280px] overflow-hidden rounded-full bg-white/10">
          <div className="pce-loader-bar h-full rounded-full bg-gradient-to-r from-gold-soft via-gold to-gold-soft" />
        </div>

        {steps?.length ? (
          <p className="mt-5 h-5 text-[12.5px] font-medium tracking-wide text-white/40">
            {steps[step]}
          </p>
        ) : (
          <p className="mt-5 h-5 text-[12.5px] font-medium tracking-wide text-white/40">
            Please do not close this window.
          </p>
        )}
      </div>
    </div>
  );
}
