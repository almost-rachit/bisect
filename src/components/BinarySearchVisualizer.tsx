"use client";

import { useEffect, useState } from "react";
import { playPointerClick } from "@/lib/sound";
import {
  BINARY_SEARCH_CONCEPT_CARD,
  WORKED_REFERENCE_SOLUTION,
} from "@/lib/tutor/concept-card";

interface BinarySearchVisualizerProps {
  isUnlocked: boolean;
}

type ProbePreviewDirection = "none" | "greater" | "less";

const ARRAY = BINARY_SEARCH_CONCEPT_CARD.array;
const TARGET = BINARY_SEARCH_CONCEPT_CARD.target;
const ARRAY_LEN = ARRAY.length;
const MAX_INDEX = ARRAY_LEN - 1;
const ITERATIONS = WORKED_REFERENCE_SOLUTION.iterations;

export function BinarySearchVisualizer({
  isUnlocked,
}: BinarySearchVisualizerProps) {
  // Sandbox Probe state (active run, strict anti-spoiler)
  const [sandboxLow, setSandboxLow] = useState(0);
  const [sandboxHigh, setSandboxHigh] = useState(MAX_INDEX);
  const [customMid, setCustomMid] = useState<number | null>(null);
  const [previewDirection, setPreviewDirection] =
    useState<ProbePreviewDirection>("none");

  // Reference Trace Playback state (unlocked after completion/reveal)
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (!isUnlocked || !isPlaying) return;
    const timer = window.setInterval(() => {
      setStepIndex((prev) => {
        if (prev >= ITERATIONS.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1500);
    return () => window.clearInterval(timer);
  }, [isUnlocked, isPlaying]);

  const activeIteration = ITERATIONS[stepIndex] ?? ITERATIONS[0];
  const formulaMid = Math.floor((sandboxLow + sandboxHigh) / 2);

  const low = isUnlocked ? activeIteration.low : sandboxLow;
  const high = isUnlocked ? activeIteration.high : sandboxHigh;
  const mid = isUnlocked
    ? activeIteration.mid
    : customMid !== null
      ? Math.max(sandboxLow, Math.min(sandboxHigh, customMid))
      : formulaMid;
  const midValue = ARRAY[mid];

  const windowLeftPct = (low / ARRAY_LEN) * 100;
  const windowWidthPct = ((high - low + 1) / ARRAY_LEN) * 100;
  const midCenterPct = ((mid + 0.5) / ARRAY_LEN) * 100;

  const adjustLow = (delta: number) => {
    playPointerClick();
    setSandboxLow((prev) => Math.max(0, Math.min(sandboxHigh, prev + delta)));
    setCustomMid(null);
  };

  const adjustHigh = (delta: number) => {
    playPointerClick();
    setSandboxHigh((prev) =>
      Math.min(MAX_INDEX, Math.max(sandboxLow, prev + delta)),
    );
    setCustomMid(null);
  };

  const adjustMid = (delta: number) => {
    playPointerClick();
    setCustomMid((prev) => {
      const base = prev !== null ? prev : formulaMid;
      return Math.max(sandboxLow, Math.min(sandboxHigh, base + delta));
    });
  };

  const handleTogglePlay = () => {
    if (!isUnlocked) return;
    playPointerClick();
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (stepIndex >= ITERATIONS.length - 1) {
      setStepIndex(0);
    }
    setIsPlaying(true);
  };

  return (
    <section
      aria-label="Binary Search Boundary Visualizer"
      className="rounded-2xl border border-[#E4E0D5] bg-white p-4 shadow-2xs dark:border-[#27272B] dark:bg-[#17171A]"
    >
      {/* Header & Mode Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xs font-semibold tracking-wider text-[#181816] uppercase dark:text-[#F3F2EE]">
            {isUnlocked
              ? "Reference Trace Playback"
              : "Boundary & Range Visualizer"}
          </h2>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition-colors motion-reduce:transition-none ${
              isUnlocked
                ? "border-[#D95D24]/30 bg-[#D95D24]/10 text-[#B44112] dark:border-[#FF6B2B]/35 dark:bg-[#FF6B2B]/15 dark:text-[#FF854D]"
                : "border-[#E4E0D5] bg-[#F4F2EC] text-[#5C584F] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#9E9B93]"
            }`}
          >
            {isUnlocked ? "Trace Unlocked" : "Sandbox Probe · Anti-Spoiler"}
          </span>
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px] text-[#5C584F] dark:text-[#9E9B93]">
          <span>
            Range: [{low}..{high}]
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Target:{" "}
            <strong className="text-[#C84B16] dark:text-[#FF6B2B]">
              {TARGET}
            </strong>
          </span>
        </div>
      </div>

      {/* Sliding Active Window Track & Midpoint Marker */}
      <div className="mt-3 px-0.5" aria-hidden="true">
        <div className="relative h-2 w-full overflow-hidden rounded-full bg-[#EFECE3] dark:bg-[#121214]">
          <div
            style={{ left: `${windowLeftPct}%`, width: `${windowWidthPct}%` }}
            className="absolute inset-y-0 rounded-full bg-[#D95D24]/20 ring-1 ring-[#D95D24]/45 transition-all duration-300 ease-out motion-reduce:transition-none dark:bg-[#FF6B2B]/20 dark:ring-[#FF6B2B]/55"
          />
          <div
            style={{ left: `${midCenterPct}%` }}
            className={`absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-2xs transition-all duration-300 ease-out motion-reduce:transition-none ${
              isUnlocked && activeIteration.midValue === TARGET
                ? "bg-emerald-600 dark:bg-emerald-400"
                : "bg-[#D95D24] dark:bg-[#FF6B2B]"
            }`}
          />
        </div>
      </div>

      {/* Zero-Indexed Array Cells */}
      <div
        className="mt-2 grid grid-cols-9 gap-1 sm:gap-1.5"
        role="region"
        aria-label="Sorted array indices 0 to 8"
      >
        {ARRAY.map((value, index) => {
          const inWindow = index >= low && index <= high;
          const isLow = index === low;
          const isHigh = index === high;
          const isMid = index === mid;
          const isFoundStep =
            isUnlocked && isMid && activeIteration.midValue === TARGET;

          const wouldDiscard =
            !isUnlocked &&
            inWindow &&
            ((previewDirection === "greater" && index <= mid) ||
              (previewDirection === "less" && index >= mid));

          const markers: string[] = [];
          if (isLow) markers.push("L");
          if (isMid) markers.push("M");
          if (isHigh) markers.push("H");

          return (
            <div key={index} className="flex flex-col items-center">
              {/* Top Pointer Chip */}
              <div className="mb-1 flex h-4 items-center justify-center">
                {markers.length > 0 && (
                  <span
                    className={`rounded px-1 font-mono text-[9px] font-bold tracking-tight transition-all duration-300 ease-out motion-reduce:transition-none sm:px-1.5 sm:text-[10px] ${
                      isFoundStep
                        ? "bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#0B0B0C]"
                        : isMid
                          ? "bg-[#D95D24] text-white dark:bg-[#FF6B2B] dark:text-[#0B0B0C]"
                          : "bg-[#181816] text-[#FAF9F5] dark:bg-[#F3F2EE] dark:text-[#0B0B0C]"
                    }`}
                  >
                    {markers.join("·")}
                  </span>
                )}
              </div>

              {/* Array Cell */}
              <div
                className={`flex w-full flex-col items-center rounded-xl border py-1.5 transition-all duration-300 ease-out motion-reduce:transform-none motion-reduce:transition-none sm:py-2 ${
                  isFoundStep
                    ? "scale-[1.04] border-emerald-600 bg-emerald-50 shadow-xs ring-2 ring-emerald-500/20 dark:border-emerald-400 dark:bg-emerald-950/60 dark:ring-emerald-400/25"
                    : isMid
                      ? "scale-[1.03] border-[#D95D24] bg-[#D95D24]/8 shadow-xs ring-2 ring-[#D95D24]/20 dark:border-[#FF6B2B] dark:bg-[#FF6B2B]/12 dark:ring-[#FF6B2B]/25"
                      : wouldDiscard
                        ? "scale-95 border-amber-500/40 bg-amber-500/10 opacity-60 dark:border-amber-500/40 dark:bg-amber-500/10"
                        : inWindow
                          ? "border-[#D6D0C1] bg-[#FAF9F5] shadow-2xs dark:border-[#34343B] dark:bg-[#121214]"
                          : "scale-95 border-[#E4E0D5]/70 bg-[#F4F2EC] opacity-35 dark:border-[#27272B]/60 dark:bg-[#0B0B0C]"
                }`}
              >
                <span className="font-mono text-[9px] font-medium text-[#7A7467] sm:text-[10px] dark:text-[#8A877F]">
                  {index}
                </span>
                <span
                  className={`mt-0.5 font-mono text-xs font-semibold transition-colors duration-200 motion-reduce:transition-none sm:text-sm ${
                    !inWindow || wouldDiscard
                      ? "text-[#7A7467] line-through dark:text-[#6E6C66]"
                      : isFoundStep
                        ? "text-emerald-900 dark:text-emerald-200"
                        : isMid
                          ? "text-[#B44112] dark:text-[#FF854D]"
                          : "text-[#181816] dark:text-[#F3F2EE]"
                  }`}
                >
                  {value}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Precision Formula Readout */}
      <div className="mt-3 rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] px-3.5 py-2.5 dark:border-[#27272B] dark:bg-[#121214]">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
          <span className="text-[#3E3B35] dark:text-[#D1CFC7]">
            {customMid !== null && !isUnlocked ? (
              <>
                probe mid ={" "}
                <strong className="text-[#C84B16] dark:text-[#FF6B2B]">
                  {mid}
                </strong>{" "}
                <span className="text-[#7A7467] dark:text-[#8A877F]">
                  (formula floor(({low}+{high})/2) = {formulaMid})
                </span>
              </>
            ) : (
              <>
                mid = floor(({low} + {high}) / 2) ={" "}
                <strong className="text-[#C84B16] dark:text-[#FF6B2B]">
                  {mid}
                </strong>
              </>
            )}
          </span>
          <span className="text-[#3E3B35] dark:text-[#D1CFC7]">
            arr[{mid}] ={" "}
            <strong className="text-[#181816] dark:text-white">
              {midValue}
            </strong>
          </span>
        </div>

        {isUnlocked ? (
          <div
            key={activeIteration.iteration}
            className="animate-bisect-in mt-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E0D5] pt-1.5 text-xs dark:border-[#27272B]"
          >
            <span className="font-mono font-semibold text-[#C84B16] dark:text-[#FF854D]">
              {activeIteration.comparison}
            </span>
            <span className="text-[#5C584F] dark:text-[#C5C2B8]">
              {activeIteration.action}
            </span>
          </div>
        ) : (
          <p className="mt-1.5 border-t border-[#E4E0D5] pt-1.5 text-[11px] leading-relaxed text-[#5C584F] dark:border-[#27272B] dark:text-[#9E9B93]">
            Probe <code className="font-mono">low</code>,{" "}
            <code className="font-mono">high</code>, and{" "}
            <code className="font-mono">mid</code> manually to test window math
            and discard slices without revealing the run solution.
          </p>
        )}
      </div>

      {/* Controls: Sandbox Probe vs Unlocked Playback */}
      {isUnlocked ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {ITERATIONS.map((iter, idx) => (
              <button
                key={iter.iteration}
                type="button"
                onClick={() => {
                  playPointerClick();
                  setIsPlaying(false);
                  setStepIndex(idx);
                }}
                className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95D24] ${
                  idx === stepIndex
                    ? "bg-[#D95D24] text-white shadow-2xs dark:bg-[#FF6B2B] dark:text-[#0B0B0C]"
                    : "border border-[#E4E0D5] bg-[#FAF9F5] text-[#3E3B35] hover:bg-[#F4F2EC] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#D1CFC7] dark:hover:bg-[#1E1E22]"
                }`}
              >
                Step {iter.iteration}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                playPointerClick();
                setIsPlaying(false);
                setStepIndex((p) => Math.max(0, p - 1));
              }}
              disabled={stepIndex === 0}
              className="min-h-8 rounded-lg border border-[#E4E0D5] bg-white px-3 py-1.5 text-xs font-medium text-[#181816] transition hover:bg-[#F4F2EC] disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-0 sm:px-2.5 sm:py-1 dark:border-[#27272B] dark:bg-[#121214] dark:text-[#F3F2EE] dark:hover:bg-[#1E1E22]"
            >
              Prev
            </button>
            <button
              type="button"
              onClick={handleTogglePlay}
              className="min-h-8 rounded-lg bg-[#181816] px-3.5 py-1.5 text-xs font-semibold text-[#FAF9F5] transition hover:bg-[#2F2E2A] sm:min-h-0 sm:px-3 sm:py-1 dark:bg-[#FF6B2B] dark:text-[#0B0B0C] dark:hover:bg-[#FF854D]"
            >
              {isPlaying ? "Pause" : "Play"}
            </button>
            <button
              type="button"
              onClick={() => {
                playPointerClick();
                setIsPlaying(false);
                setStepIndex((p) => Math.min(ITERATIONS.length - 1, p + 1));
              }}
              disabled={stepIndex >= ITERATIONS.length - 1}
              className="min-h-8 rounded-lg border border-[#E4E0D5] bg-white px-3 py-1.5 text-xs font-medium text-[#181816] transition hover:bg-[#F4F2EC] disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-0 sm:px-2.5 sm:py-1 dark:border-[#27272B] dark:bg-[#121214] dark:text-[#F3F2EE] dark:hover:bg-[#1E1E22]"
            >
              Next
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 space-y-2.5">
          {/* Boundary & Mid Steppers */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3">
              {/* low */}
              <div className="flex items-center gap-1">
                <span className="font-mono text-[11px] font-semibold text-[#3E3B35] dark:text-[#D1CFC7]">
                  low={sandboxLow}
                </span>
                <button
                  type="button"
                  aria-label="Decrease low boundary"
                  onClick={() => adjustLow(-1)}
                  disabled={sandboxLow <= 0}
                  className="h-8 w-8 rounded-md border border-[#E4E0D5] bg-[#FAF9F5] font-mono text-xs font-semibold text-[#181816] hover:bg-[#EFECE3] disabled:cursor-not-allowed disabled:opacity-35 sm:h-7 sm:w-7 dark:border-[#27272B] dark:bg-[#121214] dark:text-[#F3F2EE] dark:hover:bg-[#27272B]"
                >
                  -
                </button>
                <button
                  type="button"
                  aria-label="Increase low boundary"
                  onClick={() => adjustLow(1)}
                  disabled={sandboxLow >= sandboxHigh}
                  className="h-8 w-8 rounded-md border border-[#E4E0D5] bg-[#FAF9F5] font-mono text-xs font-semibold text-[#181816] hover:bg-[#EFECE3] disabled:cursor-not-allowed disabled:opacity-35 sm:h-7 sm:w-7 dark:border-[#27272B] dark:bg-[#121214] dark:text-[#F3F2EE] dark:hover:bg-[#27272B]"
                >
                  +
                </button>
              </div>

              {/* mid */}
              <div className="flex items-center gap-1">
                <span className="font-mono text-[11px] font-semibold text-[#C84B16] dark:text-[#FF854D]">
                  mid={mid}
                </span>
                <button
                  type="button"
                  aria-label="Decrease probed mid"
                  onClick={() => adjustMid(-1)}
                  disabled={mid <= sandboxLow}
                  className="h-8 w-8 rounded-md border border-[#E4E0D5] bg-[#FAF9F5] font-mono text-xs font-semibold text-[#181816] hover:bg-[#EFECE3] disabled:cursor-not-allowed disabled:opacity-35 sm:h-7 sm:w-7 dark:border-[#27272B] dark:bg-[#121214] dark:text-[#F3F2EE] dark:hover:bg-[#27272B]"
                >
                  -
                </button>
                <button
                  type="button"
                  aria-label="Increase probed mid"
                  onClick={() => adjustMid(1)}
                  disabled={mid >= sandboxHigh}
                  className="h-8 w-8 rounded-md border border-[#E4E0D5] bg-[#FAF9F5] font-mono text-xs font-semibold text-[#181816] hover:bg-[#EFECE3] disabled:cursor-not-allowed disabled:opacity-35 sm:h-7 sm:w-7 dark:border-[#27272B] dark:bg-[#121214] dark:text-[#F3F2EE] dark:hover:bg-[#27272B]"
                >
                  +
                </button>
              </div>

              {/* high */}
              <div className="flex items-center gap-1">
                <span className="font-mono text-[11px] font-semibold text-[#3E3B35] dark:text-[#D1CFC7]">
                  high={sandboxHigh}
                </span>
                <button
                  type="button"
                  aria-label="Decrease high boundary"
                  onClick={() => adjustHigh(-1)}
                  disabled={sandboxHigh <= sandboxLow}
                  className="h-8 w-8 rounded-md border border-[#E4E0D5] bg-[#FAF9F5] font-mono text-xs font-semibold text-[#181816] hover:bg-[#EFECE3] disabled:cursor-not-allowed disabled:opacity-35 sm:h-7 sm:w-7 dark:border-[#27272B] dark:bg-[#121214] dark:text-[#F3F2EE] dark:hover:bg-[#27272B]"
                >
                  -
                </button>
                <button
                  type="button"
                  aria-label="Increase high boundary"
                  onClick={() => adjustHigh(1)}
                  disabled={sandboxHigh >= MAX_INDEX}
                  className="h-8 w-8 rounded-md border border-[#E4E0D5] bg-[#FAF9F5] font-mono text-xs font-semibold text-[#181816] hover:bg-[#EFECE3] disabled:cursor-not-allowed disabled:opacity-35 sm:h-7 sm:w-7 dark:border-[#27272B] dark:bg-[#121214] dark:text-[#F3F2EE] dark:hover:bg-[#27272B]"
                >
                  +
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                playPointerClick();
                setSandboxLow(0);
                setSandboxHigh(MAX_INDEX);
                setCustomMid(null);
                setPreviewDirection("none");
              }}
              disabled={
                sandboxLow === 0 &&
                sandboxHigh === MAX_INDEX &&
                customMid === null &&
                previewDirection === "none"
              }
              className="rounded-md border border-[#E4E0D5] bg-[#FAF9F5] px-2.5 py-1 text-[11px] font-medium text-[#5C584F] hover:bg-[#EFECE3] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#27272B] dark:bg-[#121214] dark:text-[#9E9B93] dark:hover:bg-[#27272B]"
            >
              Reset 0..{MAX_INDEX}
            </button>
          </div>

          {/* Hypothetical Discard Slice Preview */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-[#5C584F] dark:text-[#9E9B93]">
              Preview discard slice:
            </span>
            {(
              [
                { id: "none", label: "Off" },
                { id: "greater", label: "If target > arr[mid]" },
                { id: "less", label: "If target < arr[mid]" },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => {
                  playPointerClick();
                  setPreviewDirection(option.id);
                }}
                className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition ${
                  previewDirection === option.id
                    ? "bg-amber-500/15 text-amber-800 ring-1 ring-amber-500/40 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-500/50"
                    : "border border-[#E4E0D5] bg-[#FAF9F5] text-[#5C584F] hover:bg-[#EFECE3] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#9E9B93] dark:hover:bg-[#27272B]"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
