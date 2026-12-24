"use client";

import {
  ArrowRight,
  Check,
  Loader2,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  Wind,
} from "lucide-react";
import { VEHICLE_LABELS, VENTILATION_MULTIPLIERS, roundCE } from "@/lib/ceMath";
import { CITY_PRESETS } from "@/lib/cityPresets";
import type { CommuteResponse, RouteKind, RouteSummary, UserSetup } from "@/lib/types";

interface PreRideWidgetProps {
  setup: UserSetup;
  commute: CommuteResponse | null;
  selectedRouteId: RouteKind;
  loading: boolean;
  error: string | null;
  onCheckBreath: () => void;
  onSelectRoute: (routeId: RouteKind) => void;
  onSimulateComplete: () => void;
  onToggleMute: () => void;
  onReplayVoice: () => void;
  onEditSetup: () => void;
}

function RouteCard({
  route,
  selected,
  onSelect,
}: {
  route: RouteSummary;
  selected: boolean;
  onSelect: () => void;
}) {
  const isCleanest = route.id === "cleanest";
  const penaltyText =
    route.heavyTrafficRatio > 0
      ? `+${Math.round(route.heavyTrafficRatio * 35)}% traffic`
      : "No red jam";

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`w-full text-left p-3 border transition-colors cursor-pointer ${
        selected
          ? "border-[#111110] bg-[#f2f1ec]"
          : "border-[#c8c6bd] bg-[#fafaf7] hover:border-[#111110]"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#575651]">
              {isCleanest ? "Cleanest" : "Fastest"}
            </span>
            {route.isRecommended && (
              <span className="font-mono text-[9px] uppercase tracking-wider bg-[#0f6e46] text-[#fafaf7] px-1.5 py-0.5">
                Win
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm font-semibold text-[#111110] truncate">
            {route.name}
          </p>
        </div>

        <div className="text-right shrink-0">
          <p className="font-mono tabular-nums text-lg font-bold leading-none text-[#111110]">
            {route.ceDoseRounded.toFixed(2)}
            <span className="text-[10px] font-medium text-[#575651] ml-0.5">CE</span>
          </p>
          <p className="mt-1 font-mono tabular-nums text-[10px] text-[#575651]">
            {route.durationMinutes} min
          </p>
        </div>
      </div>

      <div className="mt-2 pt-2 border-t border-dashed border-[#c8c6bd] flex items-center justify-between gap-2 text-[11px]">
        <span className="font-mono tabular-nums text-[#575651]">
          AQI{" "}
          <strong
            className={
              route.aqi >= 200 ? "text-[#b42318]" : "text-[#111110]"
            }
          >
            {route.aqi}
          </strong>{" "}
          · {Math.round(route.effectivePm25)} µg/m³
        </span>
        <span
          className={`font-mono text-[10px] ${
            route.heavyTrafficRatio > 0 ? "text-[#b42318]" : "text-[#0f6e46]"
          }`}
        >
          {penaltyText}
        </span>
      </div>

      <div className="mt-1.5 flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-[#111110]">
          {route.maskAdvice}
        </span>
        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#575651]">
          {selected && <Check className="h-3 w-3 text-[#111110]" strokeWidth={2.5} />}
          {selected ? "Selected" : "Tap to pick"}
        </span>
      </div>
    </button>
  );
}

export function PreRideWidget({
  setup,
  commute,
  selectedRouteId,
  loading,
  error,
  onCheckBreath,
  onSelectRoute,
  onSimulateComplete,
  onToggleMute,
  onReplayVoice,
  onEditSetup,
}: PreRideWidgetProps) {
  const fromLabel = setup.home.trim() || CITY_PRESETS[setup.city].defaultHome;
  const toLabel = setup.work.trim() || CITY_PRESETS[setup.city].defaultWork;

  return (
    <section
      aria-label="Pre-ride brief"
      className="receipt-paper receipt-serrated rounded-sm border border-[#d9d7ce] px-5 pt-5 pb-6"
    >
      {/* Top Stamp */}
      <header className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#575651]">
            Lung Receipt · {CITY_PRESETS[setup.city].label}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-[#111110] truncate">
            <span className="truncate">{fromLabel}</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#575651]" />
            <span className="truncate">{toLabel}</span>
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={setup.voiceMuted ? "Unmute voice brief" : "Mute voice brief"}
            title={setup.voiceMuted ? "Voice muted" : "Voice on"}
            className="h-8 w-8 flex items-center justify-center border border-[#c8c6bd] text-[#111110] hover:border-[#111110] transition-colors cursor-pointer"
          >
            {setup.voiceMuted ? (
              <VolumeX className="h-3.5 w-3.5 text-[#575651]" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={onEditSetup}
            aria-label="Edit setup"
            title="Edit setup"
            className="h-8 px-2 flex items-center gap-1 border border-[#c8c6bd] font-mono text-[10px] uppercase tracking-wider text-[#111110] hover:border-[#111110] transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="h-3 w-3" />
            Edit
          </button>
        </div>
      </header>

      <div className="mt-2.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#575651]">
        <span>
          Mode: {VEHICLE_LABELS[setup.vehicle]} ({VENTILATION_MULTIPLIERS[setup.vehicle].toFixed(1)}×)
        </span>
        {commute && (
          <span>
            {commute.source === "live" ? "Live PM2.5" : "Preset PM2.5"}
          </span>
        )}
      </div>

      <hr className="receipt-rule my-4" />

      {/* Primary 1-tap Check Breath trigger */}
      <button
        type="button"
        onClick={onCheckBreath}
        disabled={loading}
        className={`w-full border-2 border-[#111110] transition-all cursor-pointer flex items-center justify-center gap-2.5 font-mono uppercase tracking-[0.18em] font-bold ${
          commute
            ? "h-11 bg-[#fafaf7] text-[#111110] text-xs hover:bg-[#f2f1ec]"
            : "h-20 bg-[#111110] text-[#fafaf7] text-base hover:bg-[#2a2a27]"
        } disabled:opacity-60`}
      >
        {loading ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            Checking Air...
          </>
        ) : (
          <>
            <Wind className={commute ? "h-4 w-4" : "h-5 w-5"} strokeWidth={2} />
            {commute ? "Refresh Breath Check" : "Check Breath"}
          </>
        )}
      </button>

      {error && (
        <p className="mt-3 font-mono text-[11px] text-[#b42318] border border-[#b42318]/40 bg-[#b42318]/5 px-3 py-2">
          {error}
        </p>
      )}

      {/* Pre-tap calm empty state */}
      {!commute && !loading && !error && (
        <div className="mt-5 text-center py-3">
          <p className="text-xs text-[#575651] leading-relaxed">
            1-tap pre-ride brief compares{" "}
            <strong className="text-[#111110]">Fastest</strong> vs.{" "}
            <strong className="text-[#111110]">Cleanest</strong> route and speaks
            your 3-second air summary aloud.
          </p>
        </div>
      )}

      {/* Route comparison after Check Breath */}
      {commute && (
        <div className="mt-4 space-y-2.5">
          <RouteCard
            route={commute.routes.cleanest}
            selected={selectedRouteId === "cleanest"}
            onSelect={() => onSelectRoute("cleanest")}
          />
          <RouteCard
            route={commute.routes.fastest}
            selected={selectedRouteId === "fastest"}
            onSelect={() => onSelectRoute("fastest")}
          />

          {/* Voice readout line + replay control */}
          <div className="flex items-start justify-between gap-2 bg-[#f2f1ec] border border-[#d9d7ce] px-3 py-2">
            <p className="font-mono text-[10px] leading-snug text-[#111110]">
              &ldquo;{commute.voiceBrief}&rdquo;
            </p>
            <button
              type="button"
              onClick={onReplayVoice}
              aria-label="Replay spoken brief"
              title="Replay brief"
              className="shrink-0 h-6 w-6 flex items-center justify-center border border-[#c8c6bd] text-[#111110] hover:border-[#111110] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>

          <div className="flex items-center justify-between font-mono text-[10px] text-[#0f6e46] px-0.5">
            <span>
              Cleanest saves {roundCE(commute.ceSaved, 2).toFixed(2)} CE
            </span>
            <span className="tabular-nums">
              +{commute.lifeDaysRegained.toFixed(3)} days life
            </span>
          </div>

          <button
            type="button"
            onClick={onSimulateComplete}
            className="w-full h-12 mt-1 bg-[#111110] text-[#fafaf7] font-mono text-xs uppercase tracking-[0.16em] font-semibold hover:bg-[#2a2a27] active:translate-y-px transition-all cursor-pointer"
          >
            Simulate Trip Complete
          </button>
        </div>
      )}
    </section>
  );
}
