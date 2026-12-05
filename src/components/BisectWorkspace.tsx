"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { BinarySearchVisualizer } from "@/components/BinarySearchVisualizer";
import { RunSummaryCard } from "@/components/RunSummaryCard";
import { SideNavBar } from "@/components/SideNavBar";
import { StateDebuggerPanel } from "@/components/StateDebuggerPanel";
import { TutorTranscript } from "@/components/TutorTranscript";
import { WorkbenchPane } from "@/components/WorkbenchPane";
import { BINARY_SEARCH_CONCEPT_CARD } from "@/lib/tutor/concept-card";
import {
  isSoundEnabled,
  playCompletionChime,
  playPointerClick,
  setSoundEnabled,
  SOUND_CHANGE_EVENT,
} from "@/lib/sound";
import { formatDuration, type LocalRunRecord } from "@/types/history";
import {
  MAX_HINTS,
  MAX_TURNS,
  type TutorActionRequest,
  type TutorApiResponse,
  type TutorRunState,
} from "@/types/tutor";

const MAX_MESSAGE_LENGTH = 2000;
const DRAFT_STORAGE_KEY = "bisect:unsent-draft";
const NOTES_STORAGE_KEY = "bisect:scratchpad";
const THEME_STORAGE_KEY = "bisect:theme";
const THEME_CHANGE_EVENT = "bisect-theme-change";
const HISTORY_STORAGE_KEY = "bisect:run-history";
const HISTORY_CHANGE_EVENT = "bisect-history-change";
const EMPTY_HISTORY: LocalRunRecord[] = [];
let cachedHistoryRaw: string | null = null;
let cachedHistoryParsed: LocalRunRecord[] = EMPTY_HISTORY;

