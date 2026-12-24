"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { AppShellHeader } from "@/components/AppShellHeader";
import { CommuteCoachTab } from "@/components/CommuteCoachTab";
import { LifeExpectancyCard } from "@/components/LifeExpectancyCard";
import { PostRideReceipt } from "@/components/PostRideReceipt";
import { ReportsTab } from "@/components/ReportsTab";
import { calculateLifeDaysRegained, roundCE } from "@/lib/ceMath";
import { CITY_PRESETS, generateSundayTip } from "@/lib/cityPresets";
import { speakBrief, stopSpeech, warmUpSpeech } from "@/lib/speech";
import {
  DEFAULT_SETUP,
  DEFAULT_UI_PREFS,
  computeReportSummary,
  exportTripsToCsv,
  loadOrSeedReceipts,
  loadSetup,
  loadUiPrefs,
  saveReceipt,
  saveSetup,
  saveUiPrefs,
} from "@/lib/storage";
import type {
  CommuteResponse,
  RouteKind,
  SwitchScenario,
  TabId,
  ThemeMode,
  TripReceipt,
  UserSetup,
  ViewportMode,
} from "@/lib/types";

export default function HomePage() {
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>("coach");
  const [theme, setTheme] = useState<ThemeMode>(DEFAULT_UI_PREFS.theme);
  const [viewport, setViewport] = useState<ViewportMode>(DEFAULT_UI_PREFS.viewport);

  const [setup, setSetup] = useState<UserSetup>(DEFAULT_SETUP);
  const [receipts, setReceipts] = useState<TripReceipt[]>([]);

  const [commute, setCommute] = useState<CommuteResponse | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<RouteKind>("cleanest");
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<TripReceipt | null>(null);
  const [scenario, setScenario] = useState<SwitchScenario>("none");

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2800);
  }, []);

  useEffect(() => {
    const savedSetup = loadSetup();
    const savedUi = loadUiPrefs();
    const seededReceipts = loadOrSeedReceipts(savedSetup.city);

    setSetup(savedSetup);
    setTheme(savedUi.theme);
    setViewport(savedUi.viewport);
    setReceipts(seededReceipts);
    setActiveReceipt(seededReceipts[0] ?? null);
    setHydrated(true);
    warmUpSpeech();

    return () => {
      stopSpeech();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.classList.toggle("dark", theme === "dark");
    saveUiPrefs({ theme, viewport });
  }, [hydrated, theme, viewport]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const handleToggleViewport = useCallback(() => {
    setViewport((prev) => (prev === "mobile" ? "desktop" : "mobile"));
  }, []);

  const handleSetupChange = useCallback((next: UserSetup) => {
    setSetup(next);
    saveSetup(next);
  }, []);

  const handleToggleMute = useCallback(() => {
    setSetup((prev) => {
      const next = { ...prev, voiceMuted: !prev.voiceMuted };
      saveSetup(next);
      if (next.voiceMuted) {
        stopSpeech();
        setIsSpeaking(false);
      }
      return next;
    });
  }, []);

  const handleUseLocation = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsStatus("Geolocation is not supported in this browser.");
      return;
    }

    setLocating(true);
    setGpsStatus(null);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        let label = `GPS (${latitude.toFixed(3)}, ${longitude.toFixed(3)})`;
        try {
          const res = await fetch(
            `/api/reverse-geo?lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(
              longitude
            )}`,
            { cache: "no-store" }
          );
          if (res.ok) {
            const geo = (await res.json()) as { label?: string };
            if (geo.label) {
              label = geo.label;
            }
          }
        } catch {
          // Keep coordinate label on reverse-geo failure
        }

        setSetup((prev) => {
          const next: UserSetup = {
            ...prev,
            home: label,
            gps: { lat: latitude, lon: longitude, label },
          };
          saveSetup(next);
          return next;
        });
        setGpsStatus(`Location pinned: ${label}`);
        setLocating(false);
      },
      (geoErr) => {
        setGpsStatus(
          geoErr.code === geoErr.PERMISSION_DENIED
            ? "Location permission denied. Using typed city/area."
            : "Could not detect GPS location. Using typed city/area."
        );
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  }, []);

  const handleCheckBreath = useCallback(async () => {
    warmUpSpeech();
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        city: setup.city,
        vehicle: setup.vehicle,
        from: setup.home.trim() || CITY_PRESETS[setup.city].defaultHome,
        to: setup.work.trim() || CITY_PRESETS[setup.city].defaultWork,
      });
      if (setup.gps) {
        params.set("originLat", String(setup.gps.lat));
        params.set("originLon", String(setup.gps.lon));
      }
      const response = await fetch(`/api/commute?${params.toString()}`, {
        cache: "no-store",
      });
      if (!response.ok) {
        const failure = (await response.json()) as { error?: string };
        throw new Error(failure.error || "Could not calculate the commute.");
      }
      const data = (await response.json()) as CommuteResponse;
      setCommute(data);
      setSelectedRouteId(data.recommendedRouteId);
      speakBrief(data.voiceBrief, setup.voiceMuted, setIsSpeaking);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to load commute data. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [setup.city, setup.gps, setup.home, setup.vehicle, setup.voiceMuted, setup.work]);

  const handleReplayVoice = useCallback(() => {
    if (!commute) return;
    warmUpSpeech();
    speakBrief(commute.voiceBrief, false, setIsSpeaking);
  }, [commute]);

  const handleCompleteTrip = useCallback(() => {
    if (!commute) return;
    const chosen = commute.routes[selectedRouteId];
    const fastest = commute.routes.fastest;
    const ceAvoided = Math.max(0, fastest.ceDose - chosen.ceDose);
    const receiptNumber = `#VR-${String(Math.floor(1000 + Math.random() * 9000))}`;

    const receipt: TripReceipt = {
      id: `${Date.now()}-${receiptNumber}`,
      receiptNumber,
      completedAt: new Date().toISOString(),
      city: commute.city,
      routeName: chosen.name,
      routeKind: chosen.id,
      from: commute.from,
      to: commute.to,
      vehicle: commute.vehicle,
      ventilationMultiplier: commute.ventilationMultiplier,
      durationMinutes: chosen.durationMinutes,
      distanceMeters: commute.routeDistanceMeters,
      basePm25: chosen.basePm25,
      heavyTrafficRatio: chosen.heavyTrafficRatio,
      effectivePm25: chosen.effectivePm25,
      aqi: chosen.aqi,
      ceDose: chosen.ceDose,
      ceAvoidedVsFastest: ceAvoided,
      lifeDaysRegained: calculateLifeDaysRegained(ceAvoided),
      source: commute.source,
      sundayTip: generateSundayTip({
        vehicle: commute.vehicle,
        effectivePm25: chosen.effectivePm25,
        durationMinutes: chosen.durationMinutes,
      }),
    };

    const nextHistory = saveReceipt(receipt, receipts);
    setReceipts(nextHistory);
    setActiveReceipt(receipt);
    showToast(`Receipt ${receipt.receiptNumber} printed`);
    if (viewport === "mobile") {
      setActiveTab("receipt");
    }
  }, [commute, receipts, selectedRouteId, showToast, viewport]);

  const handleSpeakReceipt = useCallback(() => {
    if (!activeReceipt) return;
    warmUpSpeech();
    const script = `VayuReceipt. ${activeReceipt.routeName}. ${activeReceipt.durationMinutes} minutes. AQI ${activeReceipt.aqi}. Dose ${roundCE(
      activeReceipt.ceDose,
      2
    ).toFixed(2)} cigarette equivalents.`;
    speakBrief(script, false, setIsSpeaking);
  }, [activeReceipt]);

  const weeklySummary = useMemo(
    () => computeReportSummary(receipts, 7),
    [receipts]
  );

  const monthlySummary = useMemo(
    () => computeReportSummary(receipts, 30),
    [receipts]
  );

  const handleQuickDownloadCsv = useCallback(() => {
    exportTripsToCsv(monthlySummary.trips, "Monthly-30d");
    showToast(`CSV report downloaded (${monthlySummary.tripCount} trips)`);
  }, [monthlySummary.tripCount, monthlySummary.trips, showToast]);

  const isLive = commute?.source === "live";
  const hasGps = Boolean(setup.gps);
  const isMobilePreview = viewport === "mobile";

  return (
    <div className="min-h-dvh flex flex-col">
      <AppShellHeader
        activeTab={activeTab}
        isLive={isLive}
        hasGps={hasGps}
        theme={theme}
        viewport={viewport}
        onSelectTab={(tab) => {
          stopSpeech();
          setIsSpeaking(false);
          setActiveTab(tab);
        }}
        onToggleTheme={handleToggleTheme}
        onToggleViewport={handleToggleViewport}
        onQuickDownloadCsv={handleQuickDownloadCsv}
      />

      <main
        className={`flex-1 w-full mx-auto px-4 sm:px-6 py-6 transition-all ${
          isMobilePreview ? "max-w-[420px]" : "max-w-6xl"
        }`}
      >
        {!hydrated ? (
          <div className="max-w-md mx-auto receipt-paper rounded-sm border p-8 text-center font-mono text-xs uppercase tracking-[0.2em] text-[var(--ink-muted)]">
            Loading VayuReceipt...
          </div>
        ) : isMobilePreview ? (
          /* Simulated 400px Mobile Frame Preview */
          <div className="phone-frame max-w-[400px] mx-auto space-y-4">
            <div className="no-print mx-auto h-1 w-14 rounded-full bg-[var(--border-strong)] mb-2" />
            {activeTab === "coach" ? (
              <CommuteCoachTab
                setup={setup}
                commute={commute}
                selectedRouteId={selectedRouteId}
                loading={loading}
                locating={locating}
                isSpeaking={isSpeaking}
                gpsStatus={gpsStatus}
                error={error}
                onSetupChange={handleSetupChange}
                onUseLocation={handleUseLocation}
                onCheckBreath={handleCheckBreath}
                onSelectRoute={setSelectedRouteId}
                onCompleteTrip={handleCompleteTrip}
                onToggleMute={handleToggleMute}
                onReplayVoice={handleReplayVoice}
              />
            ) : activeTab === "receipt" ? (
              <div className="space-y-4">
                {activeReceipt && (
                  <PostRideReceipt
                    receipt={activeReceipt}
                    weeklySavedCe={weeklySummary.totalCeSaved}
                    lastWeekCe={CITY_PRESETS[setup.city].lastWeekCe}
                    currentWeekCe={weeklySummary.totalCeInhaled}
                    voiceMuted={setup.voiceMuted}
                    isSpeaking={isSpeaking}
                    onToggleMute={handleToggleMute}
                    onSpeakReceipt={handleSpeakReceipt}
                    onNewRide={() => setActiveTab("coach")}
                  />
                )}
                <LifeExpectancyCard
                  ceAvoided={monthlySummary.totalCeSaved}
                  ceInhaled={monthlySummary.totalCeInhaled}
                  spanDays={30}
                  scenario={scenario}
                  onScenarioChange={setScenario}
                  title="Life Expectancy Gained (30d)"
                />
              </div>
            ) : (
              <ReportsTab
                receipts={receipts}
                scenario={scenario}
                onScenarioChange={setScenario}
                showLifeCard
                onExportSuccess={(count, label) =>
                  showToast(`CSV exported: ${label} (${count} trips)`)
                }
              />
            )}
          </div>
        ) : (
          /* Full-Width Desktop 2-Column SaaS Split Dashboard */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Workspace Column (7 cols on desktop) */}
            <div className="lg:col-span-7 space-y-5">
              {activeTab === "reports" ? (
                <ReportsTab
                  receipts={receipts}
                  scenario={scenario}
                  onScenarioChange={setScenario}
                  showLifeCard={false}
                  onExportSuccess={(count, label) =>
                    showToast(`CSV exported: ${label} (${count} trips)`)
                  }
                />
              ) : activeTab === "receipt" ? (
                <div className="lg:hidden space-y-4">
                  {activeReceipt && (
                    <PostRideReceipt
                      receipt={activeReceipt}
                      weeklySavedCe={weeklySummary.totalCeSaved}
                      lastWeekCe={CITY_PRESETS[setup.city].lastWeekCe}
                      currentWeekCe={weeklySummary.totalCeInhaled}
                      voiceMuted={setup.voiceMuted}
                      isSpeaking={isSpeaking}
                      onToggleMute={handleToggleMute}
                      onSpeakReceipt={handleSpeakReceipt}
                      onNewRide={() => setActiveTab("coach")}
                    />
                  )}
                  <LifeExpectancyCard
                    ceAvoided={monthlySummary.totalCeSaved}
                    ceInhaled={monthlySummary.totalCeInhaled}
                    spanDays={30}
                    scenario={scenario}
                    onScenarioChange={setScenario}
                    title="Life Expectancy Gained (30d)"
                  />
                </div>
              ) : (
                <CommuteCoachTab
                  setup={setup}
                  commute={commute}
                  selectedRouteId={selectedRouteId}
                  loading={loading}
                  locating={locating}
                  isSpeaking={isSpeaking}
                  gpsStatus={gpsStatus}
                  error={error}
                  onSetupChange={handleSetupChange}
                  onUseLocation={handleUseLocation}
                  onCheckBreath={handleCheckBreath}
                  onSelectRoute={setSelectedRouteId}
                  onCompleteTrip={handleCompleteTrip}
                  onToggleMute={handleToggleMute}
                  onReplayVoice={handleReplayVoice}
                />
              )}

              {/* Ensure desktop left column always shows Coach if user switched to receipt on small screen then resized */}
              {activeTab === "receipt" && (
                <div className="hidden lg:block">
                  <CommuteCoachTab
                    setup={setup}
                    commute={commute}
                    selectedRouteId={selectedRouteId}
                    loading={loading}
                    locating={locating}
                    isSpeaking={isSpeaking}
                    gpsStatus={gpsStatus}
                    error={error}
                    onSetupChange={handleSetupChange}
                    onUseLocation={handleUseLocation}
                    onCheckBreath={handleCheckBreath}
                    onSelectRoute={setSelectedRouteId}
                    onCompleteTrip={handleCompleteTrip}
                    onToggleMute={handleToggleMute}
                    onReplayVoice={handleReplayVoice}
                  />
                </div>
              )}
            </div>

            {/* Right Persistent Column (5 cols on desktop) */}
            <aside
              aria-label="Live Lung Receipt and Life Expectancy Tracker"
              className="hidden lg:block lg:col-span-5 lg:sticky lg:top-[118px] space-y-5"
            >
              {activeReceipt ? (
                <PostRideReceipt
                  receipt={activeReceipt}
                  weeklySavedCe={weeklySummary.totalCeSaved}
                  lastWeekCe={CITY_PRESETS[setup.city].lastWeekCe}
                  currentWeekCe={weeklySummary.totalCeInhaled}
                  voiceMuted={setup.voiceMuted}
                  isSpeaking={isSpeaking}
                  onToggleMute={handleToggleMute}
                  onSpeakReceipt={handleSpeakReceipt}
                  onNewRide={() => setActiveTab("coach")}
                />
              ) : (
                <div className="receipt-paper rounded-sm border p-6 text-center font-mono text-xs text-[var(--ink-muted)]">
                  Complete a ride in Commute Coach to print your Lung Receipt.
                </div>
              )}

              <LifeExpectancyCard
                ceAvoided={monthlySummary.totalCeSaved}
                ceInhaled={monthlySummary.totalCeInhaled}
                spanDays={30}
                scenario={scenario}
                onScenarioChange={setScenario}
                title="Life Expectancy Gained (30d)"
              />
            </aside>
          </div>
        )}
      </main>

      {/* Subtle Toast Confirmation */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print animate-toast-in fixed bottom-5 right-5 z-50 flex items-center gap-2 border border-[var(--accent-safe-border)] bg-[var(--paper)] text-[var(--ink)] px-4 py-2.5 shadow-lg font-mono text-xs"
        >
          <CheckCircle2
            className="h-4 w-4 shrink-0"
            style={{ color: "var(--accent-safe)" }}
          />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
