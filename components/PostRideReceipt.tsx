"use client";

import { Printer, RotateCcw, SlidersHorizontal, Sparkles, Volume2, VolumeX } from "lucide-react";
import { VEHICLE_LABELS, roundCE } from "@/lib/ceMath";
import type { WeeklyStats } from "@/lib/storage";
import type { TripReceipt } from "@/lib/types";

interface PostRideReceiptProps {
  receipt: TripReceipt;
  weeklyStats: WeeklyStats;
  voiceMuted: boolean;
  onToggleMute: () => void;
  onSpeakReceipt: () => void;
  onNewRide: () => void;
  onEditSetup: () => void;
}

export function PostRideReceipt({
  receipt,
  weeklyStats,
  voiceMuted,
  onToggleMute,
  onSpeakReceipt,
  onNewRide,
  onEditSetup,
}: PostRideReceiptProps) {
  const formattedTime = new Date(receipt.completedAt).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  const delta = weeklyStats.deltaVsLastWeek;
  const deltaPositive = delta > 0;
  const weeklySavedRounded = roundCE(weeklyStats.weeklySavedCe, 2);
  const weeklyLifeDays = (weeklyStats.weeklySavedCe / 100) * 10;

  return (
    <article
      aria-label="Post-ride lung receipt"
      className="animate-receipt-feed receipt-paper receipt-serrated rounded-sm border border-[#d9d7ce] px-5 pt-5 pb-6"
    >
      {/* Thermal header */}
      <header className="text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#575651]">
          POST-RIDE THERMAL SLIP
        </p>
        <h1 className="mt-1 font-mono text-2xl font-bold tracking-tight text-[#111110]">
          LUNG RECEIPT
        </h1>
        <p className="mt-1 font-mono text-[10px] tabular-nums text-[#575651]">
          {receipt.receiptNumber} · {formattedTime}
        </p>
      </header>

      <hr className="receipt-rule my-3.5" />

      {/* Ledger rows */}
      <dl className="space-y-1.5 font-mono text-xs">
        <div className="flex justify-between gap-3">
          <dt className="text-[#575651] uppercase text-[10px] tracking-wider">Route</dt>
          <dd className="text-right font-semibold text-[#111110] truncate">
            {receipt.from} → {receipt.to}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[#575651] uppercase text-[10px] tracking-wider">Corridor</dt>
          <dd className="text-right text-[#111110] truncate">{receipt.routeName}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[#575651] uppercase text-[10px] tracking-wider">Mode (Vm)</dt>
          <dd className="text-right tabular-nums text-[#111110]">
            {VEHICLE_LABELS[receipt.vehicle]} ({receipt.ventilationMultiplier.toFixed(1)}×)
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[#575651] uppercase text-[10px] tracking-wider">Duration</dt>
          <dd className="text-right tabular-nums text-[#111110]">
            {receipt.durationMinutes} min
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[#575651] uppercase text-[10px] tracking-wider">Avg PM2.5</dt>
          <dd className="text-right tabular-nums text-[#111110]">
            {receipt.effectivePm25.toFixed(1)} µg/m³
            {receipt.heavyTrafficRatio > 0 && (
              <span className="text-[#b42318] ml-1 text-[10px]">
                (+{Math.round(receipt.heavyTrafficRatio * 35)}%)
              </span>
            )}
          </dd>
        </div>
      </dl>

      <hr className="receipt-rule my-3.5" />

      {/* Hero CE Dose */}
      <div className="flex items-baseline justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#575651]">
            TOTAL DOSE
          </p>
          <p className="font-mono text-[9px] text-[#575651] mt-0.5">
            (PM2.5 × hr × Vm) / 528
          </p>
        </div>
        <p className="font-mono tabular-nums text-3xl font-bold tracking-tight text-[#111110]">
          {roundCE(receipt.ceDose, 2).toFixed(2)}
          <span className="text-sm font-medium text-[#575651] ml-1">CE</span>
        </p>
      </div>

      <hr className="receipt-rule my-3.5" />

      {/* Weekly comparisons */}
      <dl className="space-y-1.5 font-mono text-xs">
        <div className="flex justify-between gap-3">
          <dt className="text-[#575651] uppercase text-[10px] tracking-wider">
            vs. Last Week ({weeklyStats.lastWeekCe.toFixed(1)} CE)
          </dt>
          <dd
            className={`text-right tabular-nums font-semibold ${
              deltaPositive ? "text-[#b42318]" : "text-[#0f6e46]"
            }`}
          >
            {delta > 0 ? "+" : ""}
            {delta.toFixed(2)} CE
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[#575651] uppercase text-[10px] tracking-wider">
            Weekly Saved CE
          </dt>
          <dd className="text-right tabular-nums font-bold text-[#0f6e46]">
            {weeklySavedRounded.toFixed(2)} CE
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[#575651] uppercase text-[10px] tracking-wider">
            Life Regained
          </dt>
          <dd className="text-right tabular-nums text-[#0f6e46]">
            +{weeklyLifeDays.toFixed(3)} days
          </dd>
        </div>
      </dl>

      {/* Single Sunday What-If Tip box */}
      <div className="mt-4 border border-[#111110] bg-[#f2f1ec] p-3">
        <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] font-semibold text-[#111110]">
          <Sparkles className="h-3 w-3 shrink-0" />
          Sunday What-If Tip
        </p>
        <p className="mt-1 text-xs leading-snug text-[#111110]">
          {receipt.sundayTip}
        </p>
      </div>

      {/* Actions */}
      <div className="no-print mt-4 flex items-center gap-2">
        <button
          type="button"
          onClick={onNewRide}
          className="flex-1 h-10 bg-[#111110] text-[#fafaf7] font-mono text-[11px] uppercase tracking-[0.16em] font-semibold hover:bg-[#2a2a27] transition-colors cursor-pointer"
        >
          New Ride
        </button>
        <button
          type="button"
          onClick={onSpeakReceipt}
          aria-label="Read receipt aloud"
          title="Read receipt aloud"
          className="h-10 w-10 flex items-center justify-center border border-[#c8c6bd] text-[#111110] hover:border-[#111110] cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={voiceMuted ? "Unmute voice" : "Mute voice"}
          title={voiceMuted ? "Voice muted" : "Voice on"}
          className="h-10 w-10 flex items-center justify-center border border-[#c8c6bd] text-[#111110] hover:border-[#111110] cursor-pointer"
        >
          {voiceMuted ? (
            <VolumeX className="h-3.5 w-3.5 text-[#575651]" />
          ) : (
            <Volume2 className="h-3.5 w-3.5" />
          )}
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          aria-label="Print receipt"
          title="Print receipt"
          className="h-10 w-10 flex items-center justify-center border border-[#c8c6bd] text-[#111110] hover:border-[#111110] cursor-pointer"
        >
          <Printer className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onEditSetup}
          aria-label="Edit setup"
          title="Edit setup"
          className="h-10 w-10 flex items-center justify-center border border-[#c8c6bd] text-[#111110] hover:border-[#111110] cursor-pointer"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
        </button>
      </div>

      <p className="mt-3 text-center font-mono text-[9px] uppercase tracking-[0.16em] text-[#575651]">
        {receipt.source === "live" ? "OpenWeather Live" : "City Preset"} ·{" "}
        {weeklyStats.tripCount} trip{weeklyStats.tripCount === 1 ? "" : "s"} logged (7d)
      </p>
    </article>
  );
}
