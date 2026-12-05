"use client";

import { useEffect, useState } from "react";
import { WorkedSolutionDiagram } from "@/components/WorkedSolutionDiagram";
import { WORKED_REFERENCE_SOLUTION } from "@/lib/tutor/concept-card";
import { formatDuration } from "@/types/history";
import type {
  CompletionReason,
  TutorRunOutcome,
  UnderstandingLabel,
} from "@/types/tutor";

interface RunSummaryCardProps {
  outcome: TutorRunOutcome;
  turnsUsed: number;
  hintsUsed: number;
  elapsedSeconds: number;
  isSubmitting: boolean;
  onStartNewRun: () => void;
}

type CodeLanguage = "javascript" | "python" | "cpp" | "java";

const CODE_SNIPPETS: Record<
  CodeLanguage,
  { label: string; code: string }
> = {
  javascript: {
    label: "JavaScript",
    code: `function binarySearch(arr, target) {
  let low = 0;
  let high = arr.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (arr[mid] === target) {
      return mid;
    } else if (target > arr[mid]) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return -1;
}

// Practice example:
// binarySearch([3, 8, 12, 17, 23, 31, 38, 42, 56], 31); // 5`,
  },
  python: {
    label: "Python",
    code: `def binary_search(arr, target):
    low = 0
    high = len(arr) - 1

    while low <= high:
        mid = (low + high) // 2  # floor((low + high) / 2)
        if arr[mid] == target:
            return mid
        elif target > arr[mid]:
            low = mid + 1
        else:
            high = mid - 1

    return -1

# Practice example:
# binary_search([3, 8, 12, 17, 23, 31, 38, 42, 56], 31) -> 5`,
  },
  cpp: {
    label: "C++",
    code: `#include <vector>

int binarySearch(const std::vector<int>& arr, int target) {
    int low = 0;
    int high = static_cast<int>(arr.size()) - 1;

    while (low <= high) {
        int mid = low + (high - low) / 2; // floor((low + high) / 2)
        if (arr[mid] == target) {
            return mid;
        } else if (target > arr[mid]) {
            low = mid + 1;
        } else {
            high = mid - 1;
        }
    }

    return -1;
}`,
  },
  java: {
    label: "Java",
    code: `public class BinarySearch {
    public static int binarySearch(int[] arr, int target) {
        int low = 0;
        int high = arr.length - 1;

        while (low <= high) {
            int mid = low + (high - low) / 2; // floor((low + high) / 2)
            if (arr[mid] == target) {
                return mid;
            } else if (target > arr[mid]) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }

        return -1;
    }
}`,
  },
};

const LABEL_STYLES: Record<
  UnderstandingLabel,
  { badge: string; accentBorder: string; dot: string }
> = {
  "Demonstrated Understanding": {
    badge:
      "border-emerald-600/35 bg-emerald-600/10 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300",
    accentBorder: "border-emerald-600/35 dark:border-emerald-500/35",
    dot: "bg-emerald-600 dark:bg-emerald-400",
  },
  Developing: {
    badge:
      "border-amber-500/40 bg-amber-500/12 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300",
    accentBorder: "border-amber-500/35 dark:border-amber-500/35",
    dot: "bg-amber-600 dark:bg-amber-400",
  },
  "Getting Started": {
    badge:
      "border-[#D95D24]/35 bg-[#D95D24]/10 text-[#B44112] dark:border-[#FF6B2B]/40 dark:bg-[#FF6B2B]/15 dark:text-[#FF854D]",
    accentBorder: "border-[#D95D24]/35 dark:border-[#FF6B2B]/35",
    dot: "bg-[#D95D24] dark:bg-[#FF6B2B]",
  },
};

const COMPLETION_REASON_TEXT: Record<CompletionReason, string> = {
  solved: "Completed by demonstrating sound Binary Search reasoning",
  max_turns_reached: "Completed after reaching the 3-turn run limit",
  show_solution: "Completed via explicit Show Solution request",
};

function buildSolutionMarkdown(
  outcome: TutorRunOutcome,
  turnsUsed: number,
  hintsUsed: number,
  elapsedSeconds: number,
): string {
  const sol = outcome.workedSolution ?? WORKED_REFERENCE_SOLUTION;
  const rows = sol.iterations
    .map(
      (it) =>
        `| ${it.iteration} | ${it.low} | ${it.high} | ${it.mid} | ${it.midValue} | ${it.comparison} | ${it.action} |`,
    )
    .join("\n");

  return `# Bisect — Binary Search Study Summary

## Practice Problem
- **Sorted Array:** \`[${sol.array.join(", ")}]\`
- **Target:** \`${sol.target}\`

## Understanding Summary
- **Understanding Label:** ${outcome.understandingLabel}
- **Run Progress:** ${turnsUsed} / 3 turns, ${hintsUsed} / 2 hints
- **Time Taken:** ${formatDuration(elapsedSeconds)}
- **Evidence:** ${outcome.labelExplanation}
- **Personalised Next Step:** ${outcome.nextStepRecommendation}

## Worked Reference Trace
| Iteration | low | high | mid | arr[mid] | Comparison | Action |
| --- | --- | --- | --- | --- | --- | --- |
${rows}

- **Middle Elements Inspected:** ${sol.middleElementsInspected}
- **Found Index:** ${sol.foundIndex}
- **Search Successful:** ${sol.searchSuccessful ? "Yes" : "No"}

${sol.summaryExplanation}
`;
}

