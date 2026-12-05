"use client";

import { useId, useState } from "react";
import { WORKED_REFERENCE_SOLUTION } from "@/lib/tutor/concept-card";

type StepViewMode = "all" | 1 | 2 | 3;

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

const ARRAY = WORKED_REFERENCE_SOLUTION.array;
const TARGET = WORKED_REFERENCE_SOLUTION.target;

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
  const [viewMode, setViewMode] = useState<StepViewMode>("all");
  const markerUid = useId().replace(/:/g, "");

  const visibleSteps =
    viewMode === "all"
      ? STEP_SPECS
      : STEP_SPECS.filter((step) => step.iteration === viewMode);

  const arrowAccentId = `bisect-arrow-accent-${markerUid}`;
  const arrowHitId = `bisect-arrow-hit-${markerUid}`;

  return (
    <div className="space-y-3">
      {/* Header & Step View Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold tracking-wider text-[#181816] uppercase dark:text-[#F3F2EE]">
            Worked Trace Diagram (Target {TARGET})
          </span>
          <span className="rounded-md border border-emerald-600/30 bg-emerald-600/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300">
            3 checks · idx {WORKED_REFERENCE_SOLUTION.foundIndex}
          </span>
        </div>

        {/* All 3 Steps vs Single Step */}
        <div
          role="group"
          aria-label="Worked solution step filter"
          className="flex flex-wrap items-center gap-1"
        >
          {(
            [
              { id: "all", label: "All 3 Steps" },
              { id: 1, label: "Iter 1" },
              { id: 2, label: "Iter 2" },
              { id: 3, label: "Iter 3" },
            ] as const
          ).map((tab) => {
            const active = viewMode === tab.id;
            return (
              <button
                key={String(tab.id)}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#D95D24] ${
                  active
                    ? "bg-[#D95D24] text-white dark:bg-[#FF6B2B] dark:text-[#0B0B0C]"
                    : "border border-[#E4E0D5] bg-white text-[#5C584F] hover:text-[#181816] dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#9E9B93] dark:hover:text-[#F3F2EE]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Midpoint Progression Overview Strip (4 -> 6 -> 5) */}
      <div className="rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] px-3 py-2.5 dark:border-[#27272B] dark:bg-[#121214]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-semibold tracking-wider text-[#5C584F] uppercase dark:text-[#9E9B93]">
            Midpoint Progression
          </span>
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
            <span className="rounded-md border border-[#E4E0D5] bg-white px-2 py-0.5 text-[#3E3B35] dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#D1CFC7]">
              mid 4 (23)
            </span>
            <span
              aria-hidden="true"
              className="font-bold text-[#C84B16] dark:text-[#FF854D]"
            >
              ↷
            </span>
            <span className="rounded-md border border-[#E4E0D5] bg-white px-2 py-0.5 text-[#3E3B35] dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#D1CFC7]">
              mid 6 (38)
            </span>
            <span
              aria-hidden="true"
              className="font-bold text-emerald-700 dark:text-emerald-300"
            >
              ↷
            </span>
            <span className="rounded-md border border-emerald-600/35 bg-emerald-600/10 px-2 py-0.5 font-bold text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300">
              mid 5 (31) ✓
            </span>
          </div>
        </div>
      </div>

      {/* Shared SVG Marker Definitions (hidden 0x0 SVG) */}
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

      {/* Iteration Step Diagram Cards */}
      <div className="space-y-3">
        {visibleSteps.map((step) => {
          const isHit = step.iteration === 3;

          return (
            <div
              key={step.iteration}
              className={`animate-bisect-in rounded-xl border p-3 ${
                isHit
                  ? "border-emerald-600/35 bg-emerald-600/5 dark:border-emerald-500/35 dark:bg-emerald-500/8"
                  : "border-[#E4E0D5] bg-[#FAF9F5] dark:border-[#27272B] dark:bg-[#121214]"
              }`}
            >
              {/* Step Meta Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${
                      isHit
                        ? "bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#0B0B0C]"
                        : "bg-[#181816] text-[#FAF9F5] dark:bg-[#F3F2EE] dark:text-[#0B0B0C]"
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

              {/* Curved Boundary-Movement SVG Arc aligned to 9 columns */}
              {step.arrow && (
                <div className="mt-2">
                  <svg
                    viewBox="0 0 900 58"
                    className="h-11 w-full overflow-visible sm:h-12"
                    role="img"
                    aria-label={step.arrow.label}
                  >
                    {(() => {
                      const x1 = colCenterX(step.arrow.fromIndex);
                      const x2 = colCenterX(step.arrow.toIndex);
                      const midX = (x1 + x2) / 2;
                      const clampedMidX = Math.max(92, Math.min(808, midX));
                      const isAccent = step.arrow.tone === "accent";

                      return (
                        <>
                          <path
                            d={`M ${x1} 52 Q ${midX} ${step.arrow.curveY + 12} ${x2} 50`}
                            fill="none"
                            strokeWidth="3"
                            strokeDasharray={isHit ? undefined : "6 4"}
                            markerEnd={`url(#${isAccent ? arrowAccentId : arrowHitId})`}
                            className={
                              isAccent
                                ? "stroke-[#D95D24] dark:stroke-[#FF6B2B]"
                                : "stroke-emerald-600 dark:stroke-emerald-400"
                            }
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
                            {step.arrow.label}
                          </text>
                        </>
                      );
                    })()}
                  </svg>
                </div>
              )}

              {/* 9-Cell Visual Array State */}
              <div className="mt-1 grid grid-cols-9 gap-1">
                {ARRAY.map((val, idx) => {
                  const isPrevDropped = step.previouslyEliminated.includes(idx);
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
                                  : "bg-[#181816] text-[#FAF9F5] dark:bg-[#F3F2EE] dark:text-[#0B0B0C]"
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
                                  ? "border-[#E4E0D5]/60 bg-[#EFECE3]/60 opacity-30 dark:border-[#27272B]/50 dark:bg-[#0B0B0C]"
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

      {/* Ultra-Scannable Rule Takeaway Pills */}
      <div className="grid gap-2 sm:grid-cols-3">
        {RULE_TAKEAWAYS.map((rule) => (
          <div
            key={rule.title}
            className="rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] px-3 py-2 dark:border-[#27272B] dark:bg-[#121214]"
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
