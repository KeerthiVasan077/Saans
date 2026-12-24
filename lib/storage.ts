import type { TripReceipt, UserSetup } from "./types.ts";
import { CITY_PRESETS } from "./cityPresets.ts";

const SETUP_KEY = "lung_receipt_setup_v1";
const HISTORY_KEY = "lung_receipt_history_v1";

export const DEFAULT_SETUP: UserSetup = {
  home: CITY_PRESETS.bengaluru.defaultHome,
  work: CITY_PRESETS.bengaluru.defaultWork,
  city: "bengaluru",
  vehicle: "bike",
  voiceMuted: false,
};

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadSetup(): UserSetup {
  if (!canUseStorage()) return DEFAULT_SETUP;
  try {
    const raw = window.localStorage.getItem(SETUP_KEY);
    if (!raw) return DEFAULT_SETUP;
    const parsed = JSON.parse(raw) as Partial<UserSetup>;
    return {
      home: typeof parsed.home === "string" && parsed.home.trim() ? parsed.home : DEFAULT_SETUP.home,
      work: typeof parsed.work === "string" && parsed.work.trim() ? parsed.work : DEFAULT_SETUP.work,
      city: parsed.city === "delhi" ? "delhi" : "bengaluru",
      vehicle:
        parsed.vehicle === "bike" ||
        parsed.vehicle === "car" ||
        parsed.vehicle === "auto" ||
        parsed.vehicle === "walk"
          ? parsed.vehicle
          : DEFAULT_SETUP.vehicle,
      voiceMuted: Boolean(parsed.voiceMuted),
    };
  } catch {
    return DEFAULT_SETUP;
  }
}

export function saveSetup(setup: UserSetup): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(SETUP_KEY, JSON.stringify(setup));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function loadReceipts(): TripReceipt[] {
  if (!canUseStorage()) return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TripReceipt[]) : [];
  } catch {
    return [];
  }
}

export function saveReceipt(receipt: TripReceipt): TripReceipt[] {
  const existing = loadReceipts();
  const next = [receipt, ...existing].slice(0, 30);
  if (canUseStorage()) {
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export interface WeeklyStats {
  tripCount: number;
  weeklyCe: number;
  lastWeekCe: number;
  deltaVsLastWeek: number;
  weeklySavedCe: number;
}

export function computeWeeklyStats(
  receipts: TripReceipt[],
  cityBaselineLastWeekCe: number
): WeeklyStats {
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const recent = receipts.filter((r) => new Date(r.completedAt).getTime() >= sevenDaysAgo);
  const weeklyCe = recent.reduce((sum, r) => sum + r.ceDose, 0);
  const weeklySavedCe = recent.reduce((sum, r) => sum + r.ceAvoidedVsFastest, 0);
  const deltaVsLastWeek = weeklyCe - cityBaselineLastWeekCe;

  return {
    tripCount: recent.length,
    weeklyCe,
    lastWeekCe: cityBaselineLastWeekCe,
    deltaVsLastWeek,
    weeklySavedCe,
  };
}
