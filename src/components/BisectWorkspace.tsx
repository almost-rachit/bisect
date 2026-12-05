"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { BinarySearchVisualizer } from "@/components/BinarySearchVisualizer";
import { CodeLabPanel } from "@/components/CodeLabPanel";
import { IntroLanding } from "@/components/IntroLanding";
import {
  MascotTile,
  ToolsGhostMascot,
  TutorHexMascot,
} from "@/components/PixelMascots";
import { RunSummaryCard } from "@/components/RunSummaryCard";
import { SideNavBar, type WorkspaceView } from "@/components/SideNavBar";
import { StateDebuggerPanel } from "@/components/StateDebuggerPanel";
import { TutorTranscript } from "@/components/TutorTranscript";
import { WorkbenchPane } from "@/components/WorkbenchPane";
import {
  useLearnerLevelPreference,
  useLocalRunHistory,
  useSoundPreference,
  useThemePreference,
} from "@/hooks/useBisectPreferences";
import {
  CODE_LAB_STARTER,
  type CodeRunOutcome,
} from "@/lib/code-runner";
import { playCompletionChime, playPointerClick } from "@/lib/sound";
import { stopSpeechNarration } from "@/lib/speech";
import { BINARY_SEARCH_CONCEPT_CARD } from "@/lib/tutor/concept-card";
import { formatDuration } from "@/types/history";
import {
  LEARNER_LEVELS,
  MAX_HINTS,
  MAX_TURNS,
  type LearnerLevel,
  type TutorActionRequest,
  type TutorApiResponse,
  type TutorRunState,
} from "@/types/tutor";

const MAX_MESSAGE_LENGTH = 2000;
const DRAFT_STORAGE_KEY = "bisect:unsent-draft";
const NOTES_STORAGE_KEY = "bisect:scratchpad";
const ONBOARDED_STORAGE_KEY = "bisect_onboarded";

const LEARNER_LEVEL_META: Record<
  LearnerLevel,
  { label: string; caption: string; description: string }
> = {
  beginner: {
    label: "Beginner",
    caption: "Plain English",
    description: "Warm, intuitive plain-English guidance with zero heavy jargon.",
  },
  medium: {
    label: "Medium",
    caption: "Balanced CS",
    description: "Balanced CS-student notation with crisp Socratic nudges.",
  },
  pro: {
    label: "Pro",
    caption: "Rigorous",
    description: "Concise algorithmic tone emphasizing invariants and O(log n).",
  },
};

const REQUIRED_CHECKLIST = [
  "Initial low (0) and high (8) boundaries",
  "mid = floor((low + high) / 2) and arr[mid] per iteration",
  "How low or high updates & why half the array is discarded",
  "Final index found and middle elements inspected",
  "Termination rule (arr[mid] === target or low > high)",
] as const;

