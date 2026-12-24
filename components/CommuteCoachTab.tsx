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
                Recommended
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm font-semibold text-[#111110] truncate">
            {route.name}
          </p>
        </div>

        <div className="text-right shrink-0">
          <p className="font-mono tabular-nums text-xl font-bold leading-none text-[#111110]">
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
          <strong className={route.aqi >= 200 ? "text-[#b42318]" : "text-[#111110]"}>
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
    <div className="max-w-md mx-auto w-full space-y-4">
      <section
        aria-label="Commute setup and pre-ride brief"
        className="receipt-paper receipt-serrated rounded-sm border border-[#d9d7ce] px-4 sm:px-5 pt-5 pb-6"
      >
        {/* City toggle + GPS button */}
        <div className="flex items-center justify-between gap-2">
          <div className="grid grid-cols-2 gap-1.5 flex-1" role="group" aria-label="City preset">
            {CITIES.map((cityId) => {
              const active = setup.city === cityId;
              return (
                <button
                  key={cityId}
                  type="button"
                  onClick={() => handleCityChange(cityId)}
                  className={`h-8 font-mono text-[10px] uppercase tracking-wider font-semibold border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#111110] text-[#fafaf7] border-[#111110]"
                      : "bg-transparent text-[#575651] border-[#c8c6bd] hover:border-[#111110] hover:text-[#111110]"
                  }`}
                >
                  {CITY_PRESETS[cityId].label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={setup.voiceMuted ? "Unmute voice brief" : "Mute voice brief"}
            title={setup.voiceMuted ? "Voice muted" : "Voice enabled"}
            className={`h-8 w-8 shrink-0 flex items-center justify-center border transition-colors cursor-pointer ${
              isSpeaking
                ? "border-[#0f6e46] bg-[#0f6e46]/10 text-[#0f6e46]"
                : "border-[#c8c6bd] text-[#111110] hover:border-[#111110]"
            }`}
          >
            {setup.voiceMuted ? (
              <VolumeX className="h-3.5 w-3.5 text-[#575651]" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* GPS Location Trigger */}
        <button
          type="button"
          onClick={onUseLocation}
          disabled={locating}
          className="mt-3 w-full h-9 px-3 border border-dashed border-[#111110]/50 bg-[#f2f1ec] hover:bg-[#e8e6de] text-[#111110] font-mono text-[10px] uppercase tracking-[0.14em] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
        >
          {locating ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Detecting GPS Neighborhood...
            </>
          ) : (
            <>
              <MapPin className="h-3.5 w-3.5 text-[#0f6e46]" />
              Use My Current Location
            </>
          )}
        </button>

        {gpsStatus && (
          <p className="mt-1.5 font-mono text-[10px] text-[#575651] text-center">
            {gpsStatus}
          </p>
        )}

        {/* From / To Inputs */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="block">
            <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-[#575651] mb-1">
              From
            </span>
            <input
              type="text"
              value={setup.home}
              maxLength={40}
              onChange={(e) =>
                onSetupChange({ ...setup, home: e.target.value, gps: null })
              }
              placeholder="Home"
              className="w-full h-10 px-2.5 bg-[#f2f1ec] border border-[#c8c6bd] focus:border-[#111110] focus:outline-none text-xs font-medium text-[#111110]"
            />
          </label>
          <label className="block">
            <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-[#575651] mb-1">
              To
            </span>
            <input
              type="text"
              value={setup.work}
              maxLength={40}
              onChange={(e) => onSetupChange({ ...setup, work: e.target.value })}
              placeholder={CITY_PRESETS[setup.city].defaultWork}
              className="w-full h-10 px-2.5 bg-[#f2f1ec] border border-[#c8c6bd] focus:border-[#111110] focus:outline-none text-xs font-medium text-[#111110]"
            />
          </label>
        </div>

        {/* Vehicle selector */}
        <div className="mt-3">
          <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-[#575651] mb-1">
            Mode &amp; Lung Multiplier (Vm)
          </span>
          <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Vehicle mode">
            {VEHICLE_OPTIONS.map(({ id, label, Icon }) => {
              const selected = setup.vehicle === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSetupChange({ ...setup, vehicle: id })}
                  aria-pressed={selected}
                  className={`py-2 px-1 border text-center transition-colors cursor-pointer flex flex-col items-center gap-0.5 ${
                    selected
                      ? "bg-[#111110] text-[#fafaf7] border-[#111110]"
                      : "bg-[#fafaf7] text-[#111110] border-[#c8c6bd] hover:border-[#111110]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.9} />
                  <span className="text-[10px] font-semibold leading-tight">{label}</span>
                  <span
                    className={`font-mono text-[9px] tabular-nums ${
                      selected ? "text-[#d4d3cd]" : "text-[#575651]"
                    }`}
                  >
                    {VENTILATION_MULTIPLIERS[id].toFixed(1)}×
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <hr className="receipt-rule my-4" />

        {/* Check Breath CTA */}
        <button
          type="button"
          onClick={onCheckBreath}
          disabled={loading}
          className={`w-full border-2 border-[#111110] transition-all cursor-pointer flex items-center justify-center gap-2 font-mono uppercase tracking-[0.16em] font-bold ${
            commute
              ? "h-10 bg-[#fafaf7] text-[#111110] text-xs hover:bg-[#f2f1ec]"
              : "h-14 bg-[#111110] text-[#fafaf7] text-sm hover:bg-[#2a2a27]"
          } disabled:opacity-60`}
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Fetching AQI...
            </>
          ) : (
            <>
              <Wind className="h-4 w-4" strokeWidth={2} />
              {commute ? "Refresh Breath Check" : "Check Breath"}
            </>
          )}
        </button>

        {error && (
          <p className="mt-3 font-mono text-[11px] text-[#b42318] border border-[#b42318]/40 bg-[#b42318]/5 px-3 py-2">
            {error}
          </p>
        )}

        {commute && (
          <div className="mt-4 space-y-2.5">
            <div className="flex items-center justify-between font-mono text-[10px] text-[#575651]">
              <span>
                Origin {Math.round(commute.originPm25)} · Dest {Math.round(commute.destinationPm25)} µg/m³
              </span>
              <span className="uppercase">{commute.source === "live" ? "Live API" : "Demo"}</span>
            </div>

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

            {/* Voice readout bar */}
            <div className="flex items-start justify-between gap-2 bg-[#f2f1ec] border border-[#d9d7ce] px-3 py-2">
              <p className="font-mono text-[10px] leading-snug text-[#111110]">
                {isSpeaking ? "Speaking: " : ""}
                &ldquo;{commute.voiceBrief}&rdquo;
              </p>
              <button
                type="button"
                onClick={onReplayVoice}
                aria-label="Speak brief aloud"
                title="Speak brief aloud"
                className={`shrink-0 h-7 w-7 flex items-center justify-center border transition-colors cursor-pointer ${
                  isSpeaking
                    ? "border-[#0f6e46] bg-[#0f6e46] text-[#fafaf7]"
                    : "border-[#c8c6bd] text-[#111110] hover:border-[#111110]"
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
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
              onClick={onCompleteTrip}
              className="w-full h-11 bg-[#111110] text-[#fafaf7] font-mono text-xs uppercase tracking-[0.16em] font-semibold hover:bg-[#2a2a27] transition-colors cursor-pointer"
            >
              Complete Trip &amp; Print Receipt
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
