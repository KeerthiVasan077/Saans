import { CITY_PRESETS } from "./cityPresets.ts";
import { roundCE } from "./ceMath.ts";
import { generateSeededHistory } from "./seedHistory.ts";
import type { ThemeMode, TripReceipt, UserSetup, ViewportMode } from "./types.ts";

const SETUP_KEY_V2 = "vayu_receipt_setup_v2";
const SETUP_KEY_V1 = "lung_receipt_setup_v1";
const HISTORY_KEY_V2 = "vayu_receipt_history_v2";
const HISTORY_KEY_V1 = "lung_receipt_history_v1";
const UI_PREFS_KEY = "vayu_receipt_ui_v1";

export interface UiPrefs {
  theme: ThemeMode;
  viewport: ViewportMode;
}

export const DEFAULT_UI_PREFS: UiPrefs = {
  theme: "light",
  viewport: "desktop",
};

export const DEFAULT_SETUP: UserSetup = {
  home: CITY_PRESETS.bengaluru.defaultHome,
  work: CITY_PRESETS.bengaluru.defaultWork,
  city: "bengaluru",
  vehicle: "bike",
  voiceMuted: false,
  gps: null,
};

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadSetup(): UserSetup {
  if (!canUseStorage()) return DEFAULT_SETUP;
  try {
    const raw =
      window.localStorage.getItem(SETUP_KEY_V2) ??
      window.localStorage.getItem(SETUP_KEY_V1);
    if (!raw) return DEFAULT_SETUP;
    const parsed = JSON.parse(raw) as Partial<UserSetup>;
    const gps =
      parsed.gps &&
      typeof parsed.gps.lat === "number" &&
      typeof parsed.gps.lon === "number"
        ? {
            lat: parsed.gps.lat,
            lon: parsed.gps.lon,
            label: typeof parsed.gps.label === "string" ? parsed.gps.label : undefined,
          }
        : null;
    return {
      home:
        typeof parsed.home === "string" && parsed.home.trim()
          ? parsed.home
          : DEFAULT_SETUP.home,
      work:
        typeof parsed.work === "string" && parsed.work.trim()
          ? parsed.work
          : DEFAULT_SETUP.work,
      city: parsed.city === "delhi" ? "delhi" : "bengaluru",
      vehicle:
        parsed.vehicle === "bike" ||
        parsed.vehicle === "car" ||
        parsed.vehicle === "auto" ||
        parsed.vehicle === "walk"
          ? parsed.vehicle
          : DEFAULT_SETUP.vehicle,
      voiceMuted: Boolean(parsed.voiceMuted),
      gps,
    };
  } catch {
    return DEFAULT_SETUP;
  }
}

export function saveSetup(setup: UserSetup): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(SETUP_KEY_V2, JSON.stringify(setup));
  } catch {
    // Ignore quota/private-mode errors
  }
}

export function loadUiPrefs(): UiPrefs {
  if (!canUseStorage()) return DEFAULT_UI_PREFS;
  try {
    const raw = window.localStorage.getItem(UI_PREFS_KEY);
    if (!raw) return DEFAULT_UI_PREFS;
    const parsed = JSON.parse(raw) as Partial<UiPrefs>;
    return {
      theme: parsed.theme === "dark" ? "dark" : "light",
      viewport: parsed.viewport === "mobile" ? "mobile" : "desktop",
    };
  } catch {
    return DEFAULT_UI_PREFS;
  }
}

export function saveUiPrefs(prefs: UiPrefs): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(UI_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore quota/private-mode errors
  }
}

export function loadOrSeedReceipts(city: UserSetup["city"]): TripReceipt[] {
  if (!canUseStorage()) return [];
  try {
    const existingV2 = window.localStorage.getItem(HISTORY_KEY_V2);
    if (existingV2) {
      const parsed = JSON.parse(existingV2);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as TripReceipt[];
      }
    }

    const existingV1 = window.localStorage.getItem(HISTORY_KEY_V1);
    const v1Trips: TripReceipt[] = [];
    if (existingV1) {
      const parsedV1 = JSON.parse(existingV1);
      if (Array.isArray(parsedV1)) {
        v1Trips.push(...(parsedV1 as TripReceipt[]));
      }
    }

    const seeded = generateSeededHistory(city);
    const merged = [...v1Trips, ...seeded].sort(
      (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
    );
    window.localStorage.setItem(HISTORY_KEY_V2, JSON.stringify(merged));
    return merged;
  } catch {
    return generateSeededHistory(city);
  }
}

export function saveReceipt(receipt: TripReceipt, current: TripReceipt[]): TripReceipt[] {
  const next = [receipt, ...current].slice(0, 120);
  if (canUseStorage()) {
    try {
      window.localStorage.setItem(HISTORY_KEY_V2, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }
  return next;
}

export interface ReportSummary {
  days: number;
  trips: TripReceipt[];
  tripCount: number;
  avgPm25: number;
  totalCeInhaled: number;
  totalCeSaved: number;
}

export function filterReceiptsByDays(receipts: TripReceipt[], days: number): TripReceipt[] {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return receipts.filter((r) => new Date(r.completedAt).getTime() >= cutoff);
}

export function computeReportSummary(
  receipts: TripReceipt[],
  days: number
): ReportSummary {
  const trips = filterReceiptsByDays(receipts, days);
  const tripCount = trips.length;
  const totalPm25 = trips.reduce((sum, r) => sum + r.effectivePm25, 0);
  const totalCeInhaled = trips.reduce((sum, r) => sum + r.ceDose, 0);
  const totalCeSaved = trips.reduce((sum, r) => sum + r.ceAvoidedVsFastest, 0);

  return {
    days,
    trips,
    tripCount,
    avgPm25: tripCount > 0 ? totalPm25 / tripCount : 0,
    totalCeInhaled,
    totalCeSaved,
  };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTripsToCsv(trips: TripReceipt[], periodLabel: string): void {
  if (typeof window === "undefined") return;
  const headers = [
    "Receipt #",
    "Date",
    "From",
    "To",
    "Corridor",
    "Route Type",
    "Mode",
    "Vm",
    "Duration (min)",
    "Effective PM2.5 (ug/m3)",
    "AQI",
    "CE Dose Inhaled",
    "CE Avoided vs Fastest",
    "Life Days Regained",
    "Data Source",
  ];

  const rows = trips.map((t) => [
    t.receiptNumber,
    new Date(t.completedAt).toISOString(),
    t.from,
    t.to,
    t.routeName,
    t.routeKind,
    t.vehicle,
    t.ventilationMultiplier,
    t.durationMinutes,
    t.effectivePm25.toFixed(1),
    t.aqi,
    roundCE(t.ceDose, 3).toFixed(3),
    roundCE(t.ceAvoidedVsFastest, 3).toFixed(3),
    t.lifeDaysRegained.toFixed(4),
    t.source,
  ]);

  const csv = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `vayureceipt-report-${periodLabel.toLowerCase()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
