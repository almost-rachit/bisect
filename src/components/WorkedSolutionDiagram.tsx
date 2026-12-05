"use client";

import { useEffect, useId, useState } from "react";
import { WORKED_REFERENCE_SOLUTION } from "@/lib/tutor/concept-card";
import {
  isSpeechSynthesisSupported,
  speakNarrationBeat,
  stopSpeechNarration,
} from "@/lib/speech";

type PlaybackStatus = "idle" | "playing" | "paused" | "finished";

interface StepDiagramSpec {
  iteration: 1 | 2 | 3;
  low: number;
  high: number;
  mid: number;
  midValue: number;
  actionTag: string;
  hopBadge: string;
  droppedIndices: readonly number[];
  previouslyEliminated: readonly number[];
  arrow?: {
    fromIndex: number;
    toIndex: number;
    curveY: number;
    label: string;
    tone: "accent" | "hit";
  };
}

interface WalkthroughBeat {
  id: 1 | 2 | 3 | 4 | 5 | 6;
  shortLabel: string;
  titleBadge: string;
  actionTag: string;
  low: number;
  high: number;
  mid: number | null;
  highlightMidRise: boolean;
  foundTarget: boolean;
  droppedIndices: readonly number[];
  previouslyEliminated: readonly number[];
  arrow?: {
    fromIndex: number;
    toIndex: number;
    curveY: number;
    label: string;
    tone: "accent" | "hit";
  };
  narration: string;
}

const ARRAY = WORKED_REFERENCE_SOLUTION.array;
const TARGET = WORKED_REFERENCE_SOLUTION.target;
const BETWEEN_BEATS_MS = 350;

const WALKTHROUGH_BEATS: readonly WalkthroughBeat[] = [
  {
    id: 1,
    shortLabel: "Setup",
    titleBadge: "L = 0 · H = 8",
    actionTag: "Sorted array · 9 items",
    low: 0,
    high: 8,
    mid: null,
    highlightMidRise: false,
    foundTarget: false,
    droppedIndices: [],
    previouslyEliminated: [],
    narration:
      "Step 1, Setup: Set low to 0 and high to 8 across the full sorted array of 9 elements while searching for target 31.",
  },
  {
    id: 2,
    shortLabel: "Iter 1 · Mid",
    titleBadge: "mid = floor((0 + 8) / 2) = 4",
    actionTag: "arr[4] = 23",
    low: 0,
    high: 8,
    mid: 4,
    highlightMidRise: true,
    foundTarget: false,
    droppedIndices: [],
    previouslyEliminated: [],
    narration:
      "Step 2, Iteration 1 Midpoint: Compute mid equals floor of 0 plus 8 divided by 2, which is index 4, holding value 23.",
  },
  {
    id: 3,
    shortLabel: "Drop Left",
    titleBadge: "L = 5 · H = 8",
    actionTag: "31 > 23 → discard 0..4",
    low: 5,
    high: 8,
    mid: 4,
    highlightMidRise: false,
    foundTarget: false,
    droppedIndices: [0, 1, 2, 3, 4],
    previouslyEliminated: [],
    arrow: {
      fromIndex: 0,
      toIndex: 5,
      curveY: 6,
      label: "low: 0 ↷ 5",
      tone: "accent",
    },
    narration:
      "Step 3, Drop Left: Because 31 is greater than 23, target cannot be in indices 0 through 4, so discard the left half and move low to 5.",
  },
  {
    id: 4,
    shortLabel: "Iter 2 · Mid",
    titleBadge: "mid = floor((5 + 8) / 2) = 6",
    actionTag: "arr[6] = 38",
    low: 5,
    high: 8,
    mid: 6,
    highlightMidRise: true,
    foundTarget: false,
    droppedIndices: [],
    previouslyEliminated: [0, 1, 2, 3, 4],
    narration:
      "Step 4, Iteration 2 Midpoint: Compute mid equals floor of 5 plus 8 divided by 2, giving index 6, where array at 6 is 38.",
  },
  {
    id: 5,
    shortLabel: "Drop Right",
    titleBadge: "L = 5 · H = 5",
    actionTag: "31 < 38 → discard 6..8",
    low: 5,
    high: 5,
    mid: 6,
    highlightMidRise: false,
    foundTarget: false,
    droppedIndices: [6, 7, 8],
    previouslyEliminated: [0, 1, 2, 3, 4],
    arrow: {
      fromIndex: 8,
      toIndex: 5,
      curveY: 6,
      label: "high: 8 ↷ 5",
      tone: "accent",
    },
    narration:
      "Step 5, Drop Right: Because 31 is smaller than 38, discard indices 6 through 8 on the right and update high down to 5.",
  },
  {
    id: 6,
    shortLabel: "Iter 3 · Found",
    titleBadge: "mid = 5 · 3 checks ✓",
    actionTag: "31 === 31 → found @ idx 5",
    low: 5,
    high: 5,
    mid: 5,
    highlightMidRise: true,
    foundTarget: true,
    droppedIndices: [],
    previouslyEliminated: [0, 1, 2, 3, 4, 6, 7, 8],
    arrow: {
      fromIndex: 6,
      toIndex: 5,
      curveY: 12,
      label: "mid: 6 ↷ 5 (hit!)",
      tone: "hit",
    },
    narration:
      "Step 6, Found: Low and high meet at 5, so mid is 5 and array at 5 equals 31. Target 31 is found at index 5 after inspecting 3 middle elements.",
  },
] as const;