export function RunSummaryCard({
  outcome,
  turnsUsed,
  hintsUsed,
  elapsedSeconds,
  isSubmitting,
  onStartNewRun,
}: RunSummaryCardProps) {
  const [selectedLang, setSelectedLang] = useState<CodeLanguage>("javascript");
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (!copiedCode) return;
    const timer = window.setTimeout(() => setCopiedCode(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copiedCode]);

  const style = LABEL_STYLES[outcome.understandingLabel];
  const worked = outcome.workedSolution;

  const handleDownloadSolution = () => {
    const markdown = buildSolutionMarkdown(
      outcome,
      turnsUsed,
      hintsUsed,
      elapsedSeconds,
    );
    const blob = new Blob([markdown], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "bisect-binary-search-solution.md";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(CODE_SNIPPETS[selectedLang].code);
      setCopiedCode(true);
    } catch {
      setCopiedCode(false);
    }
  };

  return (
    <section
      aria-label="End of Run Understanding Summary"
      className={`animate-bisect-in rounded-2xl border bg-white p-5 shadow-xs sm:p-6 dark:bg-[#17171A] ${style.accentBorder}`}
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4E0D5] pb-4 dark:border-[#27272B]">
        <div>
          <p className="text-[11px] font-semibold tracking-widest text-[#7A7467] uppercase dark:text-[#8A877F]">
            Understanding Summary
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-sm font-semibold ${style.badge}`}
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${style.dot}`}
              />
              {outcome.understandingLabel}
            </span>
            <span className="font-mono text-xs text-[#5C584F] dark:text-[#9E9B93]">
              {turnsUsed}/3 turns · {hintsUsed}/2 hints ·{" "}
              <strong className="text-[#181816] dark:text-[#F3F2EE]">
                {formatDuration(elapsedSeconds)}
              </strong>
            </span>
          </div>
          <p className="mt-2 text-xs text-[#5C584F] dark:text-[#9E9B93]">
            {COMPLETION_REASON_TEXT[outcome.completionReason]}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadSolution}
            className="inline-flex items-center justify-center rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] px-3.5 py-2 text-xs font-semibold text-[#181816] transition hover:bg-[#EFECE3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95D24] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#F3F2EE] dark:hover:bg-[#222226]"
          >
            Download Solution (.md)
          </button>

          <button
            type="button"
            onClick={onStartNewRun}
            disabled={isSubmitting}
            className="inline-flex items-center justify-center rounded-xl bg-[#D95D24] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#C84B16] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95D24] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#FF6B2B] dark:text-[#0B0B0C] dark:hover:bg-[#FF854D]"
          >
            {isSubmitting ? "Resetting…" : "Start New Run"}
          </button>
        </div>
      </div>

      {/* Evidence + Personalised Next Step */}
      <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
        <div className="rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] p-4 dark:border-[#27272B] dark:bg-[#121214]">
          <h3 className="text-xs font-semibold tracking-wide text-[#5C584F] uppercase dark:text-[#9E9B93]">
            Understanding Evidence
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#181816] dark:text-[#F3F2EE]">
            {outcome.labelExplanation}
          </p>
        </div>

        <div className="rounded-xl border border-[#D95D24]/30 bg-[#D95D24]/8 p-4 dark:border-[#FF6B2B]/35 dark:bg-[#FF6B2B]/10">
          <h3 className="text-xs font-semibold tracking-wide text-[#B44112] uppercase dark:text-[#FF854D]">
            Personalised Next Step
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#181816] dark:text-[#F3F2EE]">
            {outcome.nextStepRecommendation}
          </p>
        </div>
      </div>

      {/* Worked Reference Solution Diagram (when revealed) */}
      {outcome.workedSolutionRevealed && worked && (
        <div className="mt-5 rounded-xl border border-[#E4E0D5] bg-white p-4 dark:border-[#27272B] dark:bg-[#17171A]">
          <WorkedSolutionDiagram />
        </div>
      )}

      {/* Post-Completion Multi-Language Reference Code (Copy to IDE) */}
      <div className="mt-5 rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] p-4 dark:border-[#27272B] dark:bg-[#121214]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold tracking-wide text-[#181816] uppercase dark:text-[#F3F2EE]">
              Reference Implementation (Copy to IDE)
            </h3>
            <p className="mt-0.5 text-[11px] text-[#5C584F] dark:text-[#9E9B93]">
              Iterative Binary Search returning 0-based index or -1 (no in-app
              execution)
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopyCode}
            className="rounded-lg border border-[#E4E0D5] bg-white px-3 py-1.5 text-xs font-semibold text-[#181816] transition hover:bg-[#EFECE3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95D24] dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#F3F2EE] dark:hover:bg-[#222226]"
          >
            {copiedCode ? "Copied ✓" : "Copy Code"}
          </button>
        </div>

        {/* Language Tabs */}
        <div
          role="tablist"
          aria-label="Reference code languages"
          className="mt-3 flex flex-wrap gap-1.5"
        >
          {(Object.keys(CODE_SNIPPETS) as CodeLanguage[]).map((lang) => {
            const active = selectedLang === lang;
            return (
              <button
                key={lang}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setSelectedLang(lang);
                  setCopiedCode(false);
                }}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? "bg-[#D95D24] text-white dark:bg-[#FF6B2B] dark:text-[#0B0B0C]"
                    : "border border-[#E4E0D5] bg-white text-[#5C584F] hover:text-[#181816] dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#9E9B93] dark:hover:text-[#F3F2EE]"
                }`}
              >
                {CODE_SNIPPETS[lang].label}
              </button>
            );
          })}
        </div>

        <pre className="mt-3 overflow-x-auto rounded-xl border border-[#E4E0D5] bg-[#181816] p-3.5 font-mono text-xs leading-relaxed text-[#FAF9F5] dark:border-[#27272B] dark:bg-[#0B0B0C] dark:text-[#F3F2EE]">
          <code>{CODE_SNIPPETS[selectedLang].code}</code>
        </pre>
      </div>
    </section>
  );
}