function subscribeHistory(callback: () => void): () => void {
  window.addEventListener(HISTORY_CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(HISTORY_CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getHistorySnapshot(): LocalRunRecord[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (raw === cachedHistoryRaw) {
      return cachedHistoryParsed;
    }
    cachedHistoryRaw = raw;
    if (!raw) {
      cachedHistoryParsed = EMPTY_HISTORY;
      return cachedHistoryParsed;
    }
    const parsed = JSON.parse(raw) as unknown;
    cachedHistoryParsed = Array.isArray(parsed)
      ? (parsed as LocalRunRecord[])
      : EMPTY_HISTORY;
    return cachedHistoryParsed;
  } catch {
    return EMPTY_HISTORY;
  }
}

function getHistoryServerSnapshot(): LocalRunRecord[] {
  return EMPTY_HISTORY;
}

function appendLocalHistory(record: LocalRunRecord): void {
  try {
    const current = getHistorySnapshot();
    const updated = [record, ...current].slice(0, 25);
    const serialized = JSON.stringify(updated);
    window.localStorage.setItem(HISTORY_STORAGE_KEY, serialized);
    cachedHistoryRaw = serialized;
    cachedHistoryParsed = updated;
    window.dispatchEvent(new Event(HISTORY_CHANGE_EVENT));
  } catch {
    // Ignore storage access issues
  }
}

function clearLocalHistory(): void {
  try {
    window.localStorage.removeItem(HISTORY_STORAGE_KEY);
    cachedHistoryRaw = null;
    cachedHistoryParsed = EMPTY_HISTORY;
    window.dispatchEvent(new Event(HISTORY_CHANGE_EVENT));
  } catch {
    // Ignore storage access issues
  }
}

const REQUIRED_CHECKLIST = [
  "Initial low (0) and high (8) boundaries",
  "mid = floor((low + high) / 2) and arr[mid] per iteration",
  "How low or high updates & why half the array is discarded",
  "Final index found and middle elements inspected",
  "Termination rule (arr[mid] === target or low > high)",
] as const;

function subscribeTheme(callback: () => void): () => void {
  window.addEventListener(THEME_CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getThemeSnapshot(): boolean {
  return document.documentElement.classList.contains("dark");
}

function getThemeServerSnapshot(): boolean {
  return false;
}

function subscribeSound(callback: () => void): () => void {
  window.addEventListener(SOUND_CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(SOUND_CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getSoundServerSnapshot(): boolean {
  return false;
}

export function BisectWorkspace() {
  const [runState, setRunState] = useState<TutorRunState | null>(null);
  const [lastMeta, setLastMeta] = useState<TutorApiResponse["meta"] | null>(
    null,
  );
  const [draft, setDraft] = useState("");
  const [notes, setNotes] = useState("");
  const [showChecklist, setShowChecklist] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isTimerPaused, setIsTimerPaused] = useState(false);

  const isDark = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot,
  );
  const runHistory = useSyncExternalStore(
    subscribeHistory,
    getHistorySnapshot,
    getHistoryServerSnapshot,
  );
  const soundEnabled = useSyncExternalStore(
    subscribeSound,
    isSoundEnabled,
    getSoundServerSnapshot,
  );

  const submittingRef = useRef(false);
  const savedRunIdsRef = useRef<Set<string>>(new Set());
  const elapsedSecondsRef = useRef(0);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    elapsedSecondsRef.current = elapsedSeconds;
  }, [elapsedSeconds]);

  const isTimerActive = Boolean(
    runState &&
      runState.status === "active" &&
      !runState.outcome?.workedSolutionRevealed &&
      !isTimerPaused,
  );

  useEffect(() => {
    if (!isTimerActive) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isTimerActive]);

  const toggleTheme = useCallback(() => {
    const nextDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      window.localStorage.setItem(
        THEME_STORAGE_KEY,
        nextDark ? "dark" : "light",
      );
    } catch {
      // Ignore storage access issues
    }
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }, []);

  const toggleSound = useCallback(() => {
    const next = !isSoundEnabled();
    setSoundEnabled(next);
    if (next) {
      playPointerClick(true);
    }
  }, []);

  const updateDraft = useCallback((value: string) => {
    setDraft(value);
    try {
      if (value) {
        window.sessionStorage.setItem(DRAFT_STORAGE_KEY, value);
      } else {
        window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      }
    } catch {
      // Ignore storage access issues
    }
  }, []);

  const updateNotes = useCallback((value: string) => {
    setNotes(value);
    try {
      if (value) {
        window.sessionStorage.setItem(NOTES_STORAGE_KEY, value);
      } else {
        window.sessionStorage.removeItem(NOTES_STORAGE_KEY);
      }
    } catch {
      // Ignore storage access issues
    }
  }, []);

  const initializeRun = useCallback(async () => {
    setIsInitializing(true);
    setErrorMessage(null);
    setFallbackNotice(null);

    try {
      const response = await fetch("/api/tutor", {
        method: "GET",
        cache: "no-store",
      });
      const data = (await response.json()) as TutorApiResponse;
      if (!response.ok || !data.ok || !data.state) {
        throw new Error(data.error ?? "Failed to initialize Bisect session.");
      }
      setRunState(data.state);
      setLastMeta(data.meta ?? null);
      setElapsedSeconds(0);
      setIsTimerPaused(false);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Unable to connect to the Bisect tutor server.",
      );
    } finally {
      setIsInitializing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch("/api/tutor", {
          method: "GET",
          cache: "no-store",
        });
        const data = (await response.json()) as TutorApiResponse;
        if (!active) return;
        if (!response.ok || !data.ok || !data.state) {
          setErrorMessage(
            data.error ?? "Failed to initialize Bisect session.",
          );
        } else {
          setRunState(data.state);
          setLastMeta(data.meta ?? null);
          try {
            const savedDraft = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
            if (savedDraft) setDraft(savedDraft);
            const savedNotes = window.sessionStorage.getItem(NOTES_STORAGE_KEY);
            if (savedNotes) setNotes(savedNotes);
          } catch {
            // Ignore storage access issues in restricted contexts
          }
        }
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Unable to connect to the Bisect tutor server.",
        );
      } finally {
        if (active) {
          setIsInitializing(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!runState) return;
    if (
      runState.status === "completed" ||
      runState.outcome?.workedSolutionRevealed
    ) {
      return;
    }
    if (runState.messages.length <= 1) return;
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [
    runState?.messages.length,
    runState?.status,
    runState?.outcome?.workedSolutionRevealed,
    runState,
  ]);

  const sendTutorAction = useCallback(
    async (
      payload: TutorActionRequest,
      options?: {
        clearDraftOnSuccess?: boolean;
        clearNotesOnSuccess?: boolean;
        focusInputOnSuccess?: boolean;
      },
    ) => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      setIsSubmitting(true);
      setErrorMessage(null);

      try {
        const response = await fetch("/api/tutor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const data = (await response.json()) as TutorApiResponse;

        if (!response.ok || !data.ok || !data.state) {
          if (data.state) {
            setRunState(data.state);
          }
          setErrorMessage(
            data.error ?? "Unable to process request. Please try again.",
          );
          return;
        }

        setRunState(data.state);
        setLastMeta(data.meta ?? null);

        if (
          data.state.status === "completed" ||
          data.state.outcome?.workedSolutionRevealed
        ) {
          playCompletionChime();
        }

        if (
          data.state.status === "completed" &&
          data.state.outcome &&
          !savedRunIdsRef.current.has(data.state.runId)
        ) {
          savedRunIdsRef.current.add(data.state.runId);
          appendLocalHistory({
            id: `hist_${data.state.runId}`,
            completedAt: new Date().toISOString(),
            understandingLabel: data.state.outcome.understandingLabel,
            turnsUsed: data.state.turnsUsed,
            hintsUsed: data.state.hintsUsed,
            elapsedSeconds: elapsedSecondsRef.current,
            completionReason: data.state.outcome.completionReason,
            labelExplanation: data.state.outcome.labelExplanation,
            nextStepRecommendation: data.state.outcome.nextStepRecommendation,
          });
        }

        if (payload.action === "reset") {
          setElapsedSeconds(0);
          setIsTimerPaused(false);
        }

        if (data.meta?.usedFallback) {
          setFallbackNotice(
            "Gemini was temporarily unavailable for that turn, so grounded offline fallback guidance was used.",
          );
        } else if (payload.action === "reset") {
          setFallbackNotice(null);
        }

        if (options?.clearDraftOnSuccess) {
          updateDraft("");
        }
        if (options?.clearNotesOnSuccess) {
          updateNotes("");
        }
        if (options?.focusInputOnSuccess) {
          requestAnimationFrame(() => textareaRef.current?.focus());
        }
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Network error while contacting the Bisect tutor server.",
        );
      } finally {
        submittingRef.current = false;
        setIsSubmitting(false);
      }
    },
    [updateDraft, updateNotes],
  );

  const handleAttemptSubmit = (event?: FormEvent) => {
    event?.preventDefault();
    if (!runState || runState.status !== "active" || isSubmitting) return;
    void sendTutorAction(
      {
        action: "attempt",
        message: draft,
        state: runState,
      },
      { clearDraftOnSuccess: true },
    );
  };

  const handleTextareaKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      handleAttemptSubmit();
    }
  };

  const handleShowSolution = () => {
    if (!runState || runState.status !== "active" || isSubmitting) return;
    void sendTutorAction({
      action: "show_solution",
      state: runState,
    });
  };

  const handleStartNewRun = () => {
    if (isSubmitting) return;
    setShowChecklist(false);
    void sendTutorAction(
      { action: "reset" },
      {
        clearDraftOnSuccess: true,
        clearNotesOnSuccess: true,
        focusInputOnSuccess: true,
      },
    );
  };

  const handleInsertNotesIntoAnswer = useCallback(
    (scratchText: string) => {
      const trimmed = scratchText.trim();
      if (!trimmed || !runState || runState.status !== "active" || isSubmitting) {
        return;
      }
      const nextDraft = draft.trim()
        ? `${draft.trimEnd()}\n\n${trimmed}`
        : trimmed;
      updateDraft(nextDraft.slice(0, MAX_MESSAGE_LENGTH));
      requestAnimationFrame(() => textareaRef.current?.focus());
    },
    [draft, isSubmitting, runState, updateDraft],
  );

  const turnsUsed = runState?.turnsUsed ?? 0;
  const hintsUsed = runState?.hintsUsed ?? 0;
  const isCompleted = runState?.status === "completed";
  const isVisualizerUnlocked = Boolean(
    isCompleted || runState?.outcome?.workedSolutionRevealed,
  );

  return (
    <div className="flex min-h-dvh overflow-x-clip bg-[#FAF9F5] text-[#181816] dark:bg-[#0B0B0C] dark:text-[#F3F2EE]">
      <SideNavBar
        isDesktopExpanded={isSidebarExpanded}
        onToggleDesktop={() => setIsSidebarExpanded((prev) => !prev)}
        isMobileOpen={isMobileNavOpen}
        onCloseMobile={() => setIsMobileNavOpen(false)}
        history={runHistory}
        onClearHistory={clearLocalHistory}
        onStartNewRun={handleStartNewRun}
        isSubmitting={isSubmitting}
        isInitializing={isInitializing}
      />

      <div className="flex min-w-0 flex-1 flex-col">
      {/* Sticky Top Header + Pinned Problem Command Bar (sticky on desktop, natural flow on narrow mobile) */}
      <div className="z-30 border-b border-[#E4E0D5] bg-[#FAF9F5]/95 backdrop-blur-md lg:sticky lg:top-0 dark:border-[#27272B] dark:bg-[#0B0B0C]/95">
        {/* Top Brand & Telemetry Bar */}
        <header className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
          {/* Brand + Mobile Nav Trigger */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setIsMobileNavOpen(true)}
              aria-expanded={isMobileNavOpen}
              aria-label="Open navigation menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#E4E0D5] bg-white text-[#3E3B35] transition hover:bg-[#F4F2EC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95D24] lg:hidden dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#D1CFC7] dark:hover:bg-[#222226]"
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
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#D95D24] text-white shadow-xs dark:bg-[#FF6B2B] dark:text-[#0B0B0C]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-4 w-4"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 7h6M14 7h6M12 3v18M7 15l5 5 5-5" />
              </svg>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-base font-bold tracking-tight text-[#181816] dark:text-white">
                  Bisect
                </span>
                <span className="text-xs font-medium text-[#C84B16] dark:text-[#FF854D]">
                  Teach, Don&apos;t Tell.
                </span>
              </div>
              <p className="text-[11px] text-[#5C584F] dark:text-[#9E9B93]">
                Binary Search Computational Workbench
              </p>
            </div>
          </div>

          {/* Live Run Telemetry + Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Turn Progress */}
            <div className="flex items-center gap-2 rounded-xl border border-[#E4E0D5] bg-white px-2.5 py-1.5 dark:border-[#27272B] dark:bg-[#17171A]">
              <span className="font-mono text-xs font-semibold text-[#181816] dark:text-[#F3F2EE]">
                Turn {turnsUsed} / {MAX_TURNS}
              </span>
              <div className="flex items-center gap-1" aria-hidden="true">
                {[1, 2, 3].map((step) => (
                  <span
                    key={step}
                    className={`h-1.5 w-3.5 rounded-full transition-colors ${
                      step <= turnsUsed
                        ? "bg-[#D95D24] dark:bg-[#FF6B2B]"
                        : "bg-[#E4E0D5] dark:bg-[#27272B]"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Hints Used */}
            <div className="rounded-xl border border-[#E4E0D5] bg-white px-2.5 py-1.5 font-mono text-xs font-medium text-[#5C584F] dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#C5C2B8]">
              Hints {hintsUsed} / {MAX_HINTS}
            </div>

            {/* Live Run Timer */}
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E0D5] bg-white px-2.5 py-1 dark:border-[#27272B] dark:bg-[#17171A]">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3.5 w-3.5 text-[#C84B16] dark:text-[#FF854D]"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
              <span
                aria-label="Run elapsed time"
                className="font-mono text-xs font-semibold tabular-nums text-[#181816] dark:text-[#F3F2EE]"
              >
                {formatDuration(elapsedSeconds)}
              </span>
              {!isCompleted && !isVisualizerUnlocked && (
                <button
                  type="button"
                  onClick={() => setIsTimerPaused((prev) => !prev)}
                  aria-label={
                    isTimerPaused ? "Resume run timer" : "Pause run timer"
                  }
                  title={
                    isTimerPaused ? "Resume run timer" : "Pause run timer"
                  }
                  className="ml-0.5 rounded-md border border-[#E4E0D5] bg-[#FAF9F5] px-1.5 py-0.5 text-[10px] font-semibold text-[#5C584F] transition hover:text-[#181816] focus-visible:outline-2 focus-visible:outline-[#D95D24] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#9E9B93] dark:hover:text-white"
                >
                  {isTimerPaused ? "Resume" : "Pause"}
                </button>
              )}
            </div>

            {/* Status Pill */}
            <div
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                isCompleted
                  ? "border-[#D95D24]/30 bg-[#D95D24]/10 text-[#B44112] dark:border-[#FF6B2B]/35 dark:bg-[#FF6B2B]/15 dark:text-[#FF854D]"
                  : "border-emerald-600/30 bg-emerald-600/10 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300"
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  isCompleted
                    ? "bg-[#D95D24] dark:bg-[#FF6B2B]"
                    : "bg-emerald-600 dark:bg-emerald-400"
                }`}
              />
              {isCompleted ? "Completed" : "Active"}
            </div>

            {runState && runState.status === "active" && (
              <button
                type="button"
                onClick={handleShowSolution}
                disabled={isSubmitting}
                className="hidden rounded-xl border border-[#E4E0D5] bg-white px-3 py-1.5 text-xs font-semibold text-[#3E3B35] transition hover:bg-[#F4F2EC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95D24] disabled:cursor-not-allowed disabled:opacity-50 sm:inline-flex dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#D1CFC7] dark:hover:bg-[#222226]"
              >
                Show Solution
              </button>
            )}

            {/* Sound Feedback Toggle (Muted by default) */}
            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? "Mute sound effects" : "Enable sound effects"}
              title={soundEnabled ? "Sound On (click to mute)" : "Sound Off (click to enable)"}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E0D5] bg-white px-2.5 py-1.5 text-xs font-medium text-[#3E3B35] transition hover:bg-[#F4F2EC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95D24] dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#D1CFC7] dark:hover:bg-[#222226]"
            >
              {soundEnabled ? (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5 text-[#C84B16] dark:text-[#FF854D]"
                >
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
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
                  className="h-3.5 w-3.5 text-[#7A7467] dark:text-[#8A877F]"
                >
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <line x1="22" x2="16" y1="9" y2="15" />
                  <line x1="16" x2="22" y1="9" y2="15" />
                </svg>
              )}
              <span className="hidden xl:inline">
                {soundEnabled ? "Sound On" : "Muted"}
              </span>
            </button>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                isDark ? "Switch to light mode" : "Switch to dark mode"
              }
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E0D5] bg-white px-2.5 py-1.5 text-xs font-medium text-[#3E3B35] transition hover:bg-[#F4F2EC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95D24] dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#D1CFC7] dark:hover:bg-[#222226]"
            >
              {isDark ? (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5 text-amber-400"
                >
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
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
                  className="h-3.5 w-3.5 text-[#5C584F]"
                >
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                </svg>
              )}
              <span className="hidden sm:inline">
                {isDark ? "Light" : "Dark"}
              </span>
            </button>

            {/* Start New Run */}
            <button
              type="button"
              onClick={handleStartNewRun}
              disabled={isSubmitting || isInitializing}
              className="inline-flex items-center rounded-xl bg-[#181816] px-3 py-1.5 text-xs font-semibold text-[#FAF9F5] transition hover:bg-[#2F2E2A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95D24] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#F3F2EE] dark:text-[#0B0B0C] dark:hover:bg-white"
            >
              Start New Run
            </button>
          </div>
        </header>

        {/* Pinned Problem & Array Command Bar */}
        <div className="border-t border-[#E4E0D5]/80 bg-[#F4F2EC]/85 dark:border-[#27272B]/90 dark:bg-[#121214]/90">
          <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2.5 px-4 py-2 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#D95D24] px-2 py-0.5 font-mono text-[11px] font-bold text-white dark:bg-[#FF6B2B] dark:text-[#0B0B0C]">
                Find target = {BINARY_SEARCH_CONCEPT_CARD.target}
              </span>

              <div
                aria-label="Pinned sorted array with indices"
                className="flex flex-wrap items-center gap-1"
              >
                {BINARY_SEARCH_CONCEPT_CARD.array.map((val, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-baseline gap-1 rounded-md border border-[#E4E0D5] bg-white px-1.5 py-0.5 font-mono text-[11px] dark:border-[#27272B] dark:bg-[#17171A]"
                  >
                    <span className="text-[9px] text-[#7A7467] dark:text-[#8A877F]">
                      {idx}:
                    </span>
                    <span className="font-semibold text-[#181816] dark:text-[#F3F2EE]">
                      {val}
                    </span>
                  </span>
                ))}
              </div>
            </div>

            {/* Compact 5-Point Reasoning Checklist Popover Trigger */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowChecklist((prev) => !prev)}
                aria-expanded={showChecklist}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E0D5] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#3E3B35] transition hover:bg-[#FAF9F5] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#D95D24] dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#D1CFC7] dark:hover:bg-[#1E1E22]"
              >
                <span>Reasoning Checklist (5)</span>
                <span aria-hidden="true" className="font-mono text-[10px]">
                  {showChecklist ? "▲" : "▼"}
                </span>
              </button>

              {showChecklist && (
                <div className="animate-bisect-in absolute left-0 z-40 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-[#E4E0D5] bg-white p-4 shadow-lg sm:right-0 sm:left-auto dark:border-[#27272B] dark:bg-[#17171A]">
                  <div className="flex items-center justify-between border-b border-[#E4E0D5] pb-2 dark:border-[#27272B]">
                    <p className="text-[11px] font-semibold tracking-wider text-[#C84B16] uppercase dark:text-[#FF854D]">
                      5 Checkpoints to Cover
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowChecklist(false)}
                      className="text-xs font-medium text-[#7A7467] hover:text-[#181816] dark:text-[#8A877F] dark:hover:text-white"
                    >
                      Close
                    </button>
                  </div>
                  <ul className="mt-2.5 space-y-2">
                    {REQUIRED_CHECKLIST.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 text-xs leading-snug text-[#3E3B35] dark:text-[#D1CFC7]"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D95D24] dark:bg-[#FF6B2B]"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Pane Split Workbench */}
      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
        <div className="grid items-start gap-5 lg:grid-cols-12 xl:gap-6">
          {/* Left / Primary Pane (58-60%): Visualizer + Dialogue + Sticky Composer / Summary */}
          <div className="min-w-0 space-y-4 lg:col-span-7">
            {/* Animated Boundary & Range Visualizer */}
            <BinarySearchVisualizer
              key={runState?.runId ?? "initial"}
              isUnlocked={isVisualizerUnlocked}
            />

            {/* Error Banner */}
            {errorMessage && (
              <div
                role="alert"
                className="animate-bisect-in flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-600/30 bg-red-600/10 px-4 py-3 text-sm text-red-800 dark:border-red-500/35 dark:bg-red-500/15 dark:text-red-200"
              >
                <p>{errorMessage}</p>
                <div className="flex items-center gap-2">
                  {!runState && (
                    <button
                      type="button"
                      onClick={initializeRun}
                      className="rounded-lg bg-red-700 px-3 py-1 text-xs font-semibold text-white transition hover:bg-red-800"
                    >
                      Retry
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setErrorMessage(null)}
                    className="rounded-lg border border-red-600/25 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-500/30 dark:bg-[#17171A] dark:text-red-200 dark:hover:bg-red-950/50"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {/* Provider Fallback Notice */}
            {fallbackNotice && (
              <div className="animate-bisect-in flex items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200">
                <span>{fallbackNotice}</span>
                <button
                  type="button"
                  onClick={() => setFallbackNotice(null)}
                  className="shrink-0 font-medium underline underline-offset-2 hover:opacity-80"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Loading Skeleton */}
            {isInitializing && !runState && (
              <div className="space-y-3 rounded-2xl border border-[#E4E0D5] bg-white p-6 shadow-2xs dark:border-[#27272B] dark:bg-[#17171A]">
                <div className="h-4 w-32 animate-pulse rounded bg-[#EFECE3] dark:bg-[#27272B]" />
                <div className="h-4 w-full animate-pulse rounded bg-[#F4F2EC] dark:bg-[#121214]" />
                <div className="h-4 w-5/6 animate-pulse rounded bg-[#F4F2EC] dark:bg-[#121214]" />
              </div>
            )}

            {/* Dialogue Stream + Sticky Composer / Summary */}
            {runState && (
              <>
                <TutorTranscript
                  messages={runState.messages}
                  isSubmitting={isSubmitting}
                />

                {runState.status === "active" && (
                  <form
                    onSubmit={handleAttemptSubmit}
                    className="animate-bisect-in rounded-2xl border border-[#E4E0D5] bg-white p-4 shadow-sm sm:p-5 dark:border-[#27272B] dark:bg-[#17171A]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="learner-reasoning-input"
                        className="text-xs font-semibold tracking-wider text-[#3E3B35] uppercase dark:text-[#D1CFC7]"
                      >
                        Your Binary Search Trace &amp; Reasoning
                      </label>
                      <span className="font-mono text-[11px] text-[#7A7467] dark:text-[#8A877F]">
                        {draft.length} / {MAX_MESSAGE_LENGTH}
                      </span>
                    </div>

                    <textarea
                      ref={textareaRef}
                      id="learner-reasoning-input"
                      name="message"
                      rows={4}
                      maxLength={MAX_MESSAGE_LENGTH}
                      value={draft}
                      onChange={(e) => updateDraft(e.target.value)}
                      onKeyDown={handleTextareaKeyDown}
                      disabled={isSubmitting}
                      placeholder="Trace low, high, and mid = floor((low + high) / 2) for each iteration, and explain why sorted order lets you discard half the range and when search stops..."
                      className="mt-2.5 w-full resize-y rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] px-3.5 py-3 text-sm leading-relaxed text-[#181816] placeholder:text-[#8A8477] focus:border-[#D95D24] focus:bg-white focus:ring-2 focus:ring-[#D95D24]/15 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#27272B] dark:bg-[#121214] dark:text-[#F3F2EE] dark:placeholder:text-[#6E6C66] dark:focus:border-[#FF6B2B] dark:focus:bg-[#0B0B0C] dark:focus:ring-[#FF6B2B]/20"
                    />

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-[#5C584F] dark:text-[#9E9B93]">
                        {MAX_TURNS - turnsUsed} turn
                        {MAX_TURNS - turnsUsed === 1 ? "" : "s"} remaining ·
                        Every submission (even empty or off-topic) uses 1 turn.{" "}
                        <span className="hidden sm:inline">
                          Press{" "}
                          <kbd className="rounded border border-[#E4E0D5] bg-[#F4F2EC] px-1.5 py-0.5 font-mono text-[10px] text-[#3E3B35] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#D1CFC7]">
                            ⌘/Ctrl + Enter
                          </kbd>{" "}
                          to submit.
                        </span>
                      </p>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleShowSolution}
                          disabled={isSubmitting}
                          className="inline-flex items-center justify-center rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] px-3.5 py-2 text-xs font-semibold text-[#3E3B35] transition hover:bg-[#EFECE3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95D24] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#27272B] dark:bg-[#121214] dark:text-[#D1CFC7] dark:hover:bg-[#222226]"
                        >
                          Show Solution
                        </button>

                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="inline-flex items-center justify-center rounded-xl bg-[#D95D24] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#C84B16] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95D24] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#FF6B2B] dark:text-[#0B0B0C] dark:hover:bg-[#FF854D]"
                        >
                          {isSubmitting ? "Evaluating…" : "Submit Reasoning"}
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                {runState.status === "completed" && runState.outcome && (
                  <RunSummaryCard
                    outcome={runState.outcome}
                    turnsUsed={runState.turnsUsed}
                    hintsUsed={runState.hintsUsed}
                    elapsedSeconds={elapsedSeconds}
                    isSubmitting={isSubmitting}
                    onStartNewRun={handleStartNewRun}
                  />
                )}
              </>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Right / Utility Workbench Pane (40-42%, Sticky, Tabbed — Zero Bottom Scrolling) */}
          <aside className="min-w-0 space-y-4 lg:sticky lg:top-[132px] lg:col-span-5 xl:top-[116px]">
            <WorkbenchPane
              notes={notes}
              onNotesChange={updateNotes}
              onClearNotes={() => updateNotes("")}
              onInsertNotesIntoAnswer={handleInsertNotesIntoAnswer}
              canInsertNotes={Boolean(
                runState && runState.status === "active" && !isSubmitting,
              )}
            />

            {runState && (
              <StateDebuggerPanel runState={runState} lastMeta={lastMeta} />
            )}
          </aside>
        </div>
      </main>

      {/* Slim IDE-Style Status Footer */}
      <footer className="mt-auto border-t border-[#E4E0D5] bg-[#F4F2EC]/85 dark:border-[#27272B] dark:bg-[#121214]/90">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 font-mono text-[11px] text-[#5C584F] sm:px-6 lg:px-8 dark:text-[#9E9B93]">
          <div className="flex flex-wrap items-center gap-3">
            {/* Live Provider Status */}
            <span
              className={`inline-flex items-center gap-1.5 font-semibold ${
                lastMeta?.usedFallback
                  ? "text-amber-800 dark:text-amber-300"
                  : "text-emerald-800 dark:text-emerald-300"
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  lastMeta?.usedFallback
                    ? "bg-amber-600 dark:bg-amber-400"
                    : "bg-emerald-600 dark:bg-emerald-400"
                }`}
              />
              {lastMeta?.usedFallback ? "Fallback Mode" : "Gemini Active"}
            </span>

            <span aria-hidden="true" className="text-[#D6D0C1] dark:text-[#27272B]">
              |
            </span>

            <span className="rounded border border-[#E4E0D5] bg-white px-2 py-0.5 text-[10px] font-medium text-[#3E3B35] dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#C5C2B8]">
              Zero Server Storage
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="hidden sm:inline">
              <kbd className="rounded border border-[#E4E0D5] bg-white px-1.5 py-0.5 text-[10px] text-[#3E3B35] dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#D1CFC7]">
                ⌘/Ctrl + Enter
              </kbd>{" "}
              to submit
            </span>

            <span
              aria-hidden="true"
              className="hidden text-[#D6D0C1] sm:inline dark:text-[#27272B]"
            >
              |
            </span>

            <a
              href="https://github.com/almost-rachit/bisect"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#C84B16] underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-[#D95D24] dark:text-[#FF854D]"
            >
              GitHub · almost-rachit/bisect
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </footer>
      </div>
    </div>
  );
}
