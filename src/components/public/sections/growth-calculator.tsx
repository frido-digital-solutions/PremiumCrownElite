"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { formatCurrency, formatDuration, formatPercent } from "@/lib/utils";

export interface CalculatorPlan {
  id: string;
  slug: string;
  name: string;
  category: string;
  min_amount: number;
  max_amount: number;
  duration_days: number;
  return_rate: number;
}

function stepFor(min: number, max: number): number {
  const range = Math.max(max - min, 0);
  if (range <= 1_000) return 10;
  if (range <= 10_000) return 50;
  if (range <= 100_000) return 250;
  return 500;
}

/**
 * The projection tool.
 *
 * It runs on the plans the platform has actually published: pick a plan, move
 * the amount and the number of terms, and it applies that plan's own fixed
 * return to each completed term. No assumed rate is used anywhere, and the
 * figure shown is an illustration, not a promise.
 */
export function GrowthCalculator({ plans }: { plans: CalculatorPlan[] }) {
  const [slug, setSlug] = useState(plans[0]?.slug ?? "");
  const [terms, setTerms] = useState(1);

  const plan = plans.find((candidate) => candidate.slug === slug) ?? plans[0];

  const [amount, setAmount] = useState(() => Number(plans[0]?.min_amount ?? 0));

  if (!plan) return null;

  const min = Number(plan.min_amount);
  const max = Number(plan.max_amount);
  const step = stepFor(min, max);
  const rate = Number(plan.return_rate) / 100;

  const balance = amount * Math.pow(1 + rate, terms);
  const earned = balance - amount;
  const totalDays = plan.duration_days * terms;

  function selectPlan(nextSlug: string) {
    setSlug(nextSlug);
    const next = plans.find((candidate) => candidate.slug === nextSlug);
    if (next) {
      const nextMin = Number(next.min_amount);
      setAmount(Math.min(Math.max(nextMin, nextMin), Number(next.max_amount)));
    }
    setTerms(1);
  }

  return (
    <div className="mt-14 grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
      <div className="rounded-[28px] border border-black/[0.07] bg-white p-7 sm:p-9">
        <div>
          <label
            htmlFor="lp-calc-plan"
            className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-gold-deep"
          >
            Investment plan
          </label>
          <select
            id="lp-calc-plan"
            value={plan.slug}
            onChange={(event) => selectPlan(event.target.value)}
            className="mt-3 h-12 w-full rounded-full border border-black/10 bg-[#faf8f4] px-5 text-[14px] font-medium text-ink outline-none transition-colors focus:border-gold/60"
          >
            {plans.map((candidate) => (
              <option key={candidate.id} value={candidate.slug}>
                {candidate.name} — {formatPercent(candidate.return_rate, 2)} ·{" "}
                {formatDuration(candidate.duration_days)}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-9">
          <div className="flex items-baseline justify-between gap-4">
            <label
              htmlFor="lp-calc-amount"
              className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-gold-deep"
            >
              Amount invested
            </label>
            <span className="font-display text-[26px] font-medium leading-none text-ink tabular">
              {formatCurrency(amount, "USD", { decimals: 0 })}
            </span>
          </div>
          <input
            id="lp-calc-amount"
            type="range"
            min={min}
            max={max}
            step={step}
            value={amount}
            onChange={(event) => setAmount(Number(event.target.value))}
            className="mt-5 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-black/10 accent-gold"
          />
          <div className="mt-2 flex justify-between text-[11.5px] text-muted tabular">
            <span>{formatCurrency(min, "USD", { decimals: 0 })}</span>
            <span>{formatCurrency(max, "USD", { decimals: 0 })}</span>
          </div>
        </div>

        <div className="mt-9">
          <div className="flex items-baseline justify-between gap-4">
            <label
              htmlFor="lp-calc-terms"
              className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-gold-deep"
            >
              Number of terms
            </label>
            <span className="font-display text-[26px] font-medium leading-none text-ink tabular">
              {terms}
            </span>
          </div>
          <input
            id="lp-calc-terms"
            type="range"
            min={1}
            max={12}
            step={1}
            value={terms}
            onChange={(event) => setTerms(Number(event.target.value))}
            className="mt-5 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-black/10 accent-gold"
          />
          <div className="mt-2 flex justify-between text-[11.5px] text-muted tabular">
            <span>1</span>
            <span>12</span>
          </div>
          <p className="mt-3 text-[12px] leading-relaxed text-muted">
            Each term runs for {formatDuration(plan.duration_days).toLowerCase()}. A
            further term is added when the plan matures and you roll it over.
          </p>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-[28px] bg-[#0b1220] p-7 text-white sm:p-9">
        <div aria-hidden className="absolute inset-0">
          <div className="absolute -right-20 -top-24 h-[340px] w-[340px] rounded-full bg-[radial-gradient(circle,rgba(201,162,39,0.2),transparent_65%)] blur-[70px]" />
          <div className="surface-grid absolute inset-0 opacity-[0.05]" />
        </div>

        <div className="relative">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-gold-soft">
            Projected balance
          </p>
          <p className="mt-4 font-display text-[44px] font-medium leading-none tracking-[-0.02em] text-white tabular sm:text-[54px]">
            {formatCurrency(balance, "USD", { decimals: 0 })}
          </p>
          <p className="mt-3 text-[13px] text-slate-400">
            {formatCurrency(earned, "USD", { decimals: 0 })} earned over{" "}
            {formatDuration(totalDays).toLowerCase()}
          </p>

          <dl className="mt-8 space-y-px overflow-hidden rounded-2xl bg-white/10">
            {[
              { label: "Invested", value: formatCurrency(amount, "USD", { decimals: 0 }) },
              { label: "Plan", value: `${plan.name} · ${plan.category}` },
              { label: "Published return", value: formatPercent(plan.return_rate, 2) },
              { label: "Term length", value: formatDuration(totalDays) },
              { label: "Earned return", value: formatCurrency(earned, "USD", { decimals: 0 }) },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-4 bg-[#0f1728] px-5 py-3.5"
              >
                <dt className="text-[12.5px] text-slate-400">{row.label}</dt>
                <dd className="text-[13px] font-medium text-white tabular">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>

          <Link
            href={`/investment-plans/${plan.slug}`}
            className="mt-8 inline-flex h-[50px] w-full items-center justify-center gap-2 rounded-full bg-gold text-[15px] font-medium text-ink transition-colors hover:bg-gold-soft"
          >
            See the {plan.name} terms
            <ArrowRight className="size-4" aria-hidden />
          </Link>

          <p className="mt-5 text-[11.5px] leading-relaxed text-slate-500">
            For illustration only. The rate shown is the published fixed return
            for the selected plan, applied to each completed term and
            compounded when a plan is rolled over. Returns are not guaranteed,
            capital is at risk, and the figure above is not a promise of future
            performance.
          </p>
        </div>
      </div>
    </div>
  );
}
