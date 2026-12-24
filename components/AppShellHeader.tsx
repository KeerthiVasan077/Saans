"use client";

import { FileBarChart2, ReceiptText, Wind } from "lucide-react";
import type { TabId } from "@/lib/types";

interface AppShellHeaderProps {
  activeTab: TabId;
  isLive: boolean;
  hasGps: boolean;
  onSelectTab: (tab: TabId) => void;
}

const TABS: Array<{
  id: TabId;
  label: string;
  shortLabel: string;
  Icon: typeof Wind;
}> = [
  { id: "coach", label: "Commute Coach", shortLabel: "Coach", Icon: Wind },
  {
    id: "receipt",
    label: "Lung Receipt & Life Gain",
    shortLabel: "Receipt",
    Icon: ReceiptText,
  },
  {
    id: "reports",
    label: "Weekly & Monthly Reports",
    shortLabel: "Reports",
    Icon: FileBarChart2,
  },
];

export function AppShellHeader({
  activeTab,
  isLive,
  hasGps,
  onSelectTab,
}: AppShellHeaderProps) {
  const pillText = isLive
    ? hasGps
      ? "LIVE GPS + AQI"
      : "LIVE AQI"
    : "DEMO MODE";

  return (
    <header className="no-print sticky top-0 z-20 bg-[#EEEDE8]/95 backdrop-blur-sm border-b border-[#d4d2c9]">
      <div className="max-w-3xl mx-auto px-3 sm:px-5 pt-3 pb-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 shrink-0 bg-[#111110] text-[#fafaf7] flex items-center justify-center rounded-sm">
              <Wind className="h-5 w-5" strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <h1 className="font-mono text-base sm:text-lg font-bold leading-none tracking-tight text-[#111110]">
                VayuReceipt
              </h1>
              <p className="mt-0.5 text-[11px] text-[#575651] leading-none truncate">
                Cheapest Breath &amp; Lung Coach
              </p>
            </div>
          </div>

          <span
            className={`shrink-0 inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 border ${
              isLive
                ? "bg-[#0f6e46]/10 text-[#0f6e46] border-[#0f6e46]/35"
                : "bg-[#9a6700]/10 text-[#7c5300] border-[#9a6700]/35"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isLive ? "bg-[#0f6e46]" : "bg-[#b07800]"
              }`}
            />
            {pillText}
          </span>
        </div>

        <nav
          aria-label="Primary navigation"
          className="mt-3 grid grid-cols-3 gap-1.5"
        >
          {TABS.map(({ id, label, shortLabel, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-current={active ? "page" : undefined}
                className={`h-9 px-2 flex items-center justify-center gap-1.5 border font-mono text-[10px] sm:text-[11px] uppercase tracking-wider font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#111110] text-[#fafaf7] border-[#111110]"
                    : "bg-[#fafaf7] text-[#575651] border-[#c8c6bd] hover:border-[#111110] hover:text-[#111110]"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span className="hidden sm:inline truncate">{label}</span>
                <span className="sm:hidden truncate">{shortLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