const STEP_SPECS: readonly StepDiagramSpec[] = [
  {
    iteration: 1,
    low: 0,
    high: 8,
    mid: 4,
    midValue: 23,
    actionTag: "31 > 23 → drop left",
    hopBadge: "low: 0 ↷ 5",
    droppedIndices: [0, 1, 2, 3, 4],
    previouslyEliminated: [],
    arrow: {
      fromIndex: 0,
      toIndex: 5,
      curveY: 6,
      label: "low: 0 ↷ 5",
      tone: "accent",
    },
  },
  {
    iteration: 2,
    low: 5,
    high: 8,
    mid: 6,
    midValue: 38,
    actionTag: "31 < 38 → drop right",
    hopBadge: "high: 8 ↷ 5",
    droppedIndices: [6, 7, 8],
    previouslyEliminated: [0, 1, 2, 3, 4],
    arrow: {
      fromIndex: 8,
      toIndex: 5,
      curveY: 6,
      label: "high: 8 ↷ 5",
      tone: "accent",
    },
  },
  {
    iteration: 3,
    low: 5,
    high: 5,
    mid: 5,
    midValue: 31,
    actionTag: "31 == 31 → hit @ idx 5",
    hopBadge: "mid: 4 → 6 → 5 ✓",
    droppedIndices: [],
    previouslyEliminated: [0, 1, 2, 3, 4, 6, 7, 8],
    arrow: {
      fromIndex: 6,
      toIndex: 5,
      curveY: 12,
      label: "mid: 6 ↷ 5 (hit!)",
      tone: "hit",
    },
  },
] as const;

const RULE_TAKEAWAYS = [
  {
    title: "Sorted Guarantee",
    formula: "ordered ⇒ drop 1/2 each check",
  },
  {
    title: "Midpoint Formula",
    formula: "mid = floor((low + high) / 2)",
  },
  {
    title: "Stop Conditions",
    formula: "arr[mid] === target OR low > high",
  },
] as const;

function colCenterX(index: number): number {
  return (index + 0.5) * 100;
}

