"use client";

import { useEffect, useState } from "react";
import {
  CodeLabCubeMascot,
  HistoryOrbMascot,
  MascotTile,
  ToolsGhostMascot,
  TutorHexMascot,
} from "@/components/PixelMascots";
import { formatDuration, type LocalRunRecord } from "@/types/history";
import type { UnderstandingLabel } from "@/types/tutor";

export type WorkspaceView = "tutor" | "tools" | "codelab";

interface SideNavBarProps {
  isDesktopExpanded: boolean;
  onToggleDesktop: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  history: readonly LocalRunRecord[];
  onClearHistory: () => void;
  onStartNewRun: () => void;
  isSubmitting: boolean;
  isInitializing: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onReplayIntro: () => void;
}

const LABEL_BADGE_CLASSES: Record<UnderstandingLabel, string> = {
  "Demonstrated Understanding":
    "border-emerald-600/35 bg-emerald-600/10 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300",
  Developing:
    "border-amber-500/40 bg-amber-500/12 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300",
  "Getting Started":
    "border-[#D95D24]/35 bg-[#D95D24]/10 text-[#B44112] dark:border-[#FF6B2B]/40 dark:bg-[#FF6B2B]/15 dark:text-[#FF854D]",
};

function formatShortTimestamp(iso: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function SideNavBar({
  isDesktopExpanded,
  onToggleDesktop,
  isMobileOpen,
  onCloseMobile,
  activeView,
  onSelectView,
  history,
  onClearHistory,
  onStartNewRun,
  isSubmitting,
  isInitializing,
  soundEnabled,
  onToggleSound,
  onReplayIntro,
}: SideNavBarProps) {
  const [selectedRun, setSelectedRun] = useState<LocalRunRecord | null>(null);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  // Close drawer or modals cleanly with Escape
  useEffect(() => {
    if (!isMobileOpen && !selectedRun && !showAboutModal && !showSettingsModal)
      return;
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        if (selectedRun) setSelectedRun(null);
        else if (showSettingsModal) setShowSettingsModal(false);
        else if (showAboutModal) setShowAboutModal(false);
        else if (isMobileOpen) onCloseMobile();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    isMobileOpen,
    onCloseMobile,
    selectedRun,
    showAboutModal,
    showSettingsModal,
  ]);

  const renderSidebarInner = (expanded: boolean, isMobile: boolean) => (
    <div className="flex h-full flex-col">
      {/* Top Sidebar Toggle / Header */}
      <div
        className={`flex items-center border-b border-[#E4E0D5] px-3 py-3 dark:border-[#27272B] ${
          expanded ? "justify-between" : "justify-center"
        }`}
      >
        {expanded && (
          <span className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#5C584F] uppercase dark:text-[#9E9B93]">
            Workspace Nav
          </span>
        )}
        <button
          type="button"
          onClick={isMobile ? onCloseMobile : onToggleDesktop}
          aria-expanded={isMobile ? isMobileOpen : isDesktopExpanded}
          aria-label={
            isMobile
              ? "Close navigation drawer"
              : expanded
                ? "Collapse sidebar"
                : "Expand sidebar"
          }
          title={
            isMobile
              ? "Close menu"
              : expanded
                ? "Collapse sidebar"
                : "Expand sidebar"
          }
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E0D5] bg-[#FAF9F5] text-[#3E3B35] transition hover:bg-[#EFECE3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95D24] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#D1CFC7] dark:hover:bg-[#222226]"
        >
          {isMobile ? (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`h-4 w-4 transition-transform duration-200 motion-reduce:transition-none ${
                expanded ? "rotate-180" : ""
              }`}
            >
              <path d="m9 18 6-6-6-6" />
            </svg>
          )}
        </button>
      </div>

      {/* Primary Quick Action: New Run + View Switcher */}
      <div className="space-y-2 p-2.5">
        <button
          type="button"
          onClick={() => {
            onStartNewRun();
            onSelectView("tutor");
            if (isMobile) onCloseMobile();
          }}
          disabled={isSubmitting || isInitializing}
          aria-label="Start New Run"
          title="Start New Run"
          className={`flex w-full items-center rounded-xl bg-[#D95D24] font-semibold text-white shadow-xs transition hover:bg-[#C84B16] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95D24] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#FF6B2B] dark:text-[#0B0B0C] dark:hover:bg-[#FF854D] ${
            expanded ? "justify-start gap-2.5 px-3 py-2 text-xs" : "justify-center p-2.5"
          }`}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4 shrink-0"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          {expanded && <span>New Run</span>}
        </button>

        {/* Tutor vs Tools vs Code Lab (Optional Stretch) */}
        <nav aria-label="Workspace modes" className="space-y-1.5 pt-1">
          <button
            type="button"
            onClick={() => {
              onSelectView("tutor");
              if (isMobile) onCloseMobile();
            }}
            aria-current={activeView === "tutor" ? "page" : undefined}
            aria-label="Tutor"
            title="Tutor"
            className={`group flex w-full items-center rounded-xl border text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D94E2A] ${
              activeView === "tutor"
                ? "border-[#D94E2A]/35 bg-[#D94E2A]/12 text-[#9B3922] dark:border-[#F2613F]/40 dark:bg-[#F2613F]/15 dark:text-[#FDBA74]"
                : "border-transparent text-[#3E3B35] hover:bg-stone-900/5 dark:text-[#D1CFC7] dark:hover:bg-white/5"
            } ${expanded ? "justify-start gap-2.5 px-2.5 py-1.5" : "justify-center p-1.5"}`}
          >
            <MascotTile size="sm">
              <TutorHexMascot className="h-4 w-4" />
            </MascotTile>
            {expanded && <span>Tutor</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectView("tools");
              if (isMobile) onCloseMobile();
            }}
            aria-current={activeView === "tools" ? "page" : undefined}
            aria-label="Tools and Workbench"
            title="Tools — Scratchpad, Midpoint Calc, Concept Card & State"
            className={`group flex w-full items-center rounded-xl border text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D94E2A] ${
              activeView === "tools"
                ? "border-[#A78BFA]/45 bg-[#A78BFA]/12 text-[#5B21B6] dark:border-[#A78BFA]/40 dark:bg-[#A78BFA]/15 dark:text-[#DDD6FE]"
                : "border-transparent text-[#3E3B35] hover:bg-stone-900/5 dark:text-[#D1CFC7] dark:hover:bg-white/5"
            } ${expanded ? "justify-start gap-2.5 px-2.5 py-1.5" : "justify-center p-1.5"}`}
          >
            <MascotTile size="sm">
              <ToolsGhostMascot className="h-4 w-4" />
            </MascotTile>
            {expanded && <span>Tools</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectView("codelab");
              if (isMobile) onCloseMobile();
            }}
            aria-current={activeView === "codelab" ? "page" : undefined}
            aria-label="Code Lab (Optional)"
            title="Code Lab — Optional coding extension"
            className={`group flex w-full items-center rounded-xl border text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D94E2A] ${
              activeView === "codelab"
                ? "border-[#2DD4BF]/45 bg-[#2DD4BF]/12 text-[#0F766E] dark:border-[#2DD4BF]/40 dark:bg-[#2DD4BF]/15 dark:text-[#99F6E4]"
                : "border-transparent text-[#3E3B35] hover:bg-stone-900/5 dark:text-[#D1CFC7] dark:hover:bg-white/5"
            } ${expanded ? "justify-between px-2.5 py-1.5" : "justify-center p-1.5"}`}
          >
            <span className="flex items-center gap-2.5">
              <MascotTile size="sm">
                <CodeLabCubeMascot className="h-4 w-4" />
              </MascotTile>
              {expanded && <span>Code Lab</span>}
            </span>
            {expanded && (
              <span className="rounded bg-stone-900/5 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#5C584F] dark:bg-white/5 dark:text-[#9E9B93]">
                Stretch
              </span>
            )}
          </button>

          {expanded && (
            <p className="px-2 pt-0.5 text-[10px] leading-snug text-[#7A7467] dark:text-[#8A877F]">
              Optional coding extension — the core tutor is fully assessable via
              written explanation without code.
            </p>
          )}
        </nav>
      </div>

      {/* Run History (Local Only) */}
      <div className="flex min-h-0 flex-1 flex-col border-t border-[#E4E0D5] dark:border-[#27272B]">
        {expanded ? (
          <>
            <div className="flex items-center justify-between gap-2 px-3 pt-3 pb-2">
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#5C584F] uppercase dark:text-[#9E9B93]">
                  Run History
                </span>
                <span className="rounded bg-stone-900/5 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#3E3B35] dark:bg-white/5 dark:text-[#D1CFC7]">
                  {history.length}
                </span>
              </div>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="text-[11px] font-medium text-[#C84B16] hover:underline focus-visible:outline-2 focus-visible:outline-[#D95D24] dark:text-[#FF854D]"
                >
                  Clear History
                </button>
              )}
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto px-2.5 pb-3">
              {history.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E4E0D5] bg-[#FAF9F5] p-3 text-[11px] leading-relaxed text-[#7A7467] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#8A877F]">
                  Completed runs save locally in your browser here. Nothing is
                  stored on any server.
                </div>
              ) : (
                history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedRun(item)}
                    className="w-full rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] p-2.5 text-left transition hover:border-[#D95D24]/45 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#D95D24] dark:border-[#27272B] dark:bg-[#121214] dark:hover:border-[#FF6B2B]/50 dark:hover:bg-[#17171A]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] text-[#7A7467] dark:text-[#8A877F]">
                        {formatShortTimestamp(item.completedAt)}
                      </span>
                      <span className="font-mono text-[10px] font-semibold text-[#3E3B35] dark:text-[#D1CFC7]">
                        {formatDuration(item.elapsedSeconds)}
                      </span>
                    </div>
                    <div className="mt-1.5">
                      <span
                        className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          LABEL_BADGE_CLASSES[item.understandingLabel]
                        }`}
                      >
                        {item.understandingLabel}
                      </span>
                    </div>
                    <p className="mt-1.5 font-mono text-[10px] text-[#5C584F] dark:text-[#9E9B93]">
                      {item.turnsUsed}/3 turns · {item.hintsUsed}/2 hints
                    </p>
                  </button>
                ))
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2 pt-3">
            <button
              type="button"
              onClick={onToggleDesktop}
              aria-label={`Open Run History (${history.length} saved)`}
              title={`Run History (${history.length} saved locally)`}
              className="group relative flex items-center justify-center rounded-xl transition focus-visible:outline-2 focus-visible:outline-[#D94E2A]"
            >
              <MascotTile size="md">
                <HistoryOrbMascot className="h-4 w-4" />
              </MascotTile>
              {history.length > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D94E2A] px-1 font-mono text-[9px] font-bold text-white dark:bg-[#F2613F] dark:text-[#0C0C0C]">
                  {history.length}
                </span>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Bottom: Settings + About Bisect & Shortcuts */}
      <div className="space-y-2 border-t border-[#E4E0D5] p-2.5 dark:border-[#27272B]">
        {expanded ? (
          <div className="rounded-xl border border-stone-900/10 bg-white/60 p-2.5 dark:border-white/10 dark:bg-white/5">
            <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#5C584F] uppercase dark:text-[#9E9B93]">
              Settings
            </p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#181816] dark:text-[#F3F2EE]">
                  Sound Effects
                </p>
                <p className="text-[10px] text-[#7A7467] dark:text-[#8A877F]">
                  {soundEnabled ? "Click feedback on" : "Muted by default"}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={soundEnabled}
                aria-label="Toggle Sound Effects"
                onClick={onToggleSound}
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95D24] ${
                  soundEnabled
                    ? "border-[#D95D24] bg-[#D95D24] dark:border-[#FF6B2B] dark:bg-[#FF6B2B]"
                    : "border-[#D6D0C1] bg-[#E4E0D5] dark:border-[#34343B] dark:bg-[#27272B]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-2xs transition-transform dark:bg-[#0B0B0C] ${
                    soundEnabled ? "translate-x-4.5" : "translate-x-0.5"
                  }`}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onReplayIntro();
                if (isMobile) onCloseMobile();
              }}
              className="mt-2.5 flex w-full items-center justify-between rounded-lg border border-stone-900/10 bg-white/70 px-2.5 py-1.5 text-[11px] font-semibold text-[#3E3B35] transition hover:bg-white focus-visible:outline-2 focus-visible:outline-[#D94E2A] dark:border-white/10 dark:bg-white/5 dark:text-[#D1CFC7] dark:hover:bg-white/10"
            >
              <span>Replay Intro</span>
              <span aria-hidden="true" className="font-mono text-[10px]">
                ↗
              </span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowSettingsModal(true)}
            aria-label="Settings"
            title="Settings (Sound Effects)"
            className="flex w-full items-center justify-center rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] p-2.5 text-xs font-semibold text-[#3E3B35] transition hover:bg-[#EFECE3] focus-visible:outline-2 focus-visible:outline-[#D95D24] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#D1CFC7] dark:hover:bg-[#222226]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4 text-[#5C584F] dark:text-[#C5C2B8]"
            >
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.4 1.11H21a2 2 0 0 1 0 4h-.09c-.66.09-1.22.52-1.51 1.11z" />
            </svg>
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowAboutModal(true)}
          aria-label="About Bisect"
          title="About Bisect & Rules"
          className={`group flex w-full items-center rounded-xl border border-stone-900/10 bg-white/60 text-xs font-semibold text-[#3E3B35] transition hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-[#D94E2A] dark:border-white/10 dark:bg-white/5 dark:text-[#D1CFC7] dark:hover:bg-white/10 ${
            expanded ? "justify-start gap-2.5 px-2.5 py-1.5" : "justify-center p-1.5"
          }`}
        >
          <MascotTile size="sm">
            <HistoryOrbMascot className="h-4 w-4" />
          </MascotTile>
          {expanded && <span>About Bisect</span>}
        </button>

        {expanded && (
          <div className="mt-2.5 rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] p-2.5 text-[11px] leading-relaxed text-[#5C584F] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#9E9B93]">
            <p className="font-semibold text-[#181816] dark:text-[#F3F2EE]">
              Shortcuts &amp; Tips
            </p>
            <p className="mt-1">
              <kbd className="rounded border border-[#E4E0D5] bg-white px-1 py-0.5 font-mono text-[10px] text-[#3E3B35] dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#D1CFC7]">
                ⌘/Ctrl + Enter
              </kbd>{" "}
              to submit reasoning.
            </p>
            <p className="mt-1">
              Every submission (even empty) uses 1 of 3 turns.
            </p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Rail / Expanded Sidebar */}
      <aside
        aria-label="Bisect Side Navigation"
        className={`bisect-glass hidden shrink-0 border-r border-stone-900/10 transition-[width] duration-200 ease-out motion-reduce:transition-none lg:sticky lg:top-0 lg:block lg:h-dvh dark:border-white/10 ${
          isDesktopExpanded ? "w-[260px]" : "w-[64px]"
        }`}
      >
        {renderSidebarInner(isDesktopExpanded, false)}
      </aside>

      {/* Mobile / Tablet Slide-Over Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            aria-hidden="true"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
          />
          <aside
            aria-label="Mobile Navigation Drawer"
            className="animate-bisect-in fixed inset-y-0 left-0 z-50 w-[270px] border-r border-[#E4E0D5] bg-white shadow-xl dark:border-[#27272B] dark:bg-[#17171A]"
          >
            {renderSidebarInner(true, true)}
          </aside>
        </div>
      )}

      {/* Past Run Read-Only Summary Modal */}
      {selectedRun && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Past Run Summary"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            aria-hidden="true"
            onClick={() => setSelectedRun(null)}
            className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
          />
          <div className="animate-bisect-in relative z-10 w-full max-w-lg rounded-2xl border border-[#E4E0D5] bg-white p-5 shadow-xl dark:border-[#27272B] dark:bg-[#17171A]">
            <div className="flex items-start justify-between gap-3 border-b border-[#E4E0D5] pb-3 dark:border-[#27272B]">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-[#7A7467] uppercase dark:text-[#8A877F]">
                  Saved Local Run · {formatShortTimestamp(selectedRun.completedAt)}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${
                      LABEL_BADGE_CLASSES[selectedRun.understandingLabel]
                    }`}
                  >
                    {selectedRun.understandingLabel}
                  </span>
                  <span className="font-mono text-xs text-[#5C584F] dark:text-[#9E9B93]">
                    {selectedRun.turnsUsed}/3 turns · {selectedRun.hintsUsed}/2
                    hints · {formatDuration(selectedRun.elapsedSeconds)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRun(null)}
                aria-label="Close saved run summary"
                className="rounded-lg border border-[#E4E0D5] bg-[#FAF9F5] px-2.5 py-1 text-xs font-medium text-[#5C584F] hover:text-[#181816] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#9E9B93] dark:hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] p-3.5 dark:border-[#27272B] dark:bg-[#121214]">
                <p className="text-[11px] font-semibold tracking-wide text-[#5C584F] uppercase dark:text-[#9E9B93]">
                  Understanding Evidence
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#181816] dark:text-[#F3F2EE]">
                  {selectedRun.labelExplanation}
                </p>
              </div>
              <div className="rounded-xl border border-[#D95D24]/30 bg-[#D95D24]/8 p-3.5 dark:border-[#FF6B2B]/35 dark:bg-[#FF6B2B]/10">
                <p className="text-[11px] font-semibold tracking-wide text-[#B44112] uppercase dark:text-[#FF854D]">
                  Personalised Next Step
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#181816] dark:text-[#F3F2EE]">
                  {selectedRun.nextStepRecommendation}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal (accessible when desktop rail is collapsed) */}
      {showSettingsModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Bisect Settings"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            aria-hidden="true"
            onClick={() => setShowSettingsModal(false)}
            className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
          />
          <div className="animate-bisect-in relative z-10 w-full max-w-sm rounded-2xl border border-[#E4E0D5] bg-white p-5 shadow-xl dark:border-[#27272B] dark:bg-[#17171A]">
            <div className="flex items-start justify-between gap-3 border-b border-[#E4E0D5] pb-3 dark:border-[#27272B]">
              <div>
                <h2 className="text-base font-bold text-[#181816] dark:text-white">
                  Settings
                </h2>
                <p className="text-xs text-[#5C584F] dark:text-[#9E9B93]">
                  Local browser preferences
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                aria-label="Close Settings modal"
                className="rounded-lg border border-[#E4E0D5] bg-[#FAF9F5] px-2.5 py-1 text-xs font-medium text-[#5C584F] hover:text-[#181816] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#9E9B93] dark:hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] p-3.5 dark:border-[#27272B] dark:bg-[#121214]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#181816] dark:text-[#F3F2EE]">
                    Sound Effects
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#5C584F] dark:text-[#9E9B93]">
                    Subtle Web Audio feedback for buttons and steps (muted by
                    default).
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={soundEnabled}
                  aria-label="Toggle Sound Effects"
                  onClick={onToggleSound}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95D24] ${
                    soundEnabled
                      ? "border-[#D95D24] bg-[#D95D24] dark:border-[#FF6B2B] dark:bg-[#FF6B2B]"
                      : "border-[#D6D0C1] bg-[#E4E0D5] dark:border-[#34343B] dark:bg-[#27272B]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block h-4 w-4 rounded-full bg-white shadow-2xs transition-transform dark:bg-[#0B0B0C] ${
                      soundEnabled ? "translate-x-5.5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowSettingsModal(false);
                onReplayIntro();
              }}
              className="mt-3 flex w-full items-center justify-between rounded-xl border border-stone-900/10 bg-[#FAF8F4] px-3.5 py-2.5 text-xs font-semibold text-[#181816] transition hover:bg-[#EFECE3] focus-visible:outline-2 focus-visible:outline-[#D94E2A] dark:border-white/10 dark:bg-[#121214] dark:text-[#F3F2EE] dark:hover:bg-[#222226]"
            >
              <span>Replay Intro Landing</span>
              <span aria-hidden="true" className="font-mono text-[11px]">
                ↗
              </span>
            </button>
          </div>
        </div>
      )}

      {/* About Bisect Modal */}
      {showAboutModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="About Bisect"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            aria-hidden="true"
            onClick={() => setShowAboutModal(false)}
            className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
          />
          <div className="animate-bisect-in relative z-10 w-full max-w-lg rounded-2xl border border-[#E4E0D5] bg-white p-5 shadow-xl dark:border-[#27272B] dark:bg-[#17171A]">
            <div className="flex items-start justify-between gap-3 border-b border-[#E4E0D5] pb-3 dark:border-[#27272B]">
              <div>
                <h2 className="text-base font-bold text-[#181816] dark:text-white">
                  Bisect — Teach, Don&apos;t Tell.
                </h2>
                <p className="text-xs text-[#5C584F] dark:text-[#9E9B93]">
                  AI-powered Binary Search Learning Companion
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAboutModal(false)}
                aria-label="Close About Bisect modal"
                className="rounded-lg border border-[#E4E0D5] bg-[#FAF9F5] px-2.5 py-1 text-xs font-medium text-[#5C584F] hover:text-[#181816] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#9E9B93] dark:hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs leading-relaxed text-[#3E3B35] dark:text-[#D1CFC7]">
              <div className="rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] p-3.5 dark:border-[#27272B] dark:bg-[#121214]">
                <p className="font-semibold text-[#181816] dark:text-[#F3F2EE]">
                  Socratic Method
                </p>
                <p className="mt-1">
                  Instead of giving away the answer immediately, Bisect asks you
                  to trace Binary Search on{" "}
                  <code className="font-mono">
                    [3, 8, 12, 17, 23, 31, 38, 42, 56]
                  </code>{" "}
                  for target <code className="font-mono">31</code> and evaluates
                  your reasoning—not keywords.
                </p>
              </div>

              <div className="rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] p-3.5 dark:border-[#27272B] dark:bg-[#121214]">
                <p className="font-semibold text-[#181816] dark:text-[#F3F2EE]">
                  Strict Server-Enforced Rules
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4">
                  <li>Maximum 3 learner turns per run.</li>
                  <li>Maximum 2 progressive hints per run.</li>
                  <li>
                    Maximum 1 neutral clarification (using it in Turn 1 caps
                    remaining hints at 1).
                  </li>
                  <li>
                    Partial, empty, off-topic, and prompt-injection attempts
                    consume a turn without unlocking the solution early.
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-emerald-600/30 bg-emerald-600/8 p-3.5 text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-500/10 dark:text-emerald-200">
                <p className="font-semibold">Zero-Server-Tracking Privacy</p>
                <p className="mt-1">
                  Gemini API keys stay strictly server-side. No student or user
                  data is stored on the server—Run History, drafts, and
                  scratchpad notes live strictly in your browser.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
