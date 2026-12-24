"use client";

import { HeartPulse, ShieldCheck } from "lucide-react";
import { calculateLifeExpectancyMetrics, roundCE } from "@/lib/ceMath";
import type { SwitchScenario } from "@/lib/types";

interface LifeExpectancyCardProps {
  ceAvoided: number;
  ceInhaled: number;
  spanDays: number;
  scenario: SwitchScenario;
  onScenarioChange: (scenario: SwitchScenario) => void;
  title?: string;
}

const SCENARIOS: Array<{ id: SwitchScenario; label: string }> = [
  { id: "none", label: "Current" },
  { id: "n95", label: "+ N95 Mask" },
  { id: "metro", label: "+ Metro / AC" },
];

export function LifeExpectancyCard({
  ceAvoided,
  ceInhaled,
  spanDays,
  scenario,
  onScenarioChange,
  title = "Life Expectancy Gained",
}: LifeExpectancyCardProps) {
  const metrics = calculateLifeExpectancyMetrics({
    ceAvoided,
    ceInhaled,
    spanDays,
    scenario,
  });

  const baseMetrics = calculateLifeExpectancyMetrics({
    ceAvoided,
    ceInhaled,
    spanDays,
    scenario: "none",
  });

  const extraMonths = Math.max(0, metrics.annualizedMonths - baseMetrics.annualizedMonths);
  const extraYears = Math.max(0, metrics.tenYearYears - baseMetrics.tenYearYears);

  return (
    <section
      aria-label={title}
      className="receipt-paper rounded-sm border border-[#0f6e46]/40 p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#0f6e46] font-semibold">
            <HeartPulse className="h-3.5 w-3.5" strokeWidth={2.2} />
            {title}
          </p>
          <p className="mt-1 font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#111110]">
            {roundCE(metrics.totalCeAvoided, 1).toFixed(1)}
            <span className="text-xs font-medium text-[#575651] ml-1.5 uppercase tracking-wider">
              CE avoided
            </span>
          </p>
        </div>
        <span className="font-mono text-[10px] text-[#575651] border border-[#c8c6bd] px-2 py-0.5 shrink-0">
          100 CE = 10d
        </span>
      </div>

      {/* 3-column projection */}
      <div className="mt-4 grid grid-cols-3 gap-2">
        <div className="bg-[#f2f1ec] border border-[#d9d7ce] p-2.5 text-center">
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#575651]">
            Current
          </p>
          <p className="mt-1 font-mono tabular-nums text-lg font-bold text-[#0f6e46]">
            {metrics.daysCurrent.toFixed(2)}
          </p>
          <p className="font-mono text-[9px] uppercase text-[#575651]">Days</p>
        </div>

        <div className="bg-[#f2f1ec] border border-[#d9d7ce] p-2.5 text-center">
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#575651]">
            Annualized
          </p>
          <p className="mt-1 font-mono tabular-nums text-lg font-bold text-[#0f6e46]">
            {metrics.annualizedMonths.toFixed(1)}
          </p>
          <p className="font-mono text-[9px] uppercase text-[#575651]">Months</p>
        </div>

        <div className="bg-[#f2f1ec] border border-[#d9d7ce] p-2.5 text-center">
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#575651]">
            10-Yr Proj.
          </p>
          <p className="mt-1 font-mono tabular-nums text-lg font-bold text-[#0f6e46]">
            {metrics.tenYearYears.toFixed(2)}
          </p>
          <p className="font-mono text-[9px] uppercase text-[#575651]">Years</p>
        </div>
      </div>

      {/* Progress bar toward next month (30 days) */}
      <div className="mt-4">
        <div className="flex items-center justify-between font-mono text-[10px] text-[#575651] mb-1">
          <span>Next +1 month milestone</span>
          <span className="tabular-nums text-[#111110] font-semibold">
            {metrics.progressToNextMonthPct.toFixed(0)}% ({metrics.daysToNextMonth.toFixed(1)}d left)
          </span>
        </div>
        <div className="h-2 w-full bg-[#e6e4dc] overflow-hidden">
          <div
            className="h-full bg-[#0f6e46] transition-all duration-300"
            style={{ width: `${metrics.progressToNextMonthPct}%` }}
          />
        </div>
      </div>

      {/* Interactive Metro / N95 Switch Impact toggle */}
      <div className="no-print mt-4 pt-3 border-t border-dashed border-[#c8c6bd]">
        <div className="flex items-center justify-between gap-2 mb-2">
          <p className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#111110] font-semibold">
            <ShieldCheck className="h-3.5 w-3.5 text-[#0f6e46]" />
            Metro / N95 Switch Impact
          </p>
        </div>
        <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Switch impact scenario">
          {SCENARIOS.map(({ id, label }) => {
            const active = scenario === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onScenarioChange(id)}
                aria-pressed={active}
                className={`h-8 font-mono text-[10px] uppercase tracking-wider font-semibold border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#0f6e46] text-[#fafaf7] border-[#0f6e46]"
                    : "bg-[#fafaf7] text-[#575651] border-[#c8c6bd] hover:border-[#0f6e46] hover:text-[#111110]"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {scenario !== "none" && (
          <p className="mt-2 font-mono text-[10px] text-[#0f6e46]">
            +{roundCE(metrics.extraCeAvoided, 1).toFixed(1)} extra CE saved →{" "}
            <strong>+{extraMonths.toFixed(1)} mo/yr</strong> ({extraYears.toFixed(2)} extra yrs over 10y).
          </p>
        )}
      </div>
    </section>
  );
}
