"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { PostRideReceipt } from "@/components/PostRideReceipt";
import { PreRideWidget } from "@/components/PreRideWidget";
import { QuickSetup } from "@/components/QuickSetup";
import { calculateLifeDaysRegained, roundCE } from "@/lib/ceMath";
import { CITY_PRESETS, generateSundayTip } from "@/lib/cityPresets";
import { speakBrief, stopSpeech } from "@/lib/speech";
import {
  DEFAULT_SETUP,
  computeWeeklyStats,
  loadReceipts,
  loadSetup,
  saveReceipt,
  saveSetup,
} from "@/lib/storage";
import type {
  AppView,
  CommuteResponse,
  RouteKind,
  TripReceipt,
  UserSetup,
} from "@/lib/types";

export default function HomePage() {
  const [hydrated, setHydrated] = useState(false);
  const [view, setView] = useState<AppView>("setup");
  const [setup, setSetup] = useState<UserSetup>(DEFAULT_SETUP);
  const [receipts, setReceipts] = useState<TripReceipt[]>([]);

  const [commute, setCommute] = useState<CommuteResponse | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<RouteKind>("cleanest");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<TripReceipt | null>(null);

  useEffect(() => {
    const savedSetup = loadSetup();
    const savedReceipts = loadReceipts();
    setSetup(savedSetup);
    setReceipts(savedReceipts);
    setHydrated(true);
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
      }
      return next;
    });
  }, []);

  const handleCheckBreath = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        city: setup.city,
        vehicle: setup.vehicle,
        from: setup.home.trim() || CITY_PRESETS[setup.city].defaultHome,
        to: setup.work.trim() || CITY_PRESETS[setup.city].defaultWork,
      });
      const response = await fetch(`/api/commute?${params.toString()}`, {
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error("Could not fetch air-quality estimate.");
      }
      const data = (await response.json()) as CommuteResponse;
      setCommute(data);
      setSelectedRouteId(data.recommendedRouteId);
      speakBrief(data.voiceBrief, setup.voiceMuted);
    } catch {
      setError("Unable to load air-quality data. Please tap Check Breath again.");
    } finally {
      setLoading(false);
    }
  }, [setup.city, setup.home, setup.vehicle, setup.voiceMuted, setup.work]);

  const handleReplayVoice = useCallback(() => {
    if (!commute) return;
    speakBrief(commute.voiceBrief, false);
  }, [commute]);

  const handleSimulateComplete = useCallback(() => {
    if (!commute) return;
    const chosen = commute.routes[selectedRouteId];
    const fastest = commute.routes.fastest;
    const ceAvoided = Math.max(0, fastest.ceDose - chosen.ceDose);
    const receiptNumber = `#LR-${String(Math.floor(1000 + Math.random() * 9000))}`;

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

    const nextHistory = saveReceipt(receipt);
    setReceipts(nextHistory);
    setActiveReceipt(receipt);
    setView("receipt");
  }, [commute, selectedRouteId]);

  const handleSpeakReceipt = useCallback(() => {
    if (!activeReceipt) return;
    const script = `Lung Receipt. ${activeReceipt.routeName}. ${activeReceipt.durationMinutes} minutes. Dose ${roundCE(
      activeReceipt.ceDose,
      2
    ).toFixed(2)} cigarette equivalents.`;
    speakBrief(script, false);
  }, [activeReceipt]);

  const weeklyStats = useMemo(
    () => computeWeeklyStats(receipts, CITY_PRESETS[setup.city].lastWeekCe),
    [receipts, setup.city]
  );

  return (
    <main className="max-w-md mx-auto min-h-dvh px-3 py-4 flex flex-col justify-center">
      {!hydrated ? (
        <div className="receipt-paper rounded-sm border border-[#d9d7ce] p-6 text-center font-mono text-xs uppercase tracking-[0.2em] text-[#575651]">
          Loading Lung Receipt...
        </div>
      ) : view === "setup" ? (
        <QuickSetup
          setup={setup}
          onChange={handleSetupChange}
          onContinue={() => {
            saveSetup(setup);
            setCommute(null);
            setError(null);
            setView("pre-ride");
          }}
        />
      ) : view === "pre-ride" ? (
        <PreRideWidget
          setup={setup}
          commute={commute}
          selectedRouteId={selectedRouteId}
          loading={loading}
          error={error}
          onCheckBreath={handleCheckBreath}
          onSelectRoute={setSelectedRouteId}
          onSimulateComplete={handleSimulateComplete}
          onToggleMute={handleToggleMute}
          onReplayVoice={handleReplayVoice}
          onEditSetup={() => {
            stopSpeech();
            setView("setup");
          }}
        />
      ) : activeReceipt ? (
        <PostRideReceipt
          receipt={activeReceipt}
          weeklyStats={weeklyStats}
          voiceMuted={setup.voiceMuted}
          onToggleMute={handleToggleMute}
          onSpeakReceipt={handleSpeakReceipt}
          onNewRide={() => {
            stopSpeech();
            setView("pre-ride");
          }}
          onEditSetup={() => {
            stopSpeech();
            setView("setup");
          }}
        />
      ) : null}
    </main>
  );
}
