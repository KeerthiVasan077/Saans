# Lung Receipt (Saans)

A zero-login, mobile-first **Commute & Air-Quality Coach** PWA that turns daily PM2.5 exposure into a crisp **thermal receipt** measured in **Cigarette-Equivalents (CE)**.

## Features

- **Single-screen 3-state flow (`max-w-md mx-auto`)** — no maps, charts, sidebars, or multi-page routing:
  1. **Quick Setup:** Pick city (`Bengaluru` / `Delhi`), enter Home/Work labels, and select your mode (`Bike`, `Car`, `Auto`, `Walk`).
  2. **Pre-Ride Widget:** 1-tap **Check Breath** fetches `/api/commute`, compares **Cleanest vs. Fastest** routes (duration, AQI, CE dose, mask advice), speaks a 3-second brief via `window.speechSynthesis`, and offers **Simulate Trip Complete**.
  3. **Post-Ride Lung Receipt:** Thermal slip with a CSS printer feed-out animation showing Route, Mode (`Vm`), Duration, Avg PM2.5 (with `+35%` traffic penalty), **Total Dose in CE**, `vs. Last Week`, **Weekly Saved CE**, life days regained, and a **Sunday What-If Tip**.
- **Zero backend / zero login:** Preferences and trip receipts are stored in `localStorage`.
- **Browser-native voice:** Uses `window.speechSynthesis` with mute and replay controls (no paid TTS APIs).
- **Live PM2.5 with graceful fallback:** Reads `OPENWEATHER_API_KEY` server-side in `app/api/commute/route.ts` and falls back automatically to realistic Bengaluru and Delhi presets when missing or rate-limited.

## Core Domain Math

- `1 CE = 22 µg/m³ PM2.5 × 24 hours = 528 µg·hr/m³`
- `CE = (pm25 × durationHours × Vm) / 528`
- **Ventilation multipliers (`Vm`):**
  - Bike: `3.5`
  - Walk: `2.0`
  - Auto: `1.5`
  - Car (AC recirculate): `0.4`
- **Traffic penalty:** `+35%` PM2.5 on congested/red route segments
- **Life expectancy benchmark:** `100 CE avoided = 10 days regained`

## Tech Stack

- **Framework:** Next.js (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4 + `lucide-react`
- **Persistence:** Browser `localStorage`
- **Voice:** Web Speech API (`window.speechSynthesis`)
- **Tests:** Node built-in test runner (`node:test`)

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Optional: Live Air-Quality Data

Copy `.env.example` to `.env.local` and add your OpenWeather API key:

```env
OPENWEATHER_API_KEY=your_api_key_here
```

Without a key, `/api/commute` falls back automatically to the built-in Bengaluru (`Home → Koramangala`, `25 min`, `187 µg/m³`) and Delhi (`Home → Connaught Place`, `28 min`, `245 µg/m³`) presets.

### Optional: Accurate Road Distance

For live road distances, enable the **Routes API** in a Google Cloud project, set up billing, and create an API key restricted to the Routes API. Add the key to `.env.local`:

```env
GOOGLE_MAPS_API_KEY=your_google_routes_api_key
```

Keep this key server-side; do not prefix it with `NEXT_PUBLIC_`. Restart `npm run dev` after changing `.env.local`. Enter a full address or landmark for both locations (or use GPS for the origin). The commute result and receipt will show the Google Routes road distance. Without this key, air-quality estimates still work, but road distance is unavailable.

## Verification

```bash
npm test       # Runs lib/ceMath.test.ts (node --experimental-strip-types --test)
npm run lint   # ESLint checks
npm run build  # Production Next.js build
```

## Project Structure

```text
app/
  api/commute/route.ts   # OpenWeather air quality + optional Google road distance
  globals.css            # Thermal receipt tokens, serrated edge, feed-out animation
  layout.tsx             # Fonts (Inter + JetBrains Mono) & viewport metadata
  manifest.ts            # PWA web app manifest
  page.tsx               # Single-screen 3-state app container
components/
  QuickSetup.tsx         # State 1: city, Home/Work, vehicle selector
  PreRideWidget.tsx      # State 2: Check Breath, route cards, voice controls
  PostRideReceipt.tsx    # State 3: thermal Lung Receipt & Sunday What-If Tip
lib/
  ceMath.ts              # Strict CE, congestion penalty, AQI, life-days math
  ceMath.test.ts         # Built-in node:test unit tests
  cityPresets.ts         # Bengaluru & Delhi presets + Sunday What-If Tip generator
  speech.ts              # window.speechSynthesis wrapper
  storage.ts             # SSR-safe localStorage helpers & weekly stats
  types.ts               # Shared TypeScript interfaces
```
