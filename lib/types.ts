export type VehicleMode = "bike" | "car" | "auto" | "walk";

export type CityId = "bengaluru" | "delhi";

export type TabId = "coach" | "receipt" | "reports";

export type ThemeMode = "light" | "dark";

export type ViewportMode = "desktop" | "mobile";

export type RouteKind = "fastest" | "cleanest";

export type DataSource = "live" | "fallback";

export type SwitchScenario = "none" | "n95" | "metro";

export interface GpsCoords {
  lat: number;
  lon: number;
  label?: string;
}

export interface UserSetup {
  home: string;
  work: string;
  city: CityId;
  vehicle: VehicleMode;
  voiceMuted: boolean;
  gps: GpsCoords | null;
}

export interface RouteSummary {
  id: RouteKind;
  name: string;
  durationMinutes: number;
  basePm25: number;
  heavyTrafficRatio: number;
  effectivePm25: number;
  aqi: number;
  aqiLabel: string;
  ceDose: number;
  ceDoseRounded: number;
  maskAdvice: string;
  isRecommended: boolean;
}

export interface CommuteResponse {
  city: CityId;
  cityLabel: string;
  from: string;
  to: string;
  vehicle: VehicleMode;
  ventilationMultiplier: number;
  source: DataSource;
  sourceNote: string;
  hasLiveGps: boolean;
  routeDistanceMeters: number | null;
  originPm25: number;
  destinationPm25: number;
  fetchedAt: string;
  routes: {
    fastest: RouteSummary;
    cleanest: RouteSummary;
  };
  recommendedRouteId: RouteKind;
  ceSaved: number;
  lifeDaysRegained: number;
  voiceBrief: string;
}

export interface TripReceipt {
  id: string;
  receiptNumber: string;
  completedAt: string;
  city: CityId;
  routeName: string;
  routeKind: RouteKind;
  from: string;
  to: string;
  vehicle: VehicleMode;
  ventilationMultiplier: number;
  durationMinutes: number;
  distanceMeters?: number | null;
  basePm25: number;
  heavyTrafficRatio: number;
  effectivePm25: number;
  aqi: number;
  ceDose: number;
  ceAvoidedVsFastest: number;
  lifeDaysRegained: number;
  source: DataSource;
  sundayTip: string;
}

export interface LifeExpectancyMetrics {
  baseCeAvoided: number;
  extraCeAvoided: number;
  totalCeAvoided: number;
  daysCurrent: number;
  annualizedMonths: number;
  tenYearYears: number;
  progressToNextMonthPct: number;
  daysToNextMonth: number;
}
