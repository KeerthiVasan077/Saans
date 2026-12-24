import type { CityId, VehicleMode } from "./types.ts";
import { VEHICLE_LABELS, calculateCE, calculateLifeDaysRegained, roundCE } from "./ceMath.ts";

export interface CityPreset {
  id: CityId;
  label: string;
  lat: number;
  lon: number;
  defaultHome: string;
  defaultWork: string;
  /** Baseline PM2.5 (µg/m³) when OpenWeather API key is missing or fails */
  baselinePm25: number;
  /** Realistic last-week baseline CE for comparison on the thermal receipt */
  lastWeekCe: number;
  fastest: {
    name: string;
    durationMinutes: number;
    pm25Factor: number;
    heavyTrafficRatio: number;
  };
  cleanest: {
    name: string;
    durationMinutes: number;
    pm25Factor: number;
    heavyTrafficRatio: number;
  };
}

export const CITY_PRESETS: Record<CityId, CityPreset> = {
  bengaluru: {
    id: "bengaluru",
    label: "Bengaluru",
    lat: 12.9352,
    lon: 77.6245,
    defaultHome: "Home",
    defaultWork: "Koramangala",
    baselinePm25: 187,
    lastWeekCe: 4.9,
    fastest: {
      name: "Outer Ring Road",
      durationMinutes: 25,
      pm25Factor: 1.0,
      heavyTrafficRatio: 1.0,
    },
    cleanest: {
      name: "Inner Leafy Streets",
      durationMinutes: 29,
      pm25Factor: 0.71,
      heavyTrafficRatio: 0.0,
    },
  },
  delhi: {
    id: "delhi",
    label: "Delhi",
    lat: 28.6139,
    lon: 77.209,
    defaultHome: "Home",
    defaultWork: "Connaught Place",
    baselinePm25: 245,
    lastWeekCe: 6.8,
    fastest: {
      name: "Ring Road Corridor",
      durationMinutes: 28,
      pm25Factor: 1.0,
      heavyTrafficRatio: 1.0,
    },
    cleanest: {
      name: "Lodi Tree-Lined Route",
      durationMinutes: 33,
      pm25Factor: 0.72,
      heavyTrafficRatio: 0.1,
    },
  },
};

export function generateSundayTip(params: {
  vehicle: VehicleMode;
  effectivePm25: number;
  durationMinutes: number;
}): string {
  const { vehicle, effectivePm25, durationMinutes } = params;
  const currentCe = calculateCE(effectivePm25, durationMinutes, vehicle);

  if (vehicle === "car") {
    return "Keep AC on recirculate during red signals. Switching 2 short trips/week to metro cuts both traffic exposure and emissions.";
  }

  const carCe = calculateCE(effectivePm25, durationMinutes, "car");
  const weeklyDiff = Math.max(0, (currentCe - carCe) * 2);
  const days = calculateLifeDaysRegained(weeklyDiff);

  const label = VEHICLE_LABELS[vehicle];
  return `Swap 2 ${label.toLowerCase()} rides/week to Car (AC) on hazy mornings to save ${roundCE(
    weeklyDiff,
    2
  ).toFixed(2)} CE/wk (+${days.toFixed(3)} days regained).`;
}
