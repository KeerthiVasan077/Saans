import {
  VENTILATION_MULTIPLIERS,
  adjustForCongestion,
  calculateCE,
  calculateLifeDaysRegained,
  pm25ToAQI,
  roundCE,
} from "./ceMath.ts";
import { CITY_PRESETS, generateSundayTip } from "./cityPresets.ts";
import type { CityId, RouteKind, TripReceipt, VehicleMode } from "./types.ts";

/**
 * Generates deterministic 30-day realistic commute history (strictly client-side)
 * so Weekly & Monthly Reports and Life Expectancy Gained feel real immediately.
 */
export function generateSeededHistory(city: CityId = "bengaluru"): TripReceipt[] {
  const preset = CITY_PRESETS[city];
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  // 22 realistic weekday-style commutes over the last 30 days
  const pattern: Array<{
    daysAgo: number;
    vehicle: VehicleMode;
    routeKind: RouteKind;
    pm25Offset: number;
    morning: boolean;
  }> = [
    { daysAgo: 1, vehicle: "bike", routeKind: "cleanest", pm25Offset: -8, morning: true },
    { daysAgo: 2, vehicle: "auto", routeKind: "cleanest", pm25Offset: 6, morning: true },
    { daysAgo: 3, vehicle: "bike", routeKind: "fastest", pm25Offset: 14, morning: false },
    { daysAgo: 4, vehicle: "car", routeKind: "cleanest", pm25Offset: -12, morning: true },
    { daysAgo: 5, vehicle: "bike", routeKind: "cleanest", pm25Offset: 4, morning: true },
    { daysAgo: 6, vehicle: "walk", routeKind: "cleanest", pm25Offset: -18, morning: true },
    { daysAgo: 8, vehicle: "bike", routeKind: "cleanest", pm25Offset: 10, morning: true },
    { daysAgo: 9, vehicle: "car", routeKind: "fastest", pm25Offset: 22, morning: false },
    { daysAgo: 10, vehicle: "bike", routeKind: "cleanest", pm25Offset: -5, morning: true },
    { daysAgo: 11, vehicle: "auto", routeKind: "cleanest", pm25Offset: 8, morning: true },
    { daysAgo: 12, vehicle: "bike", routeKind: "fastest", pm25Offset: 18, morning: false },
    { daysAgo: 14, vehicle: "car", routeKind: "cleanest", pm25Offset: -20, morning: true },
    { daysAgo: 15, vehicle: "bike", routeKind: "cleanest", pm25Offset: 12, morning: true },
    { daysAgo: 16, vehicle: "auto", routeKind: "fastest", pm25Offset: 9, morning: false },
    { daysAgo: 18, vehicle: "bike", routeKind: "cleanest", pm25Offset: -14, morning: true },
    { daysAgo: 19, vehicle: "car", routeKind: "cleanest", pm25Offset: 5, morning: true },
    { daysAgo: 21, vehicle: "bike", routeKind: "cleanest", pm25Offset: 16, morning: true },
    { daysAgo: 22, vehicle: "walk", routeKind: "cleanest", pm25Offset: -22, morning: true },
    { daysAgo: 24, vehicle: "bike", routeKind: "fastest", pm25Offset: 20, morning: false },
    { daysAgo: 26, vehicle: "auto", routeKind: "cleanest", pm25Offset: -6, morning: true },
    { daysAgo: 27, vehicle: "bike", routeKind: "cleanest", pm25Offset: 11, morning: true },
    { daysAgo: 29, vehicle: "car", routeKind: "cleanest", pm25Offset: -10, morning: true },
  ];

  return pattern.map((item, idx) => {
    const routeSpec = item.routeKind === "cleanest" ? preset.cleanest : preset.fastest;
    const basePm25 = Math.max(45, roundCE(preset.baselinePm25 * routeSpec.pm25Factor + item.pm25Offset, 1));
    const effectivePm25 = roundCE(
      adjustForCongestion(basePm25, routeSpec.heavyTrafficRatio),
      1
    );
    const ceDose = calculateCE(effectivePm25, routeSpec.durationMinutes, item.vehicle);

    // Compare against worst-case bike on fastest corridor for realistic CE avoided
    const fastestBikePm25 = adjustForCongestion(
      Math.max(45, preset.baselinePm25 * preset.fastest.pm25Factor + item.pm25Offset),
      preset.fastest.heavyTrafficRatio
    );
    const fastestBikeCe = calculateCE(fastestBikePm25, preset.fastest.durationMinutes, "bike");
    const ceAvoidedVsFastest = Math.max(0, fastestBikeCe - ceDose);

    const date = new Date(now - item.daysAgo * dayMs);
    date.setHours(item.morning ? 9 : 18, item.morning ? 15 : 40, 0, 0);

    const receiptNumber = `#VR-${String(2100 + idx * 17)}`;
    return {
      id: `seed-${city}-${idx}`,
      receiptNumber,
      completedAt: date.toISOString(),
      city,
      routeName: routeSpec.name,
      routeKind: item.routeKind,
      from: item.morning ? preset.defaultHome : preset.defaultWork,
      to: item.morning ? preset.defaultWork : preset.defaultHome,
      vehicle: item.vehicle,
      ventilationMultiplier: VENTILATION_MULTIPLIERS[item.vehicle],
      durationMinutes: routeSpec.durationMinutes,
      basePm25,
      heavyTrafficRatio: routeSpec.heavyTrafficRatio,
      effectivePm25,
      aqi: pm25ToAQI(effectivePm25),
      ceDose,
      ceAvoidedVsFastest,
      lifeDaysRegained: calculateLifeDaysRegained(ceAvoidedVsFastest),
      source: "fallback",
      sundayTip: generateSundayTip({
        vehicle: item.vehicle,
        effectivePm25,
        durationMinutes: routeSpec.durationMinutes,
      }),
    };
  });
}
