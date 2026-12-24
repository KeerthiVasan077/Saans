"use client";

import {
  Download,
  FileBarChart2,
  Monitor,
  Moon,
  ReceiptText,
  Smartphone,
  Sun,
  Wind,
} from "lucide-react";
import type { TabId, ThemeMode, ViewportMode } from "@/lib/types";

interface AppShellHeaderProps {
  activeTab: TabId;
  isLive: boolean;
  hasGps: boolean;
  theme: ThemeMode;
  viewport: ViewportMode;
  onSelectTab: (tab: TabId) => void;
  onToggleTheme: () => void;
  onToggleViewport: () => void;
  onQuickDownloadCsv: () => void;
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
  theme,
  viewport,
  onSelectTab,
  onToggleTheme,
  onToggleViewport,
  onQuickDownloadCsv,
}: AppShellHeaderProps) {
  const pillText = isLive
    ? hasGps
      ? "LIVE GPS + AQI"
      : "LIVE AQI"
    : "DEMO MODE";

  const isMobilePreview = viewport === "mobile";

  return (
    <header
      className="no-print sticky top-0 z-30 backdrop-blur-md border-b border-[var(--border)] transition-colors"
      style={{ backgroundColor: "var(--header-bg)" }}
    >
      <div
        className={`mx-auto px-4 sm:px-6 pt-3 pb-2.5 transition-all ${
          isMobilePreview ? "max-w-[420px]" : "max-w-6xl"
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          {/* Brand Logo + Tagline */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 shrink-0 bg-[var(--cta-bg)] text-[var(--cta-ink)] flex items-center justify-center rounded-sm">
              <Wind className="h-5 w-5" strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <h1 className="font-mono text-base sm:text-lg font-bold leading-none tracking-tight text-[var(--ink)]">
                VayuReceipt
              </h1>
              <p className="mt-0.5 text-[11px] text-[var(--ink-muted)] leading-none truncate">
                Cheapest Breath &amp; Lung Coach
              </p>
            </div>
          </div>

          {/* Right Status Pill + 3-Icon Utility Toolbar */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span
              className="hidden sm:inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 border"
              style={
                isLive
                  ? {
                      backgroundColor: "var(--accent-safe-bg)",
                      color: "var(--accent-safe)",
                      borderColor: "var(--accent-safe-border)",
                    }
                  : {
                      backgroundColor: "var(--accent-warn-bg)",
                      color: "var(--accent-warn)",
                      borderColor: "var(--accent-warn-border)",
                    }
              }
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  backgroundColor: isLive
                    ? "var(--accent-safe)"
                    : "var(--accent-warn-dot)",
                }}
              />
              {pillText}
            </span>

            <div
              className="flex items-center gap-1"
              role="toolbar"
              aria-label="Platform utility toolbar"
            >
              <button
                type="button"
                onClick={onToggleViewport}
                title={
                  isMobilePreview
                    ? "Switch to Desktop View"
                    : "Switch to Mobile Frame Preview"
                }
                aria-label={
                  isMobilePreview
                    ? "Switch to Desktop View"
                    : "Switch to Mobile Frame Preview"
                }
                aria-pressed={isMobilePreview}
                className={`h-8 w-8 flex items-center justify-center border transition-colors cursor-pointer ${
                  isMobilePreview
                    ? "bg-[var(--cta-bg)] text-[var(--cta-ink)] border-[var(--cta-bg)]"
                    : "bg-[var(--paper)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--paper-hover)]"
                }`}
              >
                {isMobilePreview ? (
                  <Monitor className="h-4 w-4" strokeWidth={2} />
                ) : (
                  <Smartphone className="h-4 w-4" strokeWidth={2} />
                )}
              </button>

              <button
                type="button"
                onClick={onQuickDownloadCsv}
                title="Quick Download CSV Report"
                aria-label="Quick Download CSV Report"
                className="h-8 w-8 flex items-center justify-center border border-[var(--border-strong)] bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--paper-hover)] transition-colors cursor-pointer"
              >
                <Download className="h-4 w-4" strokeWidth={2} />
              </button>

              <button
                type="button"
                onClick={onToggleTheme}
                title={
                  theme === "dark"
                    ? "Switch to Daylight Mode"
                    : "Switch to Dark Slate Mode"
                }
                aria-label={
                  theme === "dark"
                    ? "Switch to Daylight Mode"
                    : "Switch to Dark Slate Mode"
                }
                className="h-8 w-8 flex items-center justify-center border border-[var(--border-strong)] bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--paper-hover)] transition-colors cursor-pointer"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4 text-[#fbbf24]" strokeWidth={2} />
                ) : (
                  <Moon className="h-4 w-4" strokeWidth={2} />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav
          aria-label="Primary navigation"
          className={`mt-3 gap-1.5 ${
            isMobilePreview
              ? "grid grid-cols-3"
              : "grid grid-cols-3 lg:flex lg:items-center lg:gap-2"
          }`}
        >
          {TABS.map(({ id, label, shortLabel, Icon }) => {
            const active = activeTab === id;
            const desktopHiddenReceipt =
              !isMobilePreview && id === "receipt" ? "lg:hidden" : "";
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-current={active ? "page" : undefined}
                className={`${desktopHiddenReceipt} h-9 px-3 flex items-center justify-center gap-1.5 border font-mono text-[10px] sm:text-[11px] uppercase tracking-wider font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--cta-bg)] text-[var(--cta-ink)] border-[var(--cta-bg)]"
                    : "bg-[var(--paper)] text-[var(--ink-muted)] border-[var(--border-strong)] hover:text-[var(--ink)] hover:bg-[var(--paper-subtle)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span className={isMobilePreview ? "truncate" : "hidden sm:inline truncate"}>
                  {isMobilePreview ? shortLabel : label}
                </span>
                {!isMobilePreview && (
                  <span className="sm:hidden truncate">{shortLabel}</span>
                )}
              </button>
            );
          })}

          {!isMobilePreview && (
            <span className="hidden lg:inline-flex ml-auto items-center gap-1.5 font-mono text-[10px] text-[var(--ink-muted)]">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: "var(--accent-safe)" }}
              />
              Live Receipt &amp; Life Gain pinned right →
            </span>
          )}
        </nav>
      </div>
    </header>
  );
}