export function WorkedSolutionDiagram() {
  const [playbackStatus, setPlaybackStatus] = useState<PlaybackStatus>("idle");
  const [currentBeatIndex, setCurrentBeatIndex] = useState(0);
  const [showAllSteps, setShowAllSteps] = useState(true);
  const markerUid = useId().replace(/:/g, "");

  const arrowAccentId = `bisect-arrow-accent-${markerUid}`;
  const arrowHitId = `bisect-arrow-hit-${markerUid}`;

  const activeBeat =
    WALKTHROUGH_BEATS[currentBeatIndex] ?? WALKTHROUGH_BEATS[0];

  // Ensure Web Speech synthesis stops cleanly if this diagram unmounts
  useEffect(() => {
    return () => {
      stopSpeechNarration();
    };
  }, []);

  // Drive synchronized audio + beat advancement while playing
  useEffect(() => {
    if (playbackStatus !== "playing") return;

    const beat = WALKTHROUGH_BEATS[currentBeatIndex];
    if (!beat) return;

    let pauseTimer: number | null = null;
    const speechHandle = speakNarrationBeat(beat.narration, () => {
      pauseTimer = window.setTimeout(() => {
        if (currentBeatIndex >= WALKTHROUGH_BEATS.length - 1) {
          setPlaybackStatus("finished");
        } else {
          setCurrentBeatIndex((prev) => prev + 1);
        }
      }, BETWEEN_BEATS_MS);
    });

    return () => {
      speechHandle.cancel();
      if (pauseTimer !== null) {
        window.clearTimeout(pauseTimer);
      }
    };
  }, [playbackStatus, currentBeatIndex]);

  const handleExplainMeThis = () => {
    setShowAllSteps(false);
    if (playbackStatus === "playing") {
      stopSpeechNarration();
      setPlaybackStatus("paused");
      return;
    }
    if (playbackStatus === "finished" || playbackStatus === "idle") {
      setCurrentBeatIndex(0);
    }
    setPlaybackStatus("playing");
  };

  const handleReplay = () => {
    stopSpeechNarration();
    setShowAllSteps(false);
    setCurrentBeatIndex(0);
    setPlaybackStatus("playing");
  };

  const handleSelectBeat = (index: number) => {
    stopSpeechNarration();
    setShowAllSteps(false);
    setCurrentBeatIndex(index);
    setPlaybackStatus("paused");
  };

  const handleToggleShowAll = () => {
    if (!showAllSteps) {
      stopSpeechNarration();
      setPlaybackStatus("idle");
      setShowAllSteps(true);
    } else {
      stopSpeechNarration();
      setCurrentBeatIndex(0);
      setPlaybackStatus("idle");
      setShowAllSteps(false);
    }
  };

  const renderAnimatedArrowSvg = (
    arrow: NonNullable<WalkthroughBeat["arrow"]>,
    animated: boolean,
    stepKey: string,
  ) => {
    const x1 = colCenterX(arrow.fromIndex);
    const x2 = colCenterX(arrow.toIndex);
    const midX = (x1 + x2) / 2;
    const clampedMidX = Math.max(92, Math.min(808, midX));
    const isAccent = arrow.tone === "accent";

    return (
      <div className="mt-2">
        <svg
          key={stepKey}
          viewBox="0 0 900 58"
          className="h-11 w-full overflow-visible sm:h-12"
          role="img"
          aria-label={arrow.label}
        >
          <path
            d={`M ${x1} 52 Q ${midX} ${arrow.curveY + 12} ${x2} 50`}
            fill="none"
            strokeWidth="3"
            strokeDasharray={animated || arrow.tone === "hit" ? undefined : "6 4"}
            markerEnd={`url(#${isAccent ? arrowAccentId : arrowHitId})`}
            className={`${animated ? "animate-bisect-arrow" : ""} ${
              isAccent
                ? "stroke-[#D95D24] dark:stroke-[#FF6B2B]"
                : "stroke-emerald-600 dark:stroke-emerald-400"
            }`}
          />
          <circle
            cx={x1}
            cy="52"
            r="4.5"
            className={
              isAccent
                ? "fill-[#D95D24] dark:fill-[#FF6B2B]"
                : "fill-emerald-600 dark:fill-emerald-400"
            }
          />
          <rect
            x={clampedMidX - 88}
            y="2"
            width="176"
            height="26"
            rx="8"
            strokeWidth="1.5"
            className="fill-white stroke-[#E4E0D5] dark:fill-[#17171A] dark:stroke-[#27272B]"
          />
          <text
            x={clampedMidX}
            y="20"
            textAnchor="middle"
            fontSize="16"
            className={`font-mono font-bold ${
              isAccent
                ? "fill-[#B44112] dark:fill-[#FF854D]"
                : "fill-emerald-800 dark:fill-emerald-300"
            }`}
          >
            {arrow.label}
          </text>
        </svg>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header & "Explain Me This" Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold tracking-wider text-[#181816] uppercase dark:text-[#F3F2EE]">
            Worked Trace Diagram (Target {TARGET})
          </span>
          <span className="rounded-full border border-emerald-600/30 bg-emerald-600/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300">
            3 checks · idx {WORKED_REFERENCE_SOLUTION.foundIndex}
          </span>
        </div>

        {/* Prominent Explain Me This + Replay + Show All Toggle */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleExplainMeThis}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#D95D24] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#C84B16] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95D24] dark:bg-[#FF6B2B] dark:text-[#0B0B0C] dark:hover:bg-[#FF854D]"
          >
            {playbackStatus === "playing" ? (
              <>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="h-3.5 w-3.5"
                >
                  <rect x="6" y="5" width="4" height="14" rx="1" />
                  <rect x="14" y="5" width="4" height="14" rx="1" />
                </svg>
                <span>Pause Walkthrough</span>
              </>
            ) : playbackStatus === "paused" ? (
              <>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="h-3.5 w-3.5"
                >
                  <polygon points="6 4 20 12 6 20 6 4" />
                </svg>
                <span>Resume</span>
              </>
            ) : (
              <>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5"
                >
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                </svg>
                <span>Explain Me This</span>
              </>
            )}
          </button>

          {(playbackStatus === "playing" ||
            playbackStatus === "paused" ||
            playbackStatus === "finished" ||
            !showAllSteps) && (
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex items-center gap-1 rounded-xl border border-[#E4E0D5] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#3E3B35] transition hover:bg-[#FAF8F4] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#D95D24] dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#D1CFC7] dark:hover:bg-[#222226]"
            >
              Replay
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleShowAll}
            aria-pressed={showAllSteps}
            className={`rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#D95D24] ${
              showAllSteps
                ? "border-[#181816] bg-[#181816] text-[#FAF8F4] dark:border-[#F3F2EE] dark:bg-[#F3F2EE] dark:text-[#0B0B0C]"
                : "border-[#E4E0D5] bg-white text-[#5C584F] hover:text-[#181816] dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#9E9B93] dark:hover:text-white"
            }`}
          >
            Show All
          </button>
        </div>
      </div>

      {/* Shared SVG Marker Definitions */}
      <svg aria-hidden="true" className="h-0 w-0 overflow-hidden">
        <defs>
          <marker
            id={arrowAccentId}
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path
              d="M 1 1.5 L 8.5 5 L 1 8.5 z"
              className="fill-[#D95D24] dark:fill-[#FF6B2B]"
            />
          </marker>
          <marker
            id={arrowHitId}
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path
              d="M 1 1.5 L 8.5 5 L 1 8.5 z"
              className="fill-emerald-600 dark:fill-emerald-400"
            />
          </marker>
        </defs>
      </svg>

      {/* Either Synchronized Progressive Walkthrough View OR "Show All" 3-Step Overview */}
      {!showAllSteps ? (
        <div className="space-y-3">
          {/* 6-Beat Step Selector Strip */}
          <div
            role="group"
            aria-label="Walkthrough narration steps"
            className="flex flex-wrap items-center gap-1.5"
          >
            {WALKTHROUGH_BEATS.map((beat, idx) => {
              const isCurrent = idx === currentBeatIndex;
              const isPast = idx < currentBeatIndex;
              return (
                <button
                  key={beat.id}
                  type="button"
                  onClick={() => handleSelectBeat(idx)}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#D95D24] ${
                    isCurrent
                      ? "bg-[#D95D24] text-white dark:bg-[#FF6B2B] dark:text-[#0B0B0C]"
                      : isPast
                        ? "border border-[#D95D24]/30 bg-[#D95D24]/8 text-[#B44112] dark:border-[#FF6B2B]/30 dark:bg-[#FF6B2B]/10 dark:text-[#FF854D]"
                        : "border border-[#E4E0D5] bg-[#FAF8F4] text-[#5C584F] hover:text-[#181816] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#9E9B93] dark:hover:text-white"
                  }`}
                >
                  {beat.id}. {beat.shortLabel}
                </button>
              );
            })}
          </div>

          {/* Active Walkthrough Canvas (Progressive Reveal: Future arrows hidden) */}
          <div
            key={`beat-${activeBeat.id}`}
            className={`rounded-xl border p-4 ${
              activeBeat.foundTarget
                ? "border-emerald-600/35 bg-emerald-600/5 dark:border-emerald-500/35 dark:bg-emerald-500/8"
                : "border-[#E4E0D5] bg-[#FAF8F4] dark:border-[#27272B] dark:bg-[#121214]"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${
                    activeBeat.foundTarget
                      ? "bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#0B0B0C]"
                      : "bg-[#181816] text-[#FAF8F4] dark:bg-[#F3F2EE] dark:text-[#0B0B0C]"
                  }`}
                >
                  Step {activeBeat.id} / 6 · {activeBeat.shortLabel}
                </span>
                <span className="font-mono text-[11px] font-semibold text-[#5C584F] dark:text-[#C5C2B8]">
                  {activeBeat.titleBadge}
                </span>
              </div>

              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${
                  activeBeat.foundTarget
                    ? "border-emerald-600/30 bg-emerald-600/12 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300"
                    : "border-[#D95D24]/30 bg-[#D95D24]/10 text-[#B44112] dark:border-[#FF6B2B]/35 dark:bg-[#FF6B2B]/15 dark:text-[#FF854D]"
                }`}
              >
                {activeBeat.actionTag}
              </span>
            </div>

            {/* Reveal curved SVG arrow ONLY on the beat currently being spoken */}
            {activeBeat.arrow ? (
              renderAnimatedArrowSvg(
                activeBeat.arrow,
                true,
                `walkthrough-arrow-${activeBeat.id}`,
              )
            ) : (
              <div className="mt-2 h-6" aria-hidden="true" />
            )}

            {/* 9-Cell Progressive Array */}
            <div className="mt-1 grid grid-cols-9 gap-1 sm:gap-1.5">
              {ARRAY.map((val, idx) => {
                const isPrevDropped =
                  activeBeat.previouslyEliminated.includes(idx);
                const isDroppedNow = activeBeat.droppedIndices.includes(idx);
                const isMid = activeBeat.mid !== null && idx === activeBeat.mid;
                const isLow = idx === activeBeat.low;
                const isHigh = idx === activeBeat.high;
                const isTargetFound = activeBeat.foundTarget && isMid;

                const markers: string[] = [];
                if (isLow) markers.push("L");
                if (isMid && (activeBeat.highlightMidRise || activeBeat.foundTarget))
                  markers.push("M");
                if (isHigh) markers.push("H");

                const animatePointer =
                  (activeBeat.highlightMidRise && isMid) ||
                  activeBeat.id === 1;

                return (
                  <div key={idx} className="flex flex-col items-center">
                    <div className="mb-1 flex h-4 items-center justify-center">
                      {markers.length > 0 && (
                        <span
                          className={`${animatePointer ? "animate-bisect-rise" : ""} rounded px-1 font-mono text-[9px] font-bold sm:px-1.5 sm:text-[10px] ${
                            isTargetFound
                              ? "bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#0B0B0C]"
                              : isMid && activeBeat.highlightMidRise
                                ? "bg-[#D95D24] text-white dark:bg-[#FF6B2B] dark:text-[#0B0B0C]"
                                : "bg-[#181816] text-[#FAF8F4] dark:bg-[#F3F2EE] dark:text-[#0B0B0C]"
                          }`}
                        >
                          {markers.join("·")}
                        </span>
                      )}
                    </div>

                    <div
                      className={`flex w-full flex-col items-center rounded-lg border py-1.5 transition-all duration-300 ${
                        isTargetFound
                          ? "scale-[1.04] border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20 dark:border-emerald-400 dark:bg-emerald-950/60"
                          : isMid && activeBeat.highlightMidRise
                            ? "animate-bisect-rise scale-[1.03] border-[#D95D24] bg-[#D95D24]/12 ring-2 ring-[#D95D24]/25 dark:border-[#FF6B2B] dark:bg-[#FF6B2B]/15"
                            : isDroppedNow
                              ? "border-[#D95D24]/30 bg-[#D95D24]/6 opacity-55 dark:border-[#FF6B2B]/30 dark:bg-[#FF6B2B]/8"
                              : isPrevDropped
                                ? "border-[#E4E0D5]/60 bg-[#EFECE3]/60 opacity-30 dark:border-[#27272B]/50 dark:bg-[#0B0B0D]"
                                : "border-[#D6D0C1] bg-white dark:border-[#34343B] dark:bg-[#17171A]"
                      }`}
                    >
                      <span className="font-mono text-[9px] text-[#7A7467] dark:text-[#8A877F]">
                        {idx}
                      </span>
                      <span
                        className={`font-mono text-[11px] font-semibold sm:text-xs ${
                          isDroppedNow || isPrevDropped
                            ? "text-[#7A7467] line-through dark:text-[#6E6C66]"
                            : isTargetFound
                              ? "text-emerald-900 dark:text-emerald-200"
                              : isMid && activeBeat.highlightMidRise
                                ? "text-[#B44112] dark:text-[#FF854D]"
                                : "text-[#181816] dark:text-[#F3F2EE]"
                        }`}
                      >
                        {val}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Crisp Live Caption Bar Underneath the Diagram */}
          <div
            aria-live="polite"
            className="flex items-start gap-2.5 rounded-xl border border-[#D95D24]/30 bg-white px-4 py-3 dark:border-[#FF6B2B]/35 dark:bg-[#17171A]"
          >
            <span
              aria-hidden="true"
              className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                playbackStatus === "playing"
                  ? "animate-pulse bg-[#D95D24] dark:bg-[#FF6B2B]"
                  : "bg-emerald-600 dark:bg-emerald-400"
              }`}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold tracking-wider text-[#C84B16] uppercase dark:text-[#FF854D]">
                  {playbackStatus === "playing"
                    ? isSpeechSynthesisSupported()
                      ? "Speaking Live Caption"
                      : "Timed Caption Mode"
                    : playbackStatus === "paused"
                      ? "Walkthrough Paused"
                      : playbackStatus === "finished"
                        ? "Walkthrough Complete"
                        : "Step Caption"}
                </span>
                <span className="font-mono text-[10px] text-[#7A7467] dark:text-[#8A877F]">
                  {activeBeat.id} / 6
                </span>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-[#181816] dark:text-[#F3F2EE]">
                {activeBeat.narration}
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* Static "Show All" 3-Iteration Overview */
        <div className="space-y-3">
          {STEP_SPECS.map((step) => {
            const isHit = step.iteration === 3;

            return (
              <div
                key={step.iteration}
                className={`animate-bisect-in rounded-xl border p-3.5 ${
                  isHit
                    ? "border-emerald-600/35 bg-emerald-600/5 dark:border-emerald-500/35 dark:bg-emerald-500/8"
                    : "border-[#E4E0D5] bg-[#FAF8F4] dark:border-[#27272B] dark:bg-[#121214]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${
                        isHit
                          ? "bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#0B0B0C]"
                          : "bg-[#181816] text-[#FAF8F4] dark:bg-[#F3F2EE] dark:text-[#0B0B0C]"
                      }`}
                    >
                      Iter {step.iteration}
                    </span>
                    <span className="font-mono text-[11px] text-[#5C584F] dark:text-[#C5C2B8]">
                      L={step.low} · M={step.mid} · H={step.high}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${
                        isHit
                          ? "border-emerald-600/30 bg-emerald-600/12 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300"
                          : "border-[#D95D24]/30 bg-[#D95D24]/10 text-[#B44112] dark:border-[#FF6B2B]/35 dark:bg-[#FF6B2B]/15 dark:text-[#FF854D]"
                      }`}
                    >
                      {step.actionTag}
                    </span>
                    <span className="rounded-md border border-[#E4E0D5] bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#3E3B35] dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#D1CFC7]">
                      {step.hopBadge}
                    </span>
                  </div>
                </div>

                {step.arrow &&
                  renderAnimatedArrowSvg(
                    step.arrow,
                    false,
                    `static-arrow-${step.iteration}`,
                  )}

                <div className="mt-1 grid grid-cols-9 gap-1">
                  {ARRAY.map((val, idx) => {
                    const isPrevDropped =
                      step.previouslyEliminated.includes(idx);
                    const isDroppedNow = step.droppedIndices.includes(idx);
                    const isMid = idx === step.mid;
                    const isLow = idx === step.low;
                    const isHigh = idx === step.high;
                    const isTargetFound = isHit && isMid;

                    const markers: string[] = [];
                    if (isLow) markers.push("L");
                    if (isMid) markers.push("M");
                    if (isHigh) markers.push("H");

                    return (
                      <div key={idx} className="flex flex-col items-center">
                        <div className="mb-0.5 flex h-3.5 items-center justify-center">
                          {markers.length > 0 && (
                            <span
                              className={`rounded px-1 font-mono text-[9px] font-bold ${
                                isTargetFound
                                  ? "bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#0B0B0C]"
                                  : isMid
                                    ? "bg-[#D95D24] text-white dark:bg-[#FF6B2B] dark:text-[#0B0B0C]"
                                    : "bg-[#181816] text-[#FAF8F4] dark:bg-[#F3F2EE] dark:text-[#0B0B0C]"
                              }`}
                            >
                              {markers.join("·")}
                            </span>
                          )}
                        </div>

                        <div
                          className={`flex w-full flex-col items-center rounded-lg border py-1 ${
                            isTargetFound
                              ? "border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20 dark:border-emerald-400 dark:bg-emerald-950/60"
                              : isMid
                                ? "border-[#D95D24] bg-[#D95D24]/12 ring-1 ring-[#D95D24]/40 dark:border-[#FF6B2B] dark:bg-[#FF6B2B]/15"
                                : isDroppedNow
                                  ? "border-[#D95D24]/30 bg-[#D95D24]/6 opacity-60 dark:border-[#FF6B2B]/30 dark:bg-[#FF6B2B]/8"
                                  : isPrevDropped
                                    ? "border-[#E4E0D5]/60 bg-[#EFECE3]/60 opacity-30 dark:border-[#27272B]/50 dark:bg-[#0B0B0D]"
                                    : "border-[#D6D0C1] bg-white dark:border-[#34343B] dark:bg-[#17171A]"
                          }`}
                        >
                          <span className="font-mono text-[9px] text-[#7A7467] dark:text-[#8A877F]">
                            {idx}
                          </span>
                          <span
                            className={`font-mono text-[11px] font-semibold sm:text-xs ${
                              isDroppedNow || isPrevDropped
                                ? "text-[#7A7467] line-through dark:text-[#6E6C66]"
                                : isTargetFound
                                  ? "text-emerald-900 dark:text-emerald-200"
                                  : isMid
                                    ? "text-[#B44112] dark:text-[#FF854D]"
                                    : "text-[#181816] dark:text-[#F3F2EE]"
                            }`}
                          >
                            {val}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Compact Rule Takeaway Pills */}
      <div className="grid gap-2 sm:grid-cols-3">
        {RULE_TAKEAWAYS.map((rule) => (
          <div
            key={rule.title}
            className="rounded-xl border border-[#E4E0D5] bg-[#FAF8F4] px-3 py-2 dark:border-[#27272B] dark:bg-[#121214]"
          >
            <p className="text-[10px] font-semibold tracking-wider text-[#C84B16] uppercase dark:text-[#FF854D]">
              {rule.title}
            </p>
            <p className="mt-0.5 font-mono text-[11px] font-medium text-[#181816] dark:text-[#F3F2EE]">
              {rule.formula}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
