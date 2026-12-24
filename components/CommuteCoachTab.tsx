"use client";

import {
  Bike,
  Car,
  Check,
  Footprints,
  Loader2,
  MapPin,
  RotateCcw,
  TramFront,
  Volume2,
  VolumeX,
  Wind,
} from "lucide-react";
import { VENTILATION_MULTIPLIERS, roundCE } from "@/lib/ceMath";
import { CITY_PRESETS } from "@/lib/cityPresets";
import type {
  CityId,
  CommuteResponse,
  RouteKind,
  RouteSummary,
  UserSetup,
  VehicleMode,
} from "@/lib/types";

interface CommuteCoachTabProps {
  setup: UserSetup;
  commute: CommuteResponse | null;
  selectedRouteId: RouteKind;
  loading: boolean;
  locating: boolean;
  isSpeaking: boolean;
  gpsStatus: string | null;
  error: string | null;
  onSetupChange: (next: UserSetup) => void;
  onUseLocation: () => void;
  onCheckBreath: () => void;
  onSelectRoute: (routeId: RouteKind) => void;
  onCompleteTrip: () => void;
  onToggleMute: () => void;
  onReplayVoice: () => void;
}

const VEHICLE_OPTIONS: Array<{
  id: VehicleMode;
  label: string;
  Icon: typeof Bike;
}> = [
  { id: "bike", label: "Bike", Icon: Bike },
  { id: "car", label: "Car AC", Icon: Car },
  { id: "auto", label: "Auto", Icon: TramFront },
  { id: "walk", label: "Walk", Icon: Footprints },
];

const CITIES: CityId[] = ["bengaluru", "delhi"];

