import { NextRequest, NextResponse } from "next/server";
import {
  adjustForCongestion,
  buildVoiceBrief,
  calculateCE,
  calculateLifeDaysRegained,
  getAqiLabel,
  getMaskAdvice,
  pm25ToAQI,
  roundCE,
  VENTILATION_MULTIPLIERS,
} from "@/lib/ceMath";
import { CITY_PRESETS } from "@/lib/cityPresets";
import type { CityId, CommuteResponse, RouteSummary, VehicleMode } from "@/lib/types";

const OPENWEATHER_TIMEOUT_MS = 4000;

function parseCity(raw: string | null): CityId {
  return raw === "delhi" ? "delhi" : "bengaluru";
}

function parseVehicle(raw: string | null): VehicleMode {
  if (raw === "car" || raw === "auto" || raw === "walk" || raw === "bike") {
    return raw;
  }
  return "bike";
}

async function fetchLivePm25(
  lat: number,
  lon: number,
  apiKey: string
): Promise<number | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), OPENWEATHER_TIMEOUT_MS);

  try {
    const url = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${encodeURIComponent(
      apiKey
    )}`;
    const response = await fetch(url, {
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as {
      list?: Array<{ components?: { pm2_5?: number } }>;
    };
    const pm25 = data.list?.[0]?.components?.pm2_5;
    if (typeof pm25 === "number" && Number.isFinite(pm25) && pm25 >= 0) {
      return pm25;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const cityId = parseCity(searchParams.get("city"));
  const vehicle = parseVehicle(searchParams.get("vehicle"));
  const preset = CITY_PRESETS[cityId];

  const from = (searchParams.get("from") || preset.defaultHome).trim().slice(0, 32);
  const to = (searchParams.get("to") || preset.defaultWork).trim().slice(0, 32);

  const apiKey = process.env.OPENWEATHER_API_KEY?.trim();
  let baselinePm25 = preset.baselinePm25;
  let source: "live" | "fallback" = "fallback";
  let sourceNote = `${preset.label} preset`;

  if (apiKey) {
    const livePm25 = await fetchLivePm25(preset.lat, preset.lon, apiKey);
    if (livePm25 !== null) {
      baselinePm25 = roundCE(livePm25, 1);
      source = "live";
      sourceNote = "OpenWeather Live";
    } else {
      sourceNote = `${preset.label} preset (API fallback)`;
    }
  } else {
    sourceNote = `${preset.label} preset (no API key)`;
  }

  const fastestBasePm25 = roundCE(baselinePm25 * preset.fastest.pm25Factor, 1);
  const fastestEffectivePm25 = roundCE(
    adjustForCongestion(fastestBasePm25, preset.fastest.heavyTrafficRatio),
    1
  );
  const fastestAqi = pm25ToAQI(fastestEffectivePm25);
  const fastestCe = calculateCE(
    fastestEffectivePm25,
    preset.fastest.durationMinutes,
    vehicle
  );

  const cleanestBasePm25 = roundCE(baselinePm25 * preset.cleanest.pm25Factor, 1);
  const cleanestEffectivePm25 = roundCE(
    adjustForCongestion(cleanestBasePm25, preset.cleanest.heavyTrafficRatio),
    1
  );
  const cleanestAqi = pm25ToAQI(cleanestEffectivePm25);
  const cleanestCe = calculateCE(
    cleanestEffectivePm25,
    preset.cleanest.durationMinutes,
    vehicle
  );

  const recommendedRouteId = cleanestCe <= fastestCe ? "cleanest" : "fastest";

  const fastest: RouteSummary = {
    id: "fastest",
    name: preset.fastest.name,
    durationMinutes: preset.fastest.durationMinutes,
    basePm25: fastestBasePm25,
    heavyTrafficRatio: preset.fastest.heavyTrafficRatio,
    effectivePm25: fastestEffectivePm25,
    aqi: fastestAqi,
    aqiLabel: getAqiLabel(fastestAqi),
    ceDose: fastestCe,
    ceDoseRounded: roundCE(fastestCe, 2),
    maskAdvice: getMaskAdvice(fastestEffectivePm25, vehicle),
    isRecommended: recommendedRouteId === "fastest",
  };

  const cleanest: RouteSummary = {
    id: "cleanest",
    name: preset.cleanest.name,
    durationMinutes: preset.cleanest.durationMinutes,
    basePm25: cleanestBasePm25,
    heavyTrafficRatio: preset.cleanest.heavyTrafficRatio,
    effectivePm25: cleanestEffectivePm25,
    aqi: cleanestAqi,
    aqiLabel: getAqiLabel(cleanestAqi),
    ceDose: cleanestCe,
    ceDoseRounded: roundCE(cleanestCe, 2),
    maskAdvice: getMaskAdvice(cleanestEffectivePm25, vehicle),
    isRecommended: recommendedRouteId === "cleanest",
  };

  const ceSaved = Math.max(0, fastestCe - cleanestCe);
  const lifeDaysRegained = calculateLifeDaysRegained(ceSaved);
  const voiceBrief = buildVoiceBrief({
    routeName: fastest.name,
    durationMinutes: fastest.durationMinutes,
    aqi: fastest.aqi,
    ceDose: fastest.ceDose,
    maskAdvice: fastest.maskAdvice,
  });

  const payload: CommuteResponse = {
    city: cityId,
    cityLabel: preset.label,
    from,
    to,
    vehicle,
    ventilationMultiplier: VENTILATION_MULTIPLIERS[vehicle],
    source,
    sourceNote,
    fetchedAt: new Date().toISOString(),
    routes: {
      fastest,
      cleanest,
    },
    recommendedRouteId,
    ceSaved,
    lifeDaysRegained,
    voiceBrief,
  };

  return NextResponse.json(payload, { status: 200 });
}
