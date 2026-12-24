"use client";

import { useMemo, useState } from "react";
import { Download, Printer } from "lucide-react";
import { LifeExpectancyCard } from "@/components/LifeExpectancyCard";
import { VEHICLE_LABELS, roundCE } from "@/lib/ceMath";
import { computeReportSummary, exportTripsToCsv } from "@/lib/storage";
import type { SwitchScenario, TripReceipt } from "@/lib/types";

interface ReportsTabProps {
  receipts: TripReceipt[];
  scenario: SwitchScenario;
  onScenarioChange: (scenario: SwitchScenario) => void;
}

export function ReportsTab({
  receipts,
  scenario,
  onScenarioChange,
}: ReportsTabProps) {
  const [periodDays, setPeriodDays] = useState<7 | 30>(30);

  const summary = useMemo(
    () => computeReportSummary(receipts, periodDays),
    [receipts, periodDays]
  );

  const periodLabel = periodDays === 7 ? "Weekly-7d" : "Monthly-30d";
  const generatedOn = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="space-y-4">
      {/* Formal print-only header for PDF export */}
      <div className="print-only border-b-2 border-[#111110] pb-3 mb-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#575651]">
          VayuReceipt — Commute &amp; Lung Health Summary
        </p>
        <h2 className="font-mono text-2xl font-bold text-[#111110] mt-1">
          {periodDays === 7 ? "Weekly (7-Day)" : "Monthly (30-Day)"} Health Report
        </h2>
        <p className="font-mono text-[10px] text-[#575651] mt-1">
          Generated {generatedOn} · Formula: CE = (PM2.5 × hr × Vm) / 528 · 100 CE avoided = 10 days regained
        </p>
      </div>

      {/* Controls bar */}
      <div className="no-print receipt-paper rounded-sm border border-[#d9d7ce] p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="grid grid-cols-2 gap-1.5 sm:w-56" role="group" aria-label="Report period">
          <button
            type="button"
            onClick={() => setPeriodDays(7)}
            aria-pressed={periodDays === 7}
            className={`h-9 font-mono text-[11px] uppercase tracking-wider font-semibold border transition-colors cursor-pointer ${
              periodDays === 7
                ? "bg-[#111110] text-[#fafaf7] border-[#111110]"
                : "bg-[#fafaf7] text-[#575651] border-[#c8c6bd] hover:border-[#111110]"
            }`}
          >
            Weekly (7d)
          </button>
          <button
            type="button"
            onClick={() => setPeriodDays(30)}
            aria-pressed={periodDays === 30}
            className={`h-9 font-mono text-[11px] uppercase tracking-wider font-semibold border transition-colors cursor-pointer ${
              periodDays === 30
                ? "bg-[#111110] text-[#fafaf7] border-[#111110]"
                : "bg-[#fafaf7] text-[#575651] border-[#c8c6bd] hover:border-[#111110]"
            }`}
          >
            Monthly (30d)
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => exportTripsToCsv(summary.trips, periodLabel)}
            className="h-9 px-3 border border-[#111110] bg-[#fafaf7] hover:bg-[#f2f1ec] text-[#111110] font-mono text-[10px] uppercase tracking-wider font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Download CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-3 bg-[#111110] hover:bg-[#2a2a27] text-[#fafaf7] font-mono text-[10px] uppercase tracking-wider font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="receipt-paper rounded-sm border border-[#d9d7ce] p-3">
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#575651]">
            Total Trips
          </p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#111110]">
            {summary.tripCount}
          </p>
        </div>
        <div className="receipt-paper rounded-sm border border-[#d9d7ce] p-3">
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#575651]">
            Avg PM2.5
          </p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#111110]">
            {summary.avgPm25.toFixed(0)}
            <span className="text-[10px] text-[#575651] font-normal ml-0.5">µg</span>
          </p>
        </div>
        <div className="receipt-paper rounded-sm border border-[#d9d7ce] p-3">
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#575651]">
            CE Inhaled
          </p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#b42318]">
            {roundCE(summary.totalCeInhaled, 2).toFixed(2)}
          </p>
        </div>
        <div className="receipt-paper rounded-sm border border-[#d9d7ce] p-3">
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#575651]">
            CE Saved
          </p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#0f6e46]">
            {roundCE(summary.totalCeSaved, 2).toFixed(2)}
          </p>
        </div>
      </div>

      {/* Prominent Life Expectancy Gained card */}
      <LifeExpectancyCard
        ceAvoided={summary.totalCeSaved}
        ceInhaled={summary.totalCeInhaled}
        spanDays={periodDays}
        scenario={scenario}
        onScenarioChange={onScenarioChange}
        title={`Life Expectancy Gained (${periodDays}d)`}
      />

      {/* Trip Ledger Table */}
      <section
        aria-label="Commute ledger"
        className="receipt-paper rounded-sm border border-[#d9d7ce] overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-dashed border-[#c8c6bd] flex items-center justify-between">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] font-semibold text-[#111110]">
            Trip Ledger ({summary.tripCount})
          </h3>
          <span className="font-mono text-[10px] text-[#575651]">
            Last {periodDays} days
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse font-mono text-[11px]">
            <thead>
              <tr className="border-b border-[#d9d7ce] bg-[#f2f1ec] text-[9px] uppercase tracking-wider text-[#575651]">
                <th className="py-2 px-3">Date</th>
                <th className="py-2 px-3">Corridor</th>
                <th className="py-2 px-2">Mode</th>
                <th className="py-2 px-2 text-right">PM2.5</th>
                <th className="py-2 px-2 text-right">CE</th>
                <th className="py-2 px-3 text-right">Saved</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dashed divide-[#d9d7ce]">
              {summary.trips.map((trip) => (
                <tr key={trip.id} className="hover:bg-[#f2f1ec]/60">
                  <td className="py-2 px-3 tabular-nums whitespace-nowrap text-[#575651]">
                    {new Date(trip.completedAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                    })}
                  </td>
                  <td className="py-2 px-3 text-[#111110] whitespace-nowrap">
                    {trip.routeName}
                  </td>
                  <td className="py-2 px-2 text-[#575651] whitespace-nowrap">
                    {VEHICLE_LABELS[trip.vehicle]}
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums text-[#111110]">
                    {Math.round(trip.effectivePm25)}
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums font-semibold text-[#111110]">
                    {roundCE(trip.ceDose, 2).toFixed(2)}
                  </td>
                  <td className="py-2 px-3 text-right tabular-nums font-semibold text-[#0f6e46]">
                    +{roundCE(trip.ceAvoidedVsFastest, 2).toFixed(2)}
                  </td>
                </tr>
              ))}
              {summary.trips.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 px-3 text-center text-[#575651]">
                    No trips logged in this window yet. Complete a ride in Commute Coach.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
