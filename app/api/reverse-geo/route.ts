import { NextRequest, NextResponse } from "next/server";

const TIMEOUT_MS = 4000;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get("lat"));
  const lon = Number(searchParams.get("lon"));

  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return NextResponse.json(
      { label: "Current Location", city: null, source: "fallback" },
      { status: 200 }
    );
  }

  const apiKey = process.env.OPENWEATHER_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        label: `GPS (${lat.toFixed(3)}, ${lon.toFixed(3)})`,
        city: null,
        source: "fallback",
      },
      { status: 200 }
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const url = `https://api.openweathermap.org/geo/1.0/reverse?lat=${lat}&lon=${lon}&limit=1&appid=${encodeURIComponent(
      apiKey
    )}`;
    const response = await fetch(url, {
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.json(
        {
          label: `GPS (${lat.toFixed(3)}, ${lon.toFixed(3)})`,
          city: null,
          source: "fallback",
        },
        { status: 200 }
      );
    }

    const list = (await response.json()) as Array<{
      name?: string;
      state?: string;
    }>;
    const hit = list?.[0];
    const name = hit?.name?.trim();
    const state = hit?.state?.trim();

    return NextResponse.json(
      {
        label: name || `GPS (${lat.toFixed(3)}, ${lon.toFixed(3)})`,
        city: state || null,
        source: name ? "live" : "fallback",
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      {
        label: `GPS (${lat.toFixed(3)}, ${lon.toFixed(3)})`,
        city: null,
        source: "fallback",
      },
      { status: 200 }
    );
  } finally {
    clearTimeout(timeout);
  }
}
