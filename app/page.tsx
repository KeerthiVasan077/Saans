"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
  computeReportSummary,
  loadOrSeedReceipts,
  loadSetup,
  saveReceipt,
  saveSetup,
} from "@/lib/storage";
import type {
  CommuteResponse,
  RouteKind,
  SwitchScenario,
  TabId,
  TripReceipt,
  UserSetup,
} from "@/lib/types";

export default function HomePage() {
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>("coach");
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

  useEffect(() => {
    const savedSetup = loadSetup();
    const seededReceipts = loadOrSeedReceipts(savedSetup.city);
    setSetup(savedSetup);
    setReceipts(seededReceipts);
    setActiveReceipt(seededReceipts[0] ?? null);
    setHydrated(true);
    warmUpSpeech();
    return () => stopSpeech();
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
            const geo = (await res.json()) as { label?: string; source?: string };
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
        throw new Error("Could not fetch air-quality estimate.");
      }
      const data = (await response.json()) as CommuteResponse;
      setCommute(data);
      setSelectedRouteId(data.recommendedRouteId);
      speakBrief(data.voiceBrief, setup.voiceMuted, setIsSpeaking);
    } catch {
      setError("Unable to load air-quality data. Please tap Check Breath again.");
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
    setActiveTab("receipt");
  }, [commute, receipts, selectedRouteId]);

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

  const isLive = commute?.source === "live";
  const hasGps = Boolean(setup.gps);

  return (
    <div className="min-h-dvh flex flex-col">
      <AppShellHeader
        activeTab={activeTab}
        isLive={isLive}
        hasGps={hasGps}
        onSelectTab={(tab) => {
          stopSpeech();
          setIsSpeaking(false);
          setActiveTab(tab);
        }}
      />

      <main className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-5 py-5">
        {!hydrated ? (
          <div className="max-w-md mx-auto receipt-paper rounded-sm border border-[#d9d7ce] p-8 text-center font-mono text-xs uppercase tracking-[0.2em] text-[#575651]">
            Loading VayuReceipt...
          </div>
        ) : activeTab === "coach" ? (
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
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
              <div className="receipt-paper rounded-sm border border-[#d9d7ce] p-6 text-center font-mono text-xs text-[#575651]">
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
          </div>
        ) : (
          <ReportsTab
            receipts={receipts}
            scenario={scenario}
            onScenarioChange={setScenario}
          />
        )}
      </main>
    </div>
  );
}
