"use client";

import { ArrowRight, Bike, Car, Footprints, TramFront } from "lucide-react";
import { VENTILATION_MULTIPLIERS } from "@/lib/ceMath";
import { CITY_PRESETS } from "@/lib/cityPresets";
import type { CityId, UserSetup, VehicleMode } from "@/lib/types";

interface QuickSetupProps {
  setup: UserSetup;
  onChange: (next: UserSetup) => void;
  onContinue: () => void;
}

const VEHICLE_OPTIONS: Array<{
  id: VehicleMode;
  label: string;
  sublabel: string;
  Icon: typeof Bike;
}> = [
  { id: "bike", label: "Bike", sublabel: "Open air", Icon: Bike },
  { id: "car", label: "Car", sublabel: "AC recirc", Icon: Car },
  { id: "auto", label: "Auto", sublabel: "Semi-open", Icon: TramFront },
  { id: "walk", label: "Walk", sublabel: "Brisk pace", Icon: Footprints },
];

const CITIES: CityId[] = ["bengaluru", "delhi"];

export function QuickSetup({ setup, onChange, onContinue }: QuickSetupProps) {
  function handleCityChange(city: CityId) {
    const preset = CITY_PRESETS[city];
    onChange({
      ...setup,
      city,
      home: setup.home.trim() ? setup.home : preset.defaultHome,
      work:
        setup.work === CITY_PRESETS.bengaluru.defaultWork ||
        setup.work === CITY_PRESETS.delhi.defaultWork ||
        !setup.work.trim()
          ? preset.defaultWork
          : setup.work,
    });
  }

  return (
    <section
      aria-label="Quick commute setup"
      className="receipt-paper receipt-serrated rounded-sm border border-[#d9d7ce] px-5 pt-6 pb-7"
    >
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#575651]">
            Commute Air Coach
          </p>
          <h1 className="mt-1 font-mono text-2xl font-bold tracking-tight text-[#111110]">
            LUNG RECEIPT
          </h1>
        </div>
        <span className="font-mono text-[11px] uppercase tracking-wider text-[#575651] border border-[#c8c6bd] px-2 py-0.5">
          SETUP
        </span>
      </header>

      <hr className="receipt-rule my-5" />

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="City preset">
          {CITIES.map((cityId) => {
            const active = setup.city === cityId;
            return (
              <button
                key={cityId}
                type="button"
                onClick={() => handleCityChange(cityId)}
                className={`h-9 font-mono text-xs uppercase tracking-wider border transition-colors cursor-pointer ${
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

        <div className="grid grid-cols-1 gap-3">
          <label className="block">
            <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#575651] mb-1.5">
              From (Home)
            </span>
            <input
              type="text"
              value={setup.home}
              maxLength={32}
              onChange={(e) => onChange({ ...setup, home: e.target.value })}
              placeholder="Home"
              className="w-full h-11 px-3 bg-[#f2f1ec] border border-[#c8c6bd] focus:border-[#111110] focus:outline-none text-sm font-medium text-[#111110] placeholder:text-[#86847d]"
            />
          </label>

          <label className="block">
            <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#575651] mb-1.5">
              To (Work)
            </span>
            <input
              type="text"
              value={setup.work}
              maxLength={32}
              onChange={(e) => onChange({ ...setup, work: e.target.value })}
              placeholder={CITY_PRESETS[setup.city].defaultWork}
              className="w-full h-11 px-3 bg-[#f2f1ec] border border-[#c8c6bd] focus:border-[#111110] focus:outline-none text-sm font-medium text-[#111110] placeholder:text-[#86847d]"
            />
          </label>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#575651]">
              Mode &amp; Lung Multiplier (Vm)
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Vehicle mode">
            {VEHICLE_OPTIONS.map(({ id, label, sublabel, Icon }) => {
              const selected = setup.vehicle === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChange({ ...setup, vehicle: id })}
                  aria-pressed={selected}
                  className={`flex items-center justify-between px-3 py-3 border text-left transition-colors cursor-pointer ${
                    selected
                      ? "bg-[#111110] text-[#fafaf7] border-[#111110]"
                      : "bg-[#fafaf7] text-[#111110] border-[#c8c6bd] hover:border-[#111110]"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold leading-tight">
                        {label}
                      </span>
                      <span
                        className={`block text-[10px] leading-tight mt-0.5 ${
                          selected ? "text-[#d4d3cd]" : "text-[#575651]"
                        }`}
                      >
                        {sublabel}
                      </span>
                    </span>
                  </span>
                  <span
                    className={`font-mono tabular-nums text-[11px] font-semibold ${
                      selected ? "text-[#fafaf7]" : "text-[#575651]"
                    }`}
                  >
                    {VENTILATION_MULTIPLIERS[id].toFixed(1)}×
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <hr className="receipt-rule my-5" />

      <button
        type="button"
        onClick={onContinue}
        className="w-full h-12 bg-[#111110] text-[#fafaf7] font-mono text-xs uppercase tracking-[0.18em] font-semibold flex items-center justify-center gap-2 hover:bg-[#2a2a27] active:translate-y-px transition-all cursor-pointer"
      >
        Save &amp; Ready Pre-Ride
        <ArrowRight className="h-4 w-4" strokeWidth={2} />
      </button>

      <p className="mt-3 text-center font-mono text-[10px] text-[#575651] tracking-wide">
        Stored locally. Zero login. 1 CE = 22 µg/m³ × 24h.
      </p>
    </section>
  );
}
