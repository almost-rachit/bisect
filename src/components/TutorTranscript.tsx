"use client";

import { WorkedSolutionDiagram } from "@/components/WorkedSolutionDiagram";
import { BINARY_SEARCH_CONCEPT_CARD } from "@/lib/tutor/concept-card";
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
    <div className="space-y-5" aria-live="polite">
      {messages.map((message) => {
        if (message.role === "learner") {
          const isEmpty = message.content.trim().length === 0;
          return (
            <article
              key={message.id}
              className="animate-bisect-in ml-auto max-w-[92%] rounded-2xl border border-[#D94E2A]/25 bg-[#ECDBBA]/45 p-5 shadow-2xs backdrop-blur-md sm:max-w-[85%] sm:p-6 dark:border-[#F2613F]/30 dark:bg-[#481E14]/35"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-[#181816] dark:text-[#F3F2EE]">
                  Your Attempt
                </span>
                <span className="font-mono text-[11px] font-medium text-[#C84B16] dark:text-[#FF854D]">
                  Turn {message.turnNumber} / 3
                </span>
              </div>
              <p
                className={`mt-2.5 whitespace-pre-wrap text-[15px] leading-relaxed ${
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
            className={`bisect-glass animate-bisect-in rounded-2xl border p-5 shadow-2xs sm:p-6 ${kindMeta.borderClass}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2.5">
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
                    Offline Fallback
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
              <p className="mt-2.5 text-xs text-red-700 dark:text-red-300">
                Gemini was temporarily unavailable; deterministic Concept Card
                guidance was used for this turn.
              </p>
            )}

            {kind === "worked_solution" ? (
              <div className="mt-4 space-y-4">
                <p className="max-w-[68ch] text-[15px] leading-relaxed text-[#2F2E2A] dark:text-[#E2E0D8]">
                  {extractWorkedIntro(cleanedContent)}
                </p>
                <WorkedSolutionDiagram />
              </div>
            ) : kind === "welcome" ? (
              <div className="mt-3 space-y-4">
                <div className="max-w-[68ch] whitespace-pre-wrap text-[15px] leading-relaxed text-[#2F2E2A] dark:text-[#E2E0D8]">
                  {cleanedContent}
                </div>
                <div
                  aria-label="Practice problem array overview"
                  className="space-y-2.5 pt-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-[#7A7467] uppercase dark:text-[#8A877F]">
                      Sorted Array (0-Indexed)
                    </span>
                    <span className="rounded-md bg-[#D94E2A]/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#9B3922] dark:bg-[#F2613F]/15 dark:text-[#FDBA74]">
                      Target: {BINARY_SEARCH_CONCEPT_CARD.target}
                    </span>
                  </div>
                  <div className="grid grid-cols-9 gap-1 sm:gap-1.5">
                    {BINARY_SEARCH_CONCEPT_CARD.array.map((value, idx) => (
                      <div key={idx} className="flex flex-col items-center">
                        <div className="flex w-full items-center justify-center rounded-lg border border-stone-900/10 bg-[#FAF8F4] py-1.5 font-mono text-xs font-semibold text-[#181816] sm:text-sm dark:border-white/10 dark:bg-[#121214] dark:text-[#F3F2EE]">
                          {value}
                        </div>
                        <span className="mt-1 font-mono text-[10px] text-[#7A7467] dark:text-[#8A877F]">
                          {idx}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-3 max-w-[68ch] whitespace-pre-wrap text-[15px] leading-relaxed text-[#2F2E2A] dark:text-[#E2E0D8]">
                {cleanedContent}
              </div>
            )}
          </article>
        );
      })}

      {isSubmitting && (
        <div className="animate-bisect-in flex items-center gap-3 rounded-2xl border border-[#E4E0D5] bg-white p-5 text-sm text-[#5C584F] shadow-2xs sm:p-6 dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#C5C2B8]">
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
