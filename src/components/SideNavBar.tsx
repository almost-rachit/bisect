"use client";

import { useEffect, useState } from "react";
import { formatDuration, type LocalRunRecord } from "@/types/history";
import type { UnderstandingLabel } from "@/types/tutor";

interface SideNavBarProps {
  isDesktopExpanded: boolean;
  onToggleDesktop: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  history: readonly LocalRunRecord[];
  onClearHistory: () => void;
  onStartNewRun: () => void;
  isSubmitting: boolean;
  isInitializing: boolean;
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
  history,
  onClearHistory,
  onStartNewRun,
  isSubmitting,
  isInitializing,
}: SideNavBarProps) {
  const [selectedRun, setSelectedRun] = useState<LocalRunRecord | null>(null);
  const [showAboutModal, setShowAboutModal] = useState(false);

  // Close drawer or modals cleanly with Escape
  useEffect(() => {
    if (!isMobileOpen && !selectedRun && !showAboutModal) return;
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        if (selectedRun) setSelectedRun(null);
        else if (showAboutModal) setShowAboutModal(false);
        else if (isMobileOpen) onCloseMobile();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileOpen, onCloseMobile, selectedRun, showAboutModal]);

  const renderSidebarInner = (expanded: boolean, isMobile: boolean) => (
    <div className="flex h-full flex-col">
      {/* Top Sidebar Toggle / Header */}
      <div
        className={`flex items-center border-b border-[#E4E0D5] px-3 py-3 dark:border-[#27272B] ${
          expanded ? "justify-between" : "justify-center"
        }`}
      >
        {expanded && (
          <span className="text-[11px] font-semibold tracking-wider text-[#5C584F] uppercase dark:text-[#9E9B93]">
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

      {/* Primary Quick Action: New Run */}
      <div className="p-2.5">
        <button
          type="button"
          onClick={() => {
            onStartNewRun();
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
      </div>

      {/* Run History (Local Only) */}
      <div className="flex min-h-0 flex-1 flex-col border-t border-[#E4E0D5] dark:border-[#27272B]">
        {expanded ? (
          <>
            <div className="flex items-center justify-between gap-2 px-3 pt-3 pb-2">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-semibold tracking-wider text-[#5C584F] uppercase dark:text-[#9E9B93]">
                  Run History
                </span>
                <span className="rounded bg-[#F4F2EC] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#3E3B35] dark:bg-[#121214] dark:text-[#D1CFC7]">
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
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] text-[#3E3B35] transition hover:bg-[#EFECE3] focus-visible:outline-2 focus-visible:outline-[#D95D24] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#D1CFC7] dark:hover:bg-[#222226]"
            >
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
                <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                <path d="M3 3v5h5" />
                <path d="M12 7v5l4 2" />
              </svg>
              {history.length > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D95D24] px-1 font-mono text-[9px] font-bold text-white dark:bg-[#FF6B2B] dark:text-[#0B0B0C]">
                  {history.length}
                </span>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Bottom: About Bisect & Shortcuts */}
      <div className="border-t border-[#E4E0D5] p-2.5 dark:border-[#27272B]">
        <button
          type="button"
          onClick={() => setShowAboutModal(true)}
          aria-label="About Bisect"
          title="About Bisect & Rules"
          className={`flex w-full items-center rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] text-xs font-semibold text-[#3E3B35] transition hover:bg-[#EFECE3] focus-visible:outline-2 focus-visible:outline-[#D95D24] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#D1CFC7] dark:hover:bg-[#222226] ${
            expanded ? "justify-start gap-2.5 px-3 py-2" : "justify-center p-2.5"
          }`}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4 shrink-0 text-[#C84B16] dark:text-[#FF854D]"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 16v-4M12 8h.01" />
          </svg>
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
        className={`hidden shrink-0 border-r border-[#E4E0D5] bg-white transition-[width] duration-200 ease-out motion-reduce:transition-none lg:sticky lg:top-0 lg:block lg:h-dvh dark:border-[#27272B] dark:bg-[#17171A] ${
          isDesktopExpanded ? "w-[260px]" : "w-[60px]"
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
