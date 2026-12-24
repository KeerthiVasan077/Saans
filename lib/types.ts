export type VehicleMode = "bike" | "car" | "auto" | "walk";

export type CityId = "bengaluru" | "delhi";

export type AppView = "setup" | "pre-ride" | "receipt";

export type RouteKind = "fastest" | "cleanest";

export type DataSource = "live" | "fallback";

export interface UserSetup {
  home: string;
  work: string;
  city: CityId;
  vehicle: VehicleMode;
  voiceMuted: boolean;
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
