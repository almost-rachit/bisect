"use client";

import { useState } from "react";
import type { TutorApiResponse, TutorRunState } from "@/types/tutor";

interface StateDebuggerPanelProps {
  runState: TutorRunState;
  lastMeta: TutorApiResponse["meta"] | null;
}

export function StateDebuggerPanel({
  runState,
  lastMeta,
}: StateDebuggerPanelProps) {
  const [isOpen, setIsOpen] = useState(false);

  const clarificationUsed = runState.clarificationsUsed > 0;
  const workedSolutionRevealed = Boolean(
    runState.outcome?.workedSolutionRevealed,
  );
  const usedFallback = Boolean(lastMeta?.usedFallback);
  const effectiveHintCap = clarificationUsed ? 1 : runState.maxHints;

  const entries = [
    {
      label: "turnsUsed",
      value: `${runState.turnsUsed} / ${runState.maxTurns}`,
      tone: "text-[#181816] dark:text-[#F3F2EE]",
    },
    {
      label: "hintsUsed",
      value: `${runState.hintsUsed} / ${runState.maxHints} (cap: ${effectiveHintCap})`,
      tone: "text-[#181816] dark:text-[#F3F2EE]",
    },
    {
      label: "clarificationUsed",
      value: clarificationUsed ? "true (1 / 1)" : "false (0 / 1)",
      tone: clarificationUsed
        ? "text-amber-700 dark:text-amber-300"
        : "text-[#5C584F] dark:text-[#C5C2B8]",
    },
    {
      label: "status",
      value: runState.status,
      tone:
        runState.status === "completed"
          ? "text-[#C84B16] dark:text-[#FF854D]"
          : "text-emerald-700 dark:text-emerald-300",
    },
    {
      label: "workedSolutionRevealed",
      value: String(workedSolutionRevealed),
      tone: workedSolutionRevealed
        ? "text-[#C84B16] dark:text-[#FF854D]"
        : "text-[#5C584F] dark:text-[#C5C2B8]",
    },
    {
      label: "usedFallback",
      value: String(usedFallback),
      tone: usedFallback
        ? "text-red-700 dark:text-red-300"
        : "text-[#5C584F] dark:text-[#C5C2B8]",
    },
  ] as const;

  return (
    <section
      aria-label="State and Turn Debugger"
      className="rounded-2xl border border-[#E4E0D5] bg-white shadow-2xs dark:border-[#27272B] dark:bg-[#17171A]"
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="bisect-state-debugger-body"
        className="flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition hover:bg-[#FAF9F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95D24] dark:hover:bg-[#121214]"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-semibold text-[#181816] dark:text-[#F3F2EE]">
            State &amp; Turn Debugger
          </span>
          <span className="rounded-md border border-[#E4E0D5] bg-[#FAF9F5] px-2 py-0.5 font-mono text-[11px] text-[#5C584F] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#9E9B93]">
            turn {runState.turnsUsed}/{runState.maxTurns} · hints{" "}
            {runState.hintsUsed}/{effectiveHintCap} · {runState.status}
          </span>
        </div>
        <span className="text-xs font-semibold text-[#C84B16] dark:text-[#FF854D]">
          {isOpen ? "Hide" : "Inspect"}
        </span>
      </button>

      {isOpen && (
        <div
          id="bisect-state-debugger-body"
          className="animate-bisect-in border-t border-[#E4E0D5] px-4 pt-3 pb-4 dark:border-[#27272B]"
        >
          <div className="grid gap-2 sm:grid-cols-2">
            {entries.map((entry) => (
              <div
                key={entry.label}
                className="rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] px-3 py-2 dark:border-[#27272B] dark:bg-[#121214]"
              >
                <p className="font-mono text-[10px] font-medium text-[#7A7467] dark:text-[#8A877F]">
                  {entry.label}
                </p>
                <p
                  className={`mt-0.5 font-mono text-xs font-semibold ${entry.tone}`}
                >
                  {entry.value}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-3 space-y-1.5 rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] px-3 py-2.5 text-[11px] leading-relaxed text-[#5C584F] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#C5C2B8]">
            <p>
              <strong className="font-semibold text-[#181816] dark:text-[#F3F2EE]">
                Clarification cap rule:
              </strong>{" "}
              {clarificationUsed
                ? "A neutral clarification was used in this run, so remaining hints are capped at 1."
                : "Up to 1 neutral clarification is allowed before hints begin; using it caps remaining hints at 1."}
            </p>
            {(lastMeta?.evaluationClassification || lastMeta?.model) && (
              <p className="font-mono text-[11px] text-[#7A7467] dark:text-[#8A877F]">
                {lastMeta?.evaluationClassification
                  ? `classification: ${lastMeta.evaluationClassification}`
                  : ""}
                {lastMeta?.evaluationClassification && lastMeta?.model
                  ? " · "
                  : ""}
                {lastMeta?.model ? `model: ${lastMeta.model}` : ""}
              </p>
            )}
            {runState.detectedGaps.length > 0 && (
              <p className="font-mono text-[11px] text-[#7A7467] dark:text-[#8A877F]">
                detectedGaps: {runState.detectedGaps.join(", ")}
              </p>
            )}
            {lastMeta?.fallbackReason && (
              <p className="font-mono text-[11px] text-red-700 dark:text-red-300">
                fallbackReason: {lastMeta.fallbackReason}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
