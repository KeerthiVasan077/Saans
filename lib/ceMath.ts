import type {
  LifeExpectancyMetrics,
  SwitchScenario,
  VehicleMode,
} from "./types.ts";

/** 1 Cigarette-Equivalent (CE) = 22 µg/m³ PM2.5 for 24 hours = 528 µg·hr/m³ */
export const CE_MICROGRAM_HOURS = 528;

/** Heavy traffic / red route segments add +35% to baseline PM2.5 */
export const TRAFFIC_PENALTY_RATE = 0.35;

/** Life expectancy benchmark: 100 CE avoided = 10 days of life regained */
export const LIFE_DAYS_PER_100_CE = 10;

export const VENTILATION_MULTIPLIERS: Record<VehicleMode, number> = {
  bike: 3.5,
  walk: 2.0,
  auto: 1.5,
  car: 0.4, // AC recirculate
};

export const VEHICLE_LABELS: Record<VehicleMode, string> = {
  bike: "Bike",
  car: "Car (AC)",
  auto: "Auto",
  walk: "Walk",
};

/**
 * Exposure reduction ratios for the interactive "Metro / N95 Switch Impact" toggle.
 * - n95: properly fitted N95 filters ~90% of PM2.5 (10% inhaled => 90% extra avoided on inhaled CE)
 * - metro: enclosed filtered cabin behaves like AC recirculate (Vm 0.4), cutting outdoor bike exposure ~88%
 */
export const SWITCH_REDUCTION_FACTOR: Record<SwitchScenario, number> = {
  none: 0,
  n95: 0.8,
  metro: 0.88,
};

export function roundCE(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Applies the +35% traffic congestion penalty strictly to the congested
 * portion (0 to 1) of a route. Defaults to 1 (100% heavy traffic).
 */
export function adjustForCongestion(
  baselinePm25: number,
  heavyTrafficRatio = 1
): number {
  const safePm25 = Math.max(0, baselinePm25);
  const clampedRatio = Math.min(1, Math.max(0, heavyTrafficRatio));
  return safePm25 * (1 + TRAFFIC_PENALTY_RATE * clampedRatio);
}

/**
 * Strict domain formula:
 *   CE = (pm25 * durationHours * ventilationMultiplier) / 528
 */
export function calculateCE(
  pm25: number,
  durationMinutes: number,
  mode: VehicleMode
): number {
  if (pm25 <= 0 || durationMinutes <= 0) {
    return 0;
  }
  const durationHours = durationMinutes / 60;
  const vm = VENTILATION_MULTIPLIERS[mode];
  return (pm25 * durationHours * vm) / CE_MICROGRAM_HOURS;
}

/**
 * Life expectancy benchmark: 100 CE avoided = 10 days of life regained.
 * Negative values are clamped to 0.
 */
export function calculateLifeDaysRegained(ceAvoided: number): number {
  if (ceAvoided <= 0) {
    return 0;
  }
  return (ceAvoided / 100) * LIFE_DAYS_PER_100_CE;
}

/**
 * Computes Life Expectancy Gained metrics across current Days,
 * annualized Months (30d/mo), and 10-year Years projection.
 */
export function calculateLifeExpectancyMetrics(params: {
  ceAvoided: number;
  ceInhaled: number;
  spanDays: number;
  scenario: SwitchScenario;
}): LifeExpectancyMetrics {
  const baseCeAvoided = Math.max(0, params.ceAvoided);
  const safeInhaled = Math.max(0, params.ceInhaled);
  const safeSpan = Math.max(1, params.spanDays);

  const extraCeAvoided = safeInhaled * SWITCH_REDUCTION_FACTOR[params.scenario];
  const totalCeAvoided = baseCeAvoided + extraCeAvoided;

  const daysCurrent = calculateLifeDaysRegained(totalCeAvoided);
  const annualizedDays = (daysCurrent / safeSpan) * 365;
  const annualizedMonths = annualizedDays / 30;
  const tenYearYears = (annualizedDays * 10) / 365;

  const remainderDays = daysCurrent % 30;
  const progressToNextMonthPct = Math.min(
    100,
    Math.max(0, (remainderDays / 30) * 100)
  );
  const daysToNextMonth = Math.max(0, 30 - remainderDays);

  return {
    baseCeAvoided,
    extraCeAvoided,
    totalCeAvoided,
    daysCurrent,
    annualizedMonths,
    tenYearYears,
    progressToNextMonthPct,
    daysToNextMonth,
  };
}

/**
 * Converts PM2.5 (µg/m³) into a practical AQI estimate using linear breakpoints.
 */
export function pm25ToAQI(pm25: number): number {
  const c = Math.max(0, pm25);
  const breakpoints: Array<[number, number, number, number]> = [
    [0, 12.0, 0, 50],
    [12.1, 35.4, 51, 100],
    [35.5, 55.4, 101, 150],
    [55.5, 150.4, 151, 200],
    [150.5, 250.4, 201, 300],
    [250.5, 350.4, 301, 400],
    [350.5, 500.4, 401, 500],
  ];

  for (const [cLow, cHigh, iLow, iHigh] of breakpoints) {
    if (c <= cHigh) {
      return Math.round(((iHigh - iLow) / (cHigh - cLow)) * (c - cLow) + iLow);
    }
  }
  return 500;
}

export function getAqiLabel(aqi: number): string {
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 150) return "USG";
  if (aqi <= 200) return "Unhealthy";
  if (aqi <= 300) return "Very Unhealthy";
  return "Hazardous";
}

export function getMaskAdvice(pm25: number, mode: VehicleMode): string {
  if (mode === "car") {
    return pm25 >= 120 ? "Keep AC on recirculate" : "Cabin filter sufficient";
  }
  if (pm25 >= 200) return "Wear sealed N95 mask";
  if (pm25 >= 110) return "Wear N95 mask";
  if (pm25 >= 55) return "Light mask advised";
  return "No mask needed";
}

export function buildVoiceBrief(params: {
  routeName: string;
  durationMinutes: number;
  aqi: number;
  ceDose: number;
  maskAdvice: string;
}): string {
  const ce = roundCE(params.ceDose, 2).toFixed(2);
  const advice = params.maskAdvice.toLowerCase().includes("n95")
    ? "Wear N95"
    : params.maskAdvice;
  return `${params.routeName}. ${params.durationMinutes} minutes. AQI ${params.aqi}. ${advice} or lose ${ce} cigarettes.`;
}
