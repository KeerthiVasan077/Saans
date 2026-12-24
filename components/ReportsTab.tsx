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
  showLifeCard?: boolean;
  onExportSuccess?: (count: number, label: string) => void;
}

export function ReportsTab({
  receipts,
  scenario,
  onScenarioChange,
  showLifeCard = true,
  onExportSuccess,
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

  function handleDownloadCsv() {
    exportTripsToCsv(summary.trips, periodLabel);
    onExportSuccess?.(summary.tripCount, periodLabel);
  }

  return (
    <div className="space-y-4">
      {/* Formal print-only header */}
      <div className="print-only border-b-2 border-[var(--ink)] pb-3 mb-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--ink-muted)]">
          VayuReceipt — Commute &amp; Lung Health Summary
        </p>
        <h2 className="font-mono text-2xl font-bold text-[var(--ink)] mt-1">
          {periodDays === 7 ? "Weekly (7-Day)" : "Monthly (30-Day)"} Health Report
        </h2>
        <p className="font-mono text-[10px] text-[var(--ink-muted)] mt-1">
          Generated {generatedOn} · Formula: CE = (PM2.5 × hr × Vm) / 528 · 100 CE avoided = 10 days regained
        </p>
      </div>

      {/* Controls bar */}
      <div className="no-print receipt-paper rounded-sm border p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div
          className="grid grid-cols-2 gap-1.5 sm:w-56"
          role="group"
          aria-label="Report period"
        >
          <button
            type="button"
            onClick={() => setPeriodDays(7)}
            aria-pressed={periodDays === 7}
            className={`h-9 font-mono text-[11px] uppercase tracking-wider font-semibold border transition-colors cursor-pointer ${
              periodDays === 7
                ? "bg-[var(--cta-bg)] text-[var(--cta-ink)] border-[var(--cta-bg)]"
                : "bg-[var(--paper)] text-[var(--ink-muted)] border-[var(--border-strong)] hover:text-[var(--ink)]"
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
                ? "bg-[var(--cta-bg)] text-[var(--cta-ink)] border-[var(--cta-bg)]"
                : "bg-[var(--paper)] text-[var(--ink-muted)] border-[var(--border-strong)] hover:text-[var(--ink)]"
            }`}
          >
            Monthly (30d)
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="h-9 px-3 border border-[var(--border-strong)] bg-[var(--paper)] hover:bg-[var(--paper-subtle)] text-[var(--ink)] font-mono text-[10px] uppercase tracking-wider font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Download CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-3 bg-[var(--cta-bg)] hover:bg-[var(--cta-bg-hover)] text-[var(--cta-ink)] font-mono text-[10px] uppercase tracking-wider font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="receipt-paper rounded-sm border p-3">
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
            Total Trips
          </p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-[var(--ink)]">
            {summary.tripCount}
          </p>
        </div>
        <div className="receipt-paper rounded-sm border p-3">
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
            Avg PM2.5
          </p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-[var(--ink)]">
            {summary.avgPm25.toFixed(0)}
            <span className="text-[10px] text-[var(--ink-muted)] font-normal ml-0.5">
              µg
            </span>
          </p>
        </div>
        <div className="receipt-paper rounded-sm border p-3">
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
            CE Inhaled
          </p>
          <p
            className="mt-1 font-mono tabular-nums text-2xl font-bold"
            style={{ color: "var(--accent-danger)" }}
          >
            {roundCE(summary.totalCeInhaled, 2).toFixed(2)}
          </p>
        </div>
        <div className="receipt-paper rounded-sm border p-3">
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
            CE Saved
          </p>
          <p
            className="mt-1 font-mono tabular-nums text-2xl font-bold"
            style={{ color: "var(--accent-safe)" }}
          >
            {roundCE(summary.totalCeSaved, 2).toFixed(2)}
          </p>
        </div>
      </div>

      {/* Show Life Card inline when mobile/preview mode doesn't pin it in the right column */}
      {showLifeCard && (
        <LifeExpectancyCard
          ceAvoided={summary.totalCeSaved}
          ceInhaled={summary.totalCeInhaled}
          spanDays={periodDays}
          scenario={scenario}
          onScenarioChange={onScenarioChange}
          title={`Life Expectancy Gained (${periodDays}d)`}
        />
      )}

      {/* Trip Ledger Table */}
      <section
        aria-label="Commute ledger"
        className="receipt-paper rounded-sm border overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-dashed border-[var(--rule)] flex items-center justify-between">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] font-semibold text-[var(--ink)]">
            Trip Ledger ({summary.tripCount})
          </h3>
          <span className="font-mono text-[10px] text-[var(--ink-muted)]">
            Last {periodDays} days
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse font-mono text-[11px]">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--paper-subtle)] text-[9px] uppercase tracking-wider text-[var(--ink-muted)]">
                <th className="py-2 px-3">Date</th>
                <th className="py-2 px-3">Corridor</th>
                <th className="py-2 px-2">Mode</th>
                <th className="py-2 px-2 text-right">PM2.5</th>
                <th className="py-2 px-2 text-right">CE</th>
                <th className="py-2 px-3 text-right">Saved</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dashed divide-[var(--rule)]">
              {summary.trips.map((trip) => (
                <tr key={trip.id} className="hover:bg-[var(--paper-subtle)]/70">
                  <td className="py-2 px-3 tabular-nums whitespace-nowrap text-[var(--ink-muted)]">
                    {new Date(trip.completedAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                    })}
                  </td>
                  <td className="py-2 px-3 text-[var(--ink)] whitespace-nowrap">
                    {trip.routeName}
                  </td>
                  <td className="py-2 px-2 text-[var(--ink-muted)] whitespace-nowrap">
                    {VEHICLE_LABELS[trip.vehicle]}
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums text-[var(--ink)]">
                    {Math.round(trip.effectivePm25)}
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums font-semibold text-[var(--ink)]">
                    {roundCE(trip.ceDose, 2).toFixed(2)}
                  </td>
                  <td
                    className="py-2 px-3 text-right tabular-nums font-semibold"
                    style={{ color: "var(--accent-safe)" }}
                  >
                    +{roundCE(trip.ceAvoidedVsFastest, 2).toFixed(2)}
                  </td>
                </tr>
              ))}
              {summary.trips.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 px-3 text-center text-[var(--ink-muted)]">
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
