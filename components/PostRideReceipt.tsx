"use client";

import { Printer, RotateCcw, Sparkles, Volume2, VolumeX } from "lucide-react";
import { VEHICLE_LABELS, roundCE } from "@/lib/ceMath";
import type { TripReceipt } from "@/lib/types";

interface PostRideReceiptProps {
  receipt: TripReceipt;
  weeklySavedCe: number;
  lastWeekCe: number;
  currentWeekCe: number;
  voiceMuted: boolean;
  isSpeaking: boolean;
  onToggleMute: () => void;
  onSpeakReceipt: () => void;
  onNewRide: () => void;
}

export function PostRideReceipt({
  receipt,
  weeklySavedCe,
  lastWeekCe,
  currentWeekCe,
  voiceMuted,
  isSpeaking,
  onToggleMute,
  onSpeakReceipt,
  onNewRide,
}: PostRideReceiptProps) {
  const formattedTime = new Date(receipt.completedAt).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  const delta = currentWeekCe - lastWeekCe;
  const deltaPositive = delta > 0;
  const weeklyLifeDays = (weeklySavedCe / 100) * 10;

  return (
    <article
      aria-label="Post-ride lung receipt"
      className="animate-receipt-feed receipt-paper receipt-serrated rounded-sm border px-5 pt-5 pb-6"
    >
      <header className="text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[var(--ink-muted)]">
          VAYURECEIPT THERMAL SLIP
        </p>
        <h2 className="mt-1 font-mono text-2xl font-bold tracking-tight text-[var(--ink)]">
          LUNG RECEIPT
        </h2>
        <p className="mt-1 font-mono text-[10px] tabular-nums text-[var(--ink-muted)]">
          {receipt.receiptNumber} · {formattedTime}
        </p>
      </header>

      <hr className="receipt-rule my-3.5" />

      <dl className="space-y-1.5 font-mono text-xs">
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--ink-muted)] uppercase text-[10px] tracking-wider">
            Route
          </dt>
          <dd className="text-right font-semibold text-[var(--ink)] truncate">
            {receipt.from} → {receipt.to}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--ink-muted)] uppercase text-[10px] tracking-wider">
            Corridor
          </dt>
          <dd className="text-right text-[var(--ink)] truncate">{receipt.routeName}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--ink-muted)] uppercase text-[10px] tracking-wider">
            Mode (Vm)
          </dt>
          <dd className="text-right tabular-nums text-[var(--ink)]">
            {VEHICLE_LABELS[receipt.vehicle]} ({receipt.ventilationMultiplier.toFixed(1)}×)
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--ink-muted)] uppercase text-[10px] tracking-wider">
            Duration
          </dt>
          <dd className="text-right tabular-nums text-[var(--ink)]">
            {receipt.durationMinutes} min
          </dd>
        </div>
        {typeof receipt.distanceMeters === "number" && (
          <div className="flex justify-between gap-3">
            <dt className="text-[var(--ink-muted)] uppercase text-[10px] tracking-wider">
              Road Distance
            </dt>
            <dd className="text-right tabular-nums text-[var(--ink)]">
              {(receipt.distanceMeters / 1000).toFixed(2)} km
            </dd>
          </div>
        )}
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--ink-muted)] uppercase text-[10px] tracking-wider">
            Avg PM2.5
          </dt>
          <dd className="text-right tabular-nums text-[var(--ink)]">
            {receipt.effectivePm25.toFixed(1)} µg/m³
            {receipt.heavyTrafficRatio > 0 && (
              <span
                className="ml-1 text-[10px]"
                style={{ color: "var(--accent-danger)" }}
              >
                (+{Math.round(receipt.heavyTrafficRatio * 35)}%)
              </span>
            )}
          </dd>
        </div>
      </dl>

      <hr className="receipt-rule my-3.5" />

      <div className="flex items-baseline justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
            TOTAL DOSE
          </p>
          <p className="font-mono text-[9px] text-[var(--ink-muted)] mt-0.5">
            (PM2.5 × hr × Vm) / 528
          </p>
        </div>
        <p className="font-mono tabular-nums text-3xl font-bold tracking-tight text-[var(--ink)]">
          {roundCE(receipt.ceDose, 2).toFixed(2)}
          <span className="text-sm font-medium text-[var(--ink-muted)] ml-1">CE</span>
        </p>
      </div>

      <hr className="receipt-rule my-3.5" />

      <dl className="space-y-1.5 font-mono text-xs">
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--ink-muted)] uppercase text-[10px] tracking-wider">
            vs. Last Week ({lastWeekCe.toFixed(1)} CE)
          </dt>
          <dd
            className="text-right tabular-nums font-semibold"
            style={{
              color: deltaPositive ? "var(--accent-danger)" : "var(--accent-safe)",
            }}
          >
            {delta > 0 ? "+" : ""}
            {delta.toFixed(2)} CE
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--ink-muted)] uppercase text-[10px] tracking-wider">
            Weekly Saved CE
          </dt>
          <dd
            className="text-right tabular-nums font-bold"
            style={{ color: "var(--accent-safe)" }}
          >
            {roundCE(weeklySavedCe, 2).toFixed(2)} CE
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--ink-muted)] uppercase text-[10px] tracking-wider">
            Life Regained (7d)
          </dt>
          <dd
            className="text-right tabular-nums"
            style={{ color: "var(--accent-safe)" }}
          >
            +{weeklyLifeDays.toFixed(3)} days
          </dd>
        </div>
      </dl>

      <div className="mt-4 border border-[var(--border-strong)] bg-[var(--paper-subtle)] p-3">
        <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] font-semibold text-[var(--ink)]">
          <Sparkles className="h-3 w-3 shrink-0" />
          Sunday What-If Tip
        </p>
        <p className="mt-1 text-xs leading-snug text-[var(--ink)]">
          {receipt.sundayTip}
        </p>
      </div>

      <div className="no-print mt-4 flex items-center gap-2">
        <button
          type="button"
          onClick={onNewRide}
          className="flex-1 h-10 bg-[var(--cta-bg)] text-[var(--cta-ink)] font-mono text-[11px] uppercase tracking-[0.16em] font-semibold hover:bg-[var(--cta-bg-hover)] transition-colors cursor-pointer"
        >
          New Ride
        </button>
        <button
          type="button"
          onClick={onSpeakReceipt}
          aria-label="Read receipt aloud"
          title="Read receipt aloud"
          className="h-10 w-10 flex items-center justify-center border cursor-pointer"
          style={
            isSpeaking
              ? {
                  borderColor: "var(--accent-safe)",
                  backgroundColor: "var(--accent-safe)",
                  color: "#07120e",
                }
              : {
                  borderColor: "var(--border-strong)",
                  color: "var(--ink)",
                }
          }
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={voiceMuted ? "Unmute voice" : "Mute voice"}
          title={voiceMuted ? "Voice muted" : "Voice on"}
          className="h-10 w-10 flex items-center justify-center border border-[var(--border-strong)] text-[var(--ink)] hover:bg-[var(--paper-subtle)] cursor-pointer"
        >
          {voiceMuted ? (
            <VolumeX className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
          ) : (
            <Volume2 className="h-3.5 w-3.5" />
          )}
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          aria-label="Print receipt PDF"
          title="Print / Save PDF"
          className="h-10 w-10 flex items-center justify-center border border-[var(--border-strong)] text-[var(--ink)] hover:bg-[var(--paper-subtle)] cursor-pointer"
        >
          <Printer className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
}
