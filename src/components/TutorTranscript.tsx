"use client";

import { WorkedSolutionDiagram } from "@/components/WorkedSolutionDiagram";
import type { TutorMessage, TutorResponseKind } from "@/types/tutor";

interface TutorTranscriptProps {
  messages: readonly TutorMessage[];
  isSubmitting: boolean;
}

const FALLBACK_PREFIX =
  "[Fallback Mode — Gemini AI temporarily unavailable]";

const RESPONSE_KIND_META: Record<
  TutorResponseKind,
  { label: string; badgeClass: string; borderClass: string }
> = {
  welcome: {
    label: "Challenge Prompt",
    badgeClass:
      "border-[#D95D24]/30 bg-[#D95D24]/10 text-[#B44112] dark:border-[#FF6B2B]/35 dark:bg-[#FF6B2B]/15 dark:text-[#FF854D]",
    borderClass: "border-[#E4E0D5] dark:border-[#27272B]",
  },
  clarification: {
    label: "Neutral Clarification (No Hint Used)",
    badgeClass:
      "border-stone-300 bg-[#F4F2EC] text-[#3E3B35] dark:border-[#34343B] dark:bg-[#121214] dark:text-[#D1CFC7]",
    borderClass: "border-[#D6D0C1] dark:border-[#34343B]",
  },
  hint_1: {
    label: "Hint 1 of 2",
    badgeClass:
      "border-amber-500/35 bg-amber-500/12 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300",
    borderClass: "border-amber-500/35 dark:border-amber-500/35",
  },
  hint_2: {
    label: "Hint 2 of 2",
    badgeClass:
      "border-amber-600/45 bg-amber-500/20 text-amber-900 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200",
    borderClass: "border-amber-600/45 dark:border-amber-500/45",
  },
  redirect: {
    label: "Focus Redirect (No Hint Used)",
    badgeClass:
      "border-[#E4E0D5] bg-[#F4F2EC] text-[#5C584F] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#9E9B93]",
    borderClass: "border-[#E4E0D5] dark:border-[#27272B]",
  },
  correct: {
    label: "Reasoning Verified",
    badgeClass:
      "border-emerald-600/35 bg-emerald-600/10 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300",
    borderClass: "border-emerald-600/35 dark:border-emerald-500/35",
  },
  worked_solution: {
    label: "Worked Reference Solution",
    badgeClass:
      "border-[#D95D24]/35 bg-[#D95D24]/10 text-[#B44112] dark:border-[#FF6B2B]/40 dark:bg-[#FF6B2B]/15 dark:text-[#FF854D]",
    borderClass: "border-[#D95D24]/35 dark:border-[#FF6B2B]/35",
  },
};

function stripFallbackPrefix(content: string): string {
  if (content.startsWith(FALLBACK_PREFIX)) {
    return content.slice(FALLBACK_PREFIX.length).trimStart();
  }
  return content;
}

function extractWorkedIntro(cleanedContent: string): string {
  const firstBreak = cleanedContent.indexOf("\n\n");
  if (firstBreak === -1) {
    return "Visual step-by-step trace for finding target 31:";
  }
  return cleanedContent.slice(0, firstBreak).trim();
}

export function TutorTranscript({
  messages,
  isSubmitting,
}: TutorTranscriptProps) {
  return (
    <div className="space-y-3" aria-live="polite">
      {messages.map((message) => {
        if (message.role === "learner") {
          const isEmpty = message.content.trim().length === 0;
          return (
            <article
              key={message.id}
              className="animate-bisect-in ml-auto max-w-[92%] rounded-2xl border border-[#D95D24]/25 bg-[#F4F2EC] px-4 py-3.5 sm:max-w-[88%] dark:border-[#FF6B2B]/30 dark:bg-[#121214]"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-[#181816] dark:text-[#F3F2EE]">
                  Your Attempt
                </span>
                <span className="rounded-full border border-[#D95D24]/25 bg-white px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#C84B16] dark:border-[#FF6B2B]/35 dark:bg-[#17171A] dark:text-[#FF854D]">
                  Turn {message.turnNumber} / 3
                </span>
              </div>
              <p
                className={`mt-2 whitespace-pre-wrap text-sm leading-relaxed ${
                  isEmpty
                    ? "italic text-[#7A7467] dark:text-[#8A877F]"
                    : "text-[#181816] dark:text-[#F3F2EE]"
                }`}
              >
                {isEmpty
                  ? "(Empty submission — consumed 1 turn)"
                  : message.content}
              </p>
            </article>
          );
        }

        const kind = message.responseKind ?? "welcome";
        const kindMeta = RESPONSE_KIND_META[kind];
        const cleanedContent = stripFallbackPrefix(message.content);

        return (
          <article
            key={message.id}
            className={`animate-bisect-in rounded-2xl border bg-white px-4 py-4 shadow-2xs sm:px-5 dark:bg-[#17171A] ${kindMeta.borderClass}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#181816] dark:text-[#F3F2EE]">
                  Bisect Tutor
                </span>
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${kindMeta.badgeClass}`}
                >
                  {kindMeta.label}
                </span>
                {message.isFallback && (
                  <span
                    title="Gemini was temporarily unavailable; deterministic Concept Card guidance was used."
                    className="inline-flex items-center gap-1 rounded-full border border-red-600/30 bg-red-600/10 px-2.5 py-0.5 text-[11px] font-medium text-red-700 dark:border-red-400/35 dark:bg-red-500/15 dark:text-red-300"
                  >
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-red-600 dark:bg-red-400"
                    />
                    Offline Fallback · Gemini Unavailable
                  </span>
                )}
              </div>
              {message.turnNumber > 0 && (
                <span className="font-mono text-[11px] text-[#7A7467] dark:text-[#8A877F]">
                  After Turn {message.turnNumber}
                </span>
              )}
            </div>

            {message.isFallback && (
              <p className="mt-2 rounded-lg border border-red-600/20 bg-red-600/5 px-2.5 py-1 text-[11px] text-red-800 dark:border-red-400/25 dark:bg-red-500/10 dark:text-red-200">
                Gemini was temporarily unavailable; deterministic Concept Card guidance was used for this turn.
              </p>
            )}

            {kind === "worked_solution" ? (
              <div className="mt-3 space-y-3">
                <p className="max-w-[70ch] text-sm leading-relaxed text-[#2F2E2A] dark:text-[#E2E0D8]">
                  {extractWorkedIntro(cleanedContent)}
                </p>
                <WorkedSolutionDiagram />
              </div>
            ) : (
              <div className="mt-2.5 max-w-[70ch] whitespace-pre-wrap text-sm leading-relaxed text-[#2F2E2A] dark:text-[#E2E0D8]">
                {cleanedContent}
              </div>
            )}
          </article>
        );
      })}

      {isSubmitting && (
        <div className="animate-bisect-in flex items-center gap-3 rounded-2xl border border-[#E4E0D5] bg-white px-4 py-3.5 text-sm text-[#5C584F] shadow-2xs dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#C5C2B8]">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#D95D24]/60 dark:bg-[#FF6B2B]/60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#D95D24] dark:bg-[#FF6B2B]" />
          </span>
          <span>Evaluating your Binary Search reasoning…</span>
        </div>
      )}
    </div>
  );
}