function RouteComparisonCard({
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
      className={`w-full text-left p-3.5 border transition-colors cursor-pointer ${
        selected
          ? "border-[var(--ink)] bg-[var(--paper-subtle)]"
          : "border-[var(--border-strong)] bg-[var(--paper)] hover:bg-[var(--paper-subtle)]"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
              {isCleanest ? "Cleanest" : "Fastest"}
            </span>
            {route.isRecommended && (
              <span
                className="font-mono text-[9px] uppercase tracking-wider px-1.5 py-0.5 font-semibold"
                style={{
                  backgroundColor: "var(--accent-safe)",
                  color: "#07120e",
                }}
              >
                Recommended
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm font-semibold text-[var(--ink)] truncate">
            {route.name}
          </p>
        </div>

        <div className="text-right shrink-0">
          <p className="font-mono tabular-nums text-xl font-bold leading-none text-[var(--ink)]">
            {route.ceDoseRounded.toFixed(2)}
            <span className="text-[10px] font-medium text-[var(--ink-muted)] ml-0.5">
              CE
            </span>
          </p>
          <p className="mt-1 font-mono tabular-nums text-[10px] text-[var(--ink-muted)]">
            {route.durationMinutes} min
          </p>
        </div>
      </div>

      <div className="mt-2 pt-2 border-t border-dashed border-[var(--rule)] flex items-center justify-between gap-2 text-[11px]">
        <span className="font-mono tabular-nums text-[var(--ink-muted)]">
          AQI{" "}
          <strong
            style={{
              color: route.aqi >= 200 ? "var(--accent-danger)" : "var(--ink)",
            }}
          >
            {route.aqi}
          </strong>{" "}
          · {Math.round(route.effectivePm25)} µg/m³
        </span>
        <span
          className="font-mono text-[10px] font-medium"
          style={{
            color:
              route.heavyTrafficRatio > 0
                ? "var(--accent-danger)"
                : "var(--accent-safe)",
          }}
        >
          {penaltyText}
        </span>
      </div>

      <div className="mt-1.5 flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-[var(--ink)]">
          {route.maskAdvice}
        </span>
        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--ink-muted)]">
          {selected && <Check className="h-3 w-3 text-[var(--ink)]" strokeWidth={2.5} />}
          {selected ? "Selected" : "Pick route"}
        </span>
      </div>
    </button>
  );
}

export function CommuteCoachTab({
  setup,
  commute,
  selectedRouteId,
  loading,
  locating,
  isSpeaking,
  gpsStatus,
  error,
  onSetupChange,
  onUseLocation,
  onCheckBreath,
  onSelectRoute,
  onCompleteTrip,
  onToggleMute,
  onReplayVoice,
}: CommuteCoachTabProps) {
  function handleCityChange(city: CityId) {
    const preset = CITY_PRESETS[city];
    onSetupChange({
      ...setup,
      city,
      gps: null,
      home: preset.defaultHome,
      work: preset.defaultWork,
    });
  }

  return (
    <section
      aria-label="Commute setup and pre-ride brief"
      className="receipt-paper rounded-sm border px-4 sm:px-6 pt-5 pb-6"
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
            Active Workspace
          </p>
          <h2 className="font-mono text-lg font-bold text-[var(--ink)]">
            Commute Coach
          </h2>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={setup.voiceMuted ? "Unmute voice brief" : "Mute voice brief"}
          title={setup.voiceMuted ? "Voice muted" : "Voice enabled"}
          className="h-9 px-2.5 flex items-center gap-1.5 border font-mono text-[10px] uppercase tracking-wider font-semibold transition-colors cursor-pointer"
          style={
            isSpeaking
              ? {
                  borderColor: "var(--accent-safe)",
                  backgroundColor: "var(--accent-safe-bg)",
                  color: "var(--accent-safe)",
                }
              : {
                  borderColor: "var(--border-strong)",
                  color: "var(--ink)",
                }
          }
        >
          {setup.voiceMuted ? (
            <>
              <VolumeX className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
              <span className="hidden sm:inline">Muted</span>
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Voice On</span>
            </>
          )}
        </button>
      </div>

      {/* City toggle */}
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="City preset">
        {CITIES.map((cityId) => {
          const active = setup.city === cityId;
          return (
            <button
              key={cityId}
              type="button"
              onClick={() => handleCityChange(cityId)}
              className={`h-9 font-mono text-[11px] uppercase tracking-wider font-semibold border transition-colors cursor-pointer ${
                active
                  ? "bg-[var(--cta-bg)] text-[var(--cta-ink)] border-[var(--cta-bg)]"
                  : "bg-transparent text-[var(--ink-muted)] border-[var(--border-strong)] hover:text-[var(--ink)] hover:bg-[var(--paper-subtle)]"
              }`}
            >
              {CITY_PRESETS[cityId].label}
            </button>
          );
        })}
      </div>

      {/* GPS Location Trigger */}
      <button
        type="button"
        onClick={onUseLocation}
        disabled={locating}
        className="mt-3 w-full h-9 px-3 border border-dashed border-[var(--border-strong)] bg-[var(--paper-subtle)] hover:bg-[var(--paper-hover)] text-[var(--ink)] font-mono text-[10px] uppercase tracking-[0.14em] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
      >
        {locating ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Detecting GPS Neighborhood...
          </>
        ) : (
          <>
            <MapPin className="h-3.5 w-3.5" style={{ color: "var(--accent-safe)" }} />
            Use My Current Location
          </>
        )}
      </button>

      {gpsStatus && (
        <p className="mt-1.5 font-mono text-[10px] text-[var(--ink-muted)] text-center">
          {gpsStatus}
        </p>
      )}

      {/* From / To Inputs */}
      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <label className="block">
          <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-[var(--ink-muted)] mb-1">
            From (Origin)
          </span>
          <input
            type="text"
            value={setup.home}
            maxLength={120}
            onChange={(e) =>
              onSetupChange({ ...setup, home: e.target.value, gps: null })
            }
            placeholder="Street address or landmark"
            className="w-full h-10 px-3 bg-[var(--paper-subtle)] border border-[var(--border-strong)] focus:border-[var(--ink)] focus:outline-none text-xs font-medium text-[var(--ink)]"
          />
        </label>
        <label className="block">
          <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-[var(--ink-muted)] mb-1">
            To (Destination)
          </span>
          <input
            type="text"
            value={setup.work}
            maxLength={120}
            onChange={(e) => onSetupChange({ ...setup, work: e.target.value })}
            placeholder="Street address or landmark"
            className="w-full h-10 px-3 bg-[var(--paper-subtle)] border border-[var(--border-strong)] focus:border-[var(--ink)] focus:outline-none text-xs font-medium text-[var(--ink)]"
          />
        </label>
      </div>
      <p className="mt-1 font-mono text-[9px] text-[var(--ink-muted)]">
        Use a full address or landmark for accurate road distance.
      </p>

      {/* Vehicle selector */}
      <div className="mt-3.5">
        <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-[var(--ink-muted)] mb-1.5">
          Mode &amp; Lung Multiplier (Vm)
        </span>
        <div className="grid grid-cols-4 gap-2" role="group" aria-label="Vehicle mode">
          {VEHICLE_OPTIONS.map(({ id, label, Icon }) => {
            const selected = setup.vehicle === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSetupChange({ ...setup, vehicle: id })}
                aria-pressed={selected}
                className={`py-2.5 px-1.5 border text-center transition-colors cursor-pointer flex flex-col items-center gap-0.5 ${
                  selected
                    ? "bg-[var(--cta-bg)] text-[var(--cta-ink)] border-[var(--cta-bg)]"
                    : "bg-[var(--paper)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--paper-subtle)]"
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={1.9} />
                <span className="text-[11px] font-semibold leading-tight">{label}</span>
                <span
                  className={`font-mono text-[9px] tabular-nums ${
                    selected ? "opacity-80" : "text-[var(--ink-muted)]"
                  }`}
                >
                  {VENTILATION_MULTIPLIERS[id].toFixed(1)}×
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <hr className="receipt-rule my-5" />

      {/* Check Breath CTA */}
      <button
        type="button"
        onClick={onCheckBreath}
        disabled={loading}
        className={`w-full border-2 border-[var(--cta-bg)] cursor-pointer flex items-center justify-center gap-2 font-mono uppercase tracking-[0.16em] font-bold ${
          commute
            ? "h-10 bg-[var(--paper)] text-[var(--ink)] text-xs hover:bg-[var(--paper-subtle)]"
            : "h-13 bg-[var(--cta-bg)] text-[var(--cta-ink)] text-sm hover:opacity-90"
        } disabled:opacity-60`}
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Calculating route &amp; AQI...
          </>
        ) : (
          <>
            <Wind className="h-4 w-4" strokeWidth={2} />
            {commute ? "Refresh Breath Check" : "Check Breath"}
          </>
        )}
      </button>

      {error && (
        <p
          className="mt-3 font-mono text-[11px] border px-3 py-2"
          style={{
            color: "var(--accent-danger)",
            borderColor: "var(--accent-danger-border)",
            backgroundColor: "var(--accent-danger-bg)",
          }}
        >
          {error}
        </p>
      )}

      {commute && (
        <div className="mt-4 space-y-2.5">
          <div className="flex items-center justify-between font-mono text-[10px] text-[var(--ink-muted)]">
            <span>
              Origin {Math.round(commute.originPm25)} · Dest{" "}
              {Math.round(commute.destinationPm25)} µg/m³
            </span>
            <span className="uppercase">
              {commute.source === "live" ? "Live API" : "Demo preset"}
            </span>
          </div>
          <p className="font-mono text-[10px] text-[var(--ink-muted)]">
            Road distance:{" "}
            {commute.routeDistanceMeters === null
              ? "Google Routes API key required"
              : `${(commute.routeDistanceMeters / 1000).toFixed(2)} km`}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <RouteComparisonCard
              route={commute.routes.cleanest}
              selected={selectedRouteId === "cleanest"}
              onSelect={() => onSelectRoute("cleanest")}
            />
            <RouteComparisonCard
              route={commute.routes.fastest}
              selected={selectedRouteId === "fastest"}
              onSelect={() => onSelectRoute("fastest")}
            />
          </div>

          {/* Voice readout bar */}
          <div className="flex items-start justify-between gap-2 bg-[var(--paper-subtle)] border border-[var(--border)] px-3 py-2.5">
            <p className="font-mono text-[10px] leading-snug text-[var(--ink)]">
              {isSpeaking ? "Speaking: " : ""}
              &ldquo;{commute.voiceBrief}&rdquo;
            </p>
            <button
              type="button"
              onClick={onReplayVoice}
              aria-label="Speak brief aloud"
              title="Speak brief aloud"
              className="shrink-0 h-7 w-7 flex items-center justify-center border transition-colors cursor-pointer"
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
          </div>

          <div
            className="flex items-center justify-between font-mono text-[10px] px-0.5 font-medium"
            style={{ color: "var(--accent-safe)" }}
          >
            <span>Cleanest saves {roundCE(commute.ceSaved, 2).toFixed(2)} CE</span>
            <span className="tabular-nums">
              +{commute.lifeDaysRegained.toFixed(3)} days life
            </span>
          </div>

          <button
            type="button"
            onClick={onCompleteTrip}
            className="w-full h-11 bg-[var(--cta-bg)] text-[var(--cta-ink)] font-mono text-xs uppercase tracking-[0.16em] font-semibold hover:bg-[var(--cta-bg-hover)] transition-colors cursor-pointer"
          >
            Complete Trip &amp; Print Receipt
          </button>
        </div>
      )}
    </section>
  );
}
