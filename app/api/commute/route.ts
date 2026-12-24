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

const UPSTREAM_TIMEOUT_MS = 4500;

interface Coords {
  lat: number;
  lon: number;
}

interface GoogleRouteResponse {
  routes?: Array<{ distanceMeters?: number }>;
}

function parseCity(raw: string | null): CityId {
  return raw === "delhi" ? "delhi" : "bengaluru";
}

function parseVehicle(raw: string | null): VehicleMode {
  if (raw === "car" || raw === "auto" || raw === "walk" || raw === "bike") {
    return raw;
  }
  return "bike";
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {}
): Promise<Response | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      cache: "no-store",
    });
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function geocodeLocation(query: string, apiKey: string): Promise<Coords | null> {
  const clean = query.trim();
  if (!clean) return null;
  const url = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(
    `${clean},IN`
  )}&limit=1&appid=${encodeURIComponent(apiKey)}`;
  const res = await fetchWithTimeout(url);
  if (!res || !res.ok) return null;
  try {
    const list = (await res.json()) as Array<{ lat?: number; lon?: number }>;
    const first = list?.[0];
    if (
      typeof first?.lat === "number" &&
      Number.isFinite(first.lat) &&
      typeof first?.lon === "number" &&
      Number.isFinite(first.lon)
    ) {
      return { lat: first.lat, lon: first.lon };
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchGoogleRouteDistance(
  from: string,
  to: string,
  cityLabel: string,
  vehicle: VehicleMode,
  apiKey: string,
  originCoords?: Coords
): Promise<number> {
  const origin = originCoords
    ? {
        location: {
          latLng: {
            latitude: originCoords.lat,
            longitude: originCoords.lon,
          },
        },
      }
    : { address: `${from}, ${cityLabel}, India` };
  const travelMode =
    vehicle === "walk" ? "WALK" : vehicle === "bike" ? "TWO_WHEELER" : "DRIVE";
  const response = await fetchWithTimeout(
    "https://routes.googleapis.com/directions/v2:computeRoutes",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "routes.distanceMeters",
      },
      body: JSON.stringify({
        origin,
        destination: { address: `${to}, ${cityLabel}, India` },
        travelMode,
      }),
    }
  );

  if (!response) {
    throw new Error("Google Routes API timed out or could not be reached.");
  }
  if (!response.ok) {
    throw new Error(
      `Google Routes API returned HTTP ${response.status}. Check that Routes API is enabled and the key is valid.`
    );
  }

  const data = (await response.json()) as GoogleRouteResponse;
  const distanceMeters = data.routes?.[0]?.distanceMeters;
  if (
    typeof distanceMeters !== "number" ||
    !Number.isSafeInteger(distanceMeters) ||
    distanceMeters <= 0
  ) {
    throw new Error(
      "Google Routes API returned no route. Check the origin and destination addresses."
    );
  }

  return distanceMeters;
}

async function fetchLivePm25(
  lat: number,
  lon: number,
  apiKey: string
): Promise<number | null> {
  const url = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${encodeURIComponent(
    apiKey
  )}`;
  const response = await fetchWithTimeout(url);
  if (!response || !response.ok) {
    return null;
  }
  try {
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
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const cityId = parseCity(searchParams.get("city"));
  const vehicle = parseVehicle(searchParams.get("vehicle"));
  const preset = CITY_PRESETS[cityId];

  const from = (searchParams.get("from") || preset.defaultHome).trim().slice(0, 120);
  const to = (searchParams.get("to") || preset.defaultWork).trim().slice(0, 120);

  const rawOriginLat = searchParams.get("originLat");
  const rawOriginLon = searchParams.get("originLon");
  const parsedOriginLat = rawOriginLat !== null ? Number(rawOriginLat) : NaN;
  const parsedOriginLon = rawOriginLon !== null ? Number(rawOriginLon) : NaN;
  const hasGpsCoords =
    Number.isFinite(parsedOriginLat) &&
    Number.isFinite(parsedOriginLon) &&
    Math.abs(parsedOriginLat) <= 90 &&
    Math.abs(parsedOriginLon) <= 180;

  let routeDistanceMeters: number | null = null;
  const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();
  if (googleMapsApiKey) {
    try {
      routeDistanceMeters = await fetchGoogleRouteDistance(
        from,
        to,
        preset.label,
        vehicle,
        googleMapsApiKey,
        hasGpsCoords
          ? { lat: parsedOriginLat, lon: parsedOriginLon }
          : undefined
      );
    } catch (error) {
      console.error("Google Routes API request failed:", error);
      return NextResponse.json(
        {
          error:
            error instanceof Error
              ? error.message
              : "Could not calculate a road route with Google Routes API.",
        },
        { status: 502 }
      );
    }
  }

  const apiKey = process.env.OPENWEATHER_API_KEY?.trim();
  let baselinePm25 = preset.baselinePm25;
  let originPm25 = preset.baselinePm25;
  let destinationPm25 = roundCE(preset.baselinePm25 * 0.96, 1);
  let source: "live" | "fallback" = "fallback";
  let sourceNote = `${preset.label} demo preset`;

  if (apiKey) {
    const originCoords: Coords = hasGpsCoords
      ? { lat: parsedOriginLat, lon: parsedOriginLon }
      : (await geocodeLocation(from, apiKey)) ?? {
          lat: preset.lat,
          lon: preset.lon,
        };

    const destCoords: Coords =
      (await geocodeLocation(to, apiKey)) ?? {
        lat: preset.lat + 0.02,
        lon: preset.lon + 0.02,
      };

    const [liveOrigin, liveDest] = await Promise.all([
      fetchLivePm25(originCoords.lat, originCoords.lon, apiKey),
      fetchLivePm25(destCoords.lat, destCoords.lon, apiKey),
    ]);

    if (liveOrigin !== null || liveDest !== null) {
      const safeOrigin = liveOrigin ?? liveDest ?? preset.baselinePm25;
      const safeDest = liveDest ?? liveOrigin ?? preset.baselinePm25;
      originPm25 = roundCE(safeOrigin, 1);
      destinationPm25 = roundCE(safeDest, 1);
      baselinePm25 = roundCE((safeOrigin + safeDest) / 2, 1);
      source = "live";
      sourceNote = hasGpsCoords
        ? "OpenWeather Live GPS + Dual-Point AQI"
        : "OpenWeather Live Dual-Point AQI";
    } else {
      sourceNote = `${preset.label} preset (API unavailable)`;
    }
  } else {
    sourceNote = `${preset.label} demo preset (add OPENWEATHER_API_KEY for live)`;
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
    hasLiveGps: hasGpsCoords,
    routeDistanceMeters,
    originPm25,
    destinationPm25,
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