export function BisectWorkspace() {
  const [runState, setRunState] = useState<TutorRunState | null>(null);
  const [lastMeta, setLastMeta] = useState<TutorApiResponse["meta"] | null>(
    null,
  );
  const [draft, setDraft] = useState("");
  const [notes, setNotes] = useState("");
  const [showIntro, setShowIntro] = useState<boolean | null>(null);
  const [showChecklist, setShowChecklist] = useState(false);
  const [showVisualizer, setShowVisualizer] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [activeView, setActiveView] = useState<WorkspaceView>("tutor");
  const [codeLabCode, setCodeLabCode] = useState(CODE_LAB_STARTER);
  const [codeLabOutcome, setCodeLabOutcome] = useState<CodeRunOutcome | null>(
    null,
  );
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isTimerPaused, setIsTimerPaused] = useState(false);

  const { isDark, toggleTheme } = useThemePreference();
  const { history: runHistory, appendRun, clearHistory } = useLocalRunHistory();
  const { soundEnabled, toggleSound } = useSoundPreference();
  const { learnerLevel, setLearnerLevel } = useLearnerLevelPreference();

  const submittingRef = useRef(false);
  const savedRunIdsRef = useRef<Set<string>>(new Set());
  const elapsedSecondsRef = useRef(0);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    elapsedSecondsRef.current = elapsedSeconds;
  }, [elapsedSeconds]);

  useEffect(() => {
    const handleGlobalButtonClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const button = target.closest<HTMLElement>(
        "button, [role='switch'], [role='tab']",
      );
      if (!button) return;
      if (
        (button instanceof HTMLButtonElement && button.disabled) ||
        button.getAttribute("aria-disabled") === "true"
      ) {
        return;
      }
      playPointerClick();
    };

    document.addEventListener("click", handleGlobalButtonClick);
    return () => document.removeEventListener("click", handleGlobalButtonClick);
  }, []);

  useEffect(() => {
    let onboarded = false;
    try {
      onboarded = window.localStorage.getItem(ONBOARDED_STORAGE_KEY) === "true";
    } catch {
      onboarded = false;
    }
    queueMicrotask(() => {
      setShowIntro(!onboarded);
    });
  }, []);

  const isTimerActive = Boolean(
    showIntro === false &&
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
          appendRun({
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
    [appendRun, updateDraft, updateNotes],
  );

  const handleAttemptSubmit = (event?: FormEvent) => {
    event?.preventDefault();
    if (!runState || runState.status !== "active" || isSubmitting) return;
    void sendTutorAction(
      {
        action: "attempt",
        message: draft,
        state: runState,
        learnerLevel,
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
    stopSpeechNarration();
    setShowChecklist(false);
    setShowVisualizer(false);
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

  const handleDismissIntro = useCallback(
    (options?: { view?: WorkspaceView; openVisualizer?: boolean }) => {
      try {
        window.localStorage.setItem(ONBOARDED_STORAGE_KEY, "true");
      } catch {
        // Ignore storage access issues
      }
      if (options?.view) {
        setActiveView(options.view);
      }
      if (options?.openVisualizer) {
        setShowVisualizer(true);
      }
      setShowIntro(false);
    },
    [],
  );

  const handleReplayIntro = useCallback(() => {
    stopSpeechNarration();
    setShowIntro(true);
  }, []);

  const turnsUsed = runState?.turnsUsed ?? 0;
  const hintsUsed = runState?.hintsUsed ?? 0;
  const isCompleted = runState?.status === "completed";
  const isVisualizerUnlocked = Boolean(
    isCompleted || runState?.outcome?.workedSolutionRevealed,
  );

  if (showIntro === null) {
    return (
      <div
        aria-hidden="true"
        className="bisect-graph-grid min-h-dvh w-full"
      />
    );
  }

  if (showIntro) {
    return (
      <IntroLanding
        onGetStarted={handleDismissIntro}
        isDark={isDark}
        onToggleTheme={toggleTheme}
      />
    );
  }

  return (
    <div className="flex min-h-dvh overflow-x-clip text-[#181816] dark:text-[#F3F2EE]">
      <SideNavBar
        isDesktopExpanded={isSidebarExpanded}
        onToggleDesktop={() => setIsSidebarExpanded((prev) => !prev)}
        isMobileOpen={isMobileNavOpen}
        onCloseMobile={() => setIsMobileNavOpen(false)}
        activeView={activeView}
        onSelectView={setActiveView}
        history={runHistory}
        onClearHistory={clearHistory}
        onStartNewRun={handleStartNewRun}
        isSubmitting={isSubmitting}
        isInitializing={isInitializing}
        soundEnabled={soundEnabled}
        onToggleSound={toggleSound}
        onReplayIntro={handleReplayIntro}
      />

      <div className="bisect-graph-grid relative flex min-w-0 flex-1 flex-col">
      {/* Ambient Non-Interactive Radial Glow Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        <div className="absolute -top-24 right-[8%] h-80 w-80 rounded-full bg-[#F2613F]/14 blur-[120px] dark:bg-[#F2613F]/16" />
        <div className="absolute bottom-8 left-[6%] h-72 w-72 rounded-full bg-[#A78BFA]/12 blur-[120px] dark:bg-[#2DD4BF]/10" />
      </div>

      {/* Slim Minimal Header + Pinned Practice Problem Strip */}
      <div className="bisect-glass relative z-30 border-b border-stone-900/10 lg:sticky lg:top-0 dark:border-white/10">
        {/* Top Minimal Bar */}
        <header className="flex min-h-16 w-full flex-wrap items-center justify-between gap-4 px-4 py-2 sm:px-6">
          {/* Far-Left Brand + Mobile Nav Trigger */}
          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setIsMobileNavOpen(true)}
              aria-expanded={isMobileNavOpen}
              aria-label="Open navigation menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-stone-900/10 bg-white/80 text-[#3E3B35] transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D94E2A] lg:hidden dark:border-white/10 dark:bg-white/5 dark:text-[#D1CFC7] dark:hover:bg-white/10"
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
            <MascotTile size="sm">
              <TutorHexMascot className="h-5 w-5" />
            </MascotTile>
            <div className="flex items-baseline gap-2.5">
              <span className="text-base font-bold tracking-tight text-[#181816] dark:text-white">
                Bisect
              </span>
              <span className="hidden font-mono text-[11px] font-semibold text-[#D94E2A] sm:inline dark:text-[#F2613F]">
                Teach, Don&apos;t Tell.
              </span>
            </div>
          </div>

          {/* Right-Aligned Groups: Telemetry Pills + Controls */}
          <div className="flex flex-wrap items-center gap-4 lg:gap-6">
            {/* Telemetry Group */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Turn Progress */}
              <div className="flex items-center gap-2 rounded-full border border-[#E4E0D5] bg-[#FAF8F4] px-2.5 py-1 dark:border-[#27272B] dark:bg-[#17171A]">
                <span className="font-mono text-[11px] font-semibold text-[#181816] dark:text-[#F3F2EE]">
                  Turn {turnsUsed}/{MAX_TURNS}
                </span>
                <div className="flex items-center gap-1" aria-hidden="true">
                  {[1, 2, 3].map((step) => (
                    <span
                      key={step}
                      className={`h-1.5 w-2.5 rounded-full transition-colors ${
                        step <= turnsUsed
                          ? "bg-[#D95D24] dark:bg-[#FF6B2B]"
                          : "bg-[#E4E0D5] dark:bg-[#27272B]"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Hints Used */}
              <div className="rounded-full border border-[#E4E0D5] bg-[#FAF8F4] px-2.5 py-1 font-mono text-[11px] font-medium text-[#5C584F] dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#C5C2B8]">
                Hints {hintsUsed}/{MAX_HINTS}
              </div>

              {/* Live Run Timer */}
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E0D5] bg-[#FAF8F4] px-2.5 py-1 dark:border-[#27272B] dark:bg-[#17171A]">
                <span
                  aria-label="Run elapsed time"
                  className="font-mono text-[11px] font-semibold tabular-nums text-[#181816] dark:text-[#F3F2EE]"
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
                    className="text-[10px] font-semibold text-[#C84B16] hover:underline focus-visible:outline-2 focus-visible:outline-[#D95D24] dark:text-[#FF854D]"
                  >
                    {isTimerPaused ? "Resume" : "Pause"}
                  </button>
                )}
              </div>
            </div>

            {/* Controls Group */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Learner Level Segmented Pill Toggle */}
              <div className="flex items-center gap-2">
                <div
                  role="group"
                  aria-label="Tutor depth and learner level"
                  title={LEARNER_LEVEL_META[learnerLevel].description}
                  className="inline-flex items-center rounded-full border border-[#E4E0D5] bg-[#FAF8F4] p-0.5 dark:border-[#27272B] dark:bg-[#17171A]"
                >
                  {LEARNER_LEVELS.map((level) => {
                    const active = learnerLevel === level;
                    const meta = LEARNER_LEVEL_META[level];
                    return (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setLearnerLevel(level)}
                        aria-pressed={active}
                        title={`${meta.label} (${meta.caption}) — ${meta.description}`}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#D95D24] ${
                          active
                            ? "bg-[#D94E2A] text-white dark:bg-[#F2613F] dark:text-[#0C0C0C]"
                            : "text-[#5C584F] hover:text-[#181816] dark:text-[#9E9B93] dark:hover:text-[#F3F2EE]"
                        }`}
                      >
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
                <span
                  title={LEARNER_LEVEL_META[learnerLevel].description}
                  className="hidden font-mono text-[10px] font-medium text-[#7A7467] xl:inline dark:text-[#9E9B93]"
                >
                  {LEARNER_LEVEL_META[learnerLevel].caption}
                </span>
              </div>

              {/* Theme Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  isDark ? "Switch to light mode" : "Switch to dark mode"
                }
                title={isDark ? "Switch to light mode" : "Switch to dark mode"}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E0D5] bg-[#FAF8F4] px-3 py-1 text-[11px] font-medium text-[#3E3B35] transition hover:bg-[#EFECE3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95D24] dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#D1CFC7] dark:hover:bg-[#222226]"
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
            </div>
          </div>
        </header>

        {/* Clean Pinned Practice Problem Strip */}
        <div className="border-t border-stone-900/10 bg-[#ECDBBA]/35 dark:border-white/10 dark:bg-[#481E14]/25">
          <div className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-md bg-[#D94E2A] px-2 py-0.5 font-mono text-[11px] font-bold text-white dark:bg-[#F2613F] dark:text-[#0C0C0C]">
                Target = {BINARY_SEARCH_CONCEPT_CARD.target}
              </span>

              <div
                aria-label="Pinned sorted array with indices"
                className="flex flex-wrap items-center gap-1"
              >
                {BINARY_SEARCH_CONCEPT_CARD.array.map((val, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-baseline gap-0.5 rounded bg-white px-1.5 py-0.5 font-mono text-[11px] ring-1 ring-[#E4E0D5] dark:bg-[#1A1A1E] dark:ring-[#27272B]"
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

            <div className="flex flex-wrap items-center gap-2">
              {activeView === "tutor" && (
                <button
                  type="button"
                  onClick={() => setShowVisualizer((prev) => !prev)}
                  aria-expanded={showVisualizer}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#D95D24] ${
                    showVisualizer
                      ? "border-[#D95D24]/40 bg-[#D95D24]/10 text-[#B44112] dark:border-[#FF6B2B]/40 dark:bg-[#FF6B2B]/15 dark:text-[#FF854D]"
                      : "border-[#E4E0D5] bg-white text-[#3E3B35] hover:bg-[#FAF8F4] dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#D1CFC7] dark:hover:bg-[#1E1E22]"
                  }`}
                >
                  {showVisualizer ? "Hide Visualizer" : "Visualizer"}
                </button>
              )}

              {/* Compact 5-Point Reasoning Checklist Popover Trigger */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowChecklist((prev) => !prev)}
                  aria-expanded={showChecklist}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E0D5] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#3E3B35] transition hover:bg-[#FAF8F4] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#D95D24] dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#D1CFC7] dark:hover:bg-[#1E1E22]"
                >
                  <span>Checklist (5)</span>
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
                    <ul className="mt-3 space-y-2">
                      {REQUIRED_CHECKLIST.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2 text-xs leading-relaxed text-[#3E3B35] dark:text-[#D1CFC7]"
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
      </div>

      {/* Main Content Area: Spacious Single-Column Tutor, Tools, or Code Lab */}
      <main className="relative z-10 w-full flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {activeView === "codelab" ? (
          <div className="mx-auto max-w-4xl">
            <CodeLabPanel
              code={codeLabCode}
              onCodeChange={setCodeLabCode}
              outcome={codeLabOutcome}
              onOutcomeChange={setCodeLabOutcome}
              onBackToTutor={() => setActiveView("tutor")}
            />
          </div>
        ) : activeView === "tools" ? (
          <div className="mx-auto max-w-3xl space-y-6">
            <div className="bisect-glass flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-900/10 px-5 py-4 shadow-2xs dark:border-white/10">
              <div className="flex items-center gap-3">
                <MascotTile size="md">
                  <ToolsGhostMascot className="h-5 w-5" />
                </MascotTile>
                <div>
                  <h1 className="text-base font-bold tracking-tight text-[#181816] dark:text-white">
                    Tools &amp; Workbench
                  </h1>
                  <p className="text-xs text-[#5C584F] dark:text-[#9E9B93]">
                    Scratchpad, midpoint calculator, Concept Card search, and live
                    state inspector.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveView("tutor")}
                className="rounded-xl border border-stone-900/10 bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#181816] transition hover:bg-white focus-visible:outline-2 focus-visible:outline-[#D94E2A] dark:border-white/10 dark:bg-white/5 dark:text-[#F3F2EE] dark:hover:bg-white/10"
              >
                ← Back to Tutor
              </button>
            </div>

            <WorkbenchPane
              notes={notes}
              onNotesChange={updateNotes}
              onClearNotes={() => updateNotes("")}
              onInsertNotesIntoAnswer={(text) => {
                handleInsertNotesIntoAnswer(text);
                setActiveView("tutor");
              }}
              canInsertNotes={Boolean(
                runState && runState.status === "active" && !isSubmitting,
              )}
            />

            {runState && (
              <StateDebuggerPanel runState={runState} lastMeta={lastMeta} />
            )}
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-6">
            {/* Optional Collapsible Boundary Visualizer */}
            {showVisualizer && (
              <BinarySearchVisualizer
                key={runState?.runId ?? "initial"}
                isUnlocked={isVisualizerUnlocked}
              />
            )}

            {/* Error Banner */}
            {errorMessage && (
              <div
                role="alert"
                className="animate-bisect-in flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-600/30 bg-white px-5 py-4 text-sm text-red-800 shadow-2xs dark:border-red-500/35 dark:bg-[#17171A] dark:text-red-200"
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
                    className="rounded-lg border border-red-600/25 bg-[#FAF8F4] px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-500/30 dark:bg-[#121214] dark:text-red-200"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {/* Provider Fallback Notice */}
            {fallbackNotice && (
              <div className="animate-bisect-in flex items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-white px-5 py-3 text-xs text-amber-900 shadow-2xs dark:border-amber-500/40 dark:bg-[#17171A] dark:text-amber-200">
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

            {/* Spacious Tutor Dialogue & Input Composer / Run Summary */}
            {runState && (
              <>
                <TutorTranscript
                  messages={runState.messages}
                  isSubmitting={isSubmitting}
                />

                {runState.status === "active" && (
                  <form
                    onSubmit={handleAttemptSubmit}
                    className="bisect-glass animate-bisect-in rounded-2xl border border-stone-900/10 p-5 shadow-sm sm:p-6 dark:border-white/10"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="learner-reasoning-input"
                        className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#3E3B35] uppercase dark:text-[#D1CFC7]"
                      >
                        Your Binary Search Reasoning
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
                      placeholder="Trace low, high, and mid = floor((low + high) / 2) step by step, explain why half the range can be discarded, and state when search stops..."
                      className="mt-3 w-full resize-y rounded-xl border border-[#E4E0D5] bg-[#FAF8F4] px-4 py-3 text-[15px] leading-relaxed text-[#181816] placeholder:text-[#8A8477] focus:border-[#D95D24] focus:bg-white focus:ring-2 focus:ring-[#D95D24]/15 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#27272B] dark:bg-[#121214] dark:text-[#F3F2EE] dark:placeholder:text-[#6E6C66] dark:focus:border-[#FF6B2B] dark:focus:bg-[#0B0B0D] dark:focus:ring-[#FF6B2B]/20"
                    />

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-[#5C584F] dark:text-[#9E9B93]">
                        {MAX_TURNS - turnsUsed} turn
                        {MAX_TURNS - turnsUsed === 1 ? "" : "s"} remaining ·
                        Press{" "}
                        <kbd className="rounded border border-[#E4E0D5] bg-[#FAF8F4] px-1.5 py-0.5 font-mono text-[10px] text-[#3E3B35] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#D1CFC7]">
                          ⌘/Ctrl + Enter
                        </kbd>{" "}
                        to submit.
                      </p>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleStartNewRun}
                          disabled={isSubmitting || isInitializing}
                          className="inline-flex items-center justify-center rounded-xl border border-[#E4E0D5] bg-white px-3 py-2 text-xs font-semibold text-[#5C584F] transition hover:bg-[#FAF8F4] hover:text-[#181816] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95D24] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#9E9B93] dark:hover:bg-[#222226] dark:hover:text-[#F3F2EE]"
                        >
                          Start New Run
                        </button>

                        <button
                          type="button"
                          onClick={handleShowSolution}
                          disabled={isSubmitting}
                          className="inline-flex items-center justify-center rounded-xl border border-[#E4E0D5] bg-[#FAF8F4] px-3.5 py-2 text-xs font-semibold text-[#3E3B35] transition hover:bg-[#EFECE3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95D24] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#27272B] dark:bg-[#121214] dark:text-[#D1CFC7] dark:hover:bg-[#222226]"
                        >
                          Show Solution
                        </button>

                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="inline-flex items-center justify-center rounded-xl bg-[#D94E2A] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#9B3922] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D94E2A] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#F2613F] dark:text-[#0C0C0C] dark:hover:bg-[#FDBA74]"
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
        )}
      </main>

      {/* Slim IDE-Style Status Footer */}
      <footer className="bisect-glass relative z-10 mt-auto border-t border-stone-900/10 dark:border-white/10">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 font-mono text-[11px] text-[#5C584F] sm:px-6 dark:text-[#9E9B93]">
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
