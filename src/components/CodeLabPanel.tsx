"use client";

import { useState, type KeyboardEvent } from "react";
import {
  CODE_LAB_STARTER,
  runBinarySearchTests,
  SECTION_F_TEST_CASES,
  type CodeRunOutcome,
} from "@/lib/code-runner";
import { playCompletionChime, playPointerClick } from "@/lib/sound";

interface CodeLabPanelProps {
  code: string;
  onCodeChange: (value: string) => void;
  outcome: CodeRunOutcome | null;
  onOutcomeChange: (outcome: CodeRunOutcome | null) => void;
  onBackToTutor: () => void;
}

export function CodeLabPanel({
  code,
  onCodeChange,
  outcome,
  onOutcomeChange,
  onBackToTutor,
}: CodeLabPanelProps) {
  const [isRunning, setIsRunning] = useState(false);

  const handleEditorKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Tab") {
      event.preventDefault();
      const target = event.currentTarget;
      const start = target.selectionStart ?? 0;
      const end = target.selectionEnd ?? 0;
      const updated = `${code.slice(0, start)}  ${code.slice(end)}`;
      onCodeChange(updated);
      requestAnimationFrame(() => {
        target.selectionStart = start + 2;
        target.selectionEnd = start + 2;
      });
    }
  };

  const handleRunTests = async () => {
    if (isRunning) return;
    playPointerClick();
    setIsRunning(true);

    try {
      const result = await runBinarySearchTests(code);
      onOutcomeChange(result);
      if (result.ok && result.passedCount === result.totalCount) {
        playCompletionChime();
      }
    } finally {
      setIsRunning(false);
    }
  };

  const handleResetStarter = () => {
    playPointerClick();
    onCodeChange(CODE_LAB_STARTER);
    onOutcomeChange(null);
  };

  const allPassed = Boolean(
    outcome?.ok && outcome.passedCount === outcome.totalCount,
  );

  return (
    <section
      aria-label="Code Lab Optional Coding Extension"
      className="animate-bisect-in space-y-4"
    >
      {/* Code Lab Header Card */}
      <div className="rounded-2xl border border-[#E4E0D5] bg-white p-4 shadow-2xs sm:p-5 dark:border-[#27272B] dark:bg-[#17171A]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-[#181816] sm:text-lg dark:text-white">
                Code Lab
              </h1>
              <span className="rounded-full border border-[#D95D24]/30 bg-[#D95D24]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#B44112] dark:border-[#FF6B2B]/35 dark:bg-[#FF6B2B]/15 dark:text-[#FF854D]">
                Stretch · Client Web Worker
              </span>
            </div>
            <p className="mt-1 text-xs text-[#5C584F] dark:text-[#9E9B93]">
              Optional coding extension — the core tutor is fully assessable via
              written explanation without code.
            </p>
          </div>

          <button
            type="button"
            onClick={onBackToTutor}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] px-3 py-1.5 text-xs font-semibold text-[#181816] transition hover:bg-[#EFECE3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95D24] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#F3F2EE] dark:hover:bg-[#222226]"
          >
            ← Back to Tutor
          </button>
        </div>

        {/* JavaScript Editor */}
        <div className="mt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="codelab-js-editor"
              className="font-mono text-[11px] font-semibold tracking-wider text-[#5C584F] uppercase dark:text-[#9E9B93]"
            >
              JavaScript Sandbox (1000ms timeout · browser-isolated)
            </label>
            <span className="font-mono text-[11px] text-[#7A7467] dark:text-[#8A877F]">
              Tab inserts 2 spaces
            </span>
          </div>

          <textarea
            id="codelab-js-editor"
            spellCheck={false}
            rows={11}
            value={code}
            onChange={(e) => onCodeChange(e.target.value)}
            onKeyDown={handleEditorKeyDown}
            disabled={isRunning}
            className="mt-2 w-full resize-y rounded-xl border border-[#E4E0D5] bg-[#181816] px-4 py-3 font-mono text-xs leading-relaxed text-[#FAF9F5] placeholder:text-[#8A8477] focus:border-[#D95D24] focus:ring-2 focus:ring-[#D95D24]/25 focus:outline-none disabled:opacity-60 dark:border-[#27272B] dark:bg-[#0B0B0C] dark:text-[#F3F2EE] dark:focus:border-[#FF6B2B] dark:focus:ring-[#FF6B2B]/25"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#5C584F] dark:text-[#9E9B93]">
              Runs strictly in a browser Web Worker — your active tutoring run
              and timer stay untouched.
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleResetStarter}
                disabled={isRunning}
                className="rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] px-3.5 py-2 text-xs font-semibold text-[#3E3B35] transition hover:bg-[#EFECE3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95D24] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#27272B] dark:bg-[#121214] dark:text-[#D1CFC7] dark:hover:bg-[#222226]"
              >
                Reset Starter Code
              </button>

              <button
                type="button"
                onClick={() => void handleRunTests()}
                disabled={isRunning}
                className="inline-flex items-center justify-center rounded-xl bg-[#D95D24] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#C84B16] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95D24] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#FF6B2B] dark:text-[#0B0B0C] dark:hover:bg-[#FF854D]"
              >
                {isRunning ? "Running…" : "Run 6 Tests"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Timeout or Syntax/Runtime Error Alert */}
      {outcome && !outcome.ok && outcome.error && (
        <div
          role="alert"
          className={`animate-bisect-in rounded-2xl border px-4 py-3 text-xs font-medium ${
            outcome.timedOut
              ? "border-amber-500/40 bg-amber-500/12 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200"
              : "border-red-600/30 bg-red-600/10 text-red-800 dark:border-red-500/35 dark:bg-red-500/15 dark:text-red-200"
          }`}
        >
          <span className="font-mono font-bold">
            {outcome.timedOut ? "TIMEOUT: " : "ERROR: "}
          </span>
          {outcome.error}
        </div>
      )}

      {/* Test Results Table */}
      <div className="rounded-2xl border border-[#E4E0D5] bg-white p-4 shadow-2xs sm:p-5 dark:border-[#27272B] dark:bg-[#17171A]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold tracking-wider text-[#181816] uppercase dark:text-[#F3F2EE]">
            Verification Suite (6 Test Cases)
          </h2>

          {outcome?.ok ? (
            <span
              className={`rounded-full border px-3 py-0.5 font-mono text-xs font-semibold ${
                allPassed
                  ? "border-emerald-600/35 bg-emerald-600/10 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300"
                  : "border-[#D95D24]/35 bg-[#D95D24]/10 text-[#B44112] dark:border-[#FF6B2B]/40 dark:bg-[#FF6B2B]/15 dark:text-[#FF854D]"
              }`}
            >
              {outcome.passedCount} / {outcome.totalCount} Passed
            </span>
          ) : (
            <span className="rounded-full border border-[#E4E0D5] bg-[#FAF9F5] px-3 py-0.5 font-mono text-xs font-medium text-[#5C584F] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#9E9B93]">
              Not Run Yet
            </span>
          )}
        </div>

        <div className="mt-3 overflow-x-auto rounded-xl border border-[#E4E0D5] dark:border-[#27272B]">
          <table className="w-full min-w-[560px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E4E0D5] bg-[#F4F2EC] text-[11px] font-semibold tracking-wide text-[#5C584F] uppercase dark:border-[#27272B] dark:bg-[#121214] dark:text-[#9E9B93]">
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">Input Array</th>
                <th className="px-3 py-2">Target</th>
                <th className="px-3 py-2">Expected</th>
                <th className="px-3 py-2">Actual</th>
                <th className="px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E0D5]/70 bg-white dark:divide-[#27272B] dark:bg-[#17171A]">
              {SECTION_F_TEST_CASES.map((tc) => {
                const row = outcome?.ok
                  ? outcome.results.find((r) => r.id === tc.id)
                  : undefined;

                return (
                  <tr
                    key={tc.id}
                    className="text-[#3E3B35] dark:text-[#D1CFC7]"
                  >
                    <td className="whitespace-nowrap px-3 py-2 font-mono font-semibold text-[#181816] dark:text-[#F3F2EE]">
                      {tc.id}
                    </td>
                    <td className="px-3 py-2 font-mono text-[11px]">
                      [{tc.arr.join(", ")}]
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono font-semibold">
                      {tc.target}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono font-semibold text-[#C84B16] dark:text-[#FF854D]">
                      {tc.expected}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono">
                      {row ? row.actual : "—"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      {row ? (
                        <span
                          className={`inline-block rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${
                            row.passed
                              ? "border-emerald-600/35 bg-emerald-600/10 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300"
                              : "border-red-600/30 bg-red-600/10 text-red-700 dark:border-red-500/35 dark:bg-red-500/15 dark:text-red-300"
                          }`}
                        >
                          {row.passed ? "PASS" : "FAIL"}
                        </span>
                      ) : (
                        <span className="font-mono text-[11px] text-[#7A7467] dark:text-[#8A877F]">
                          Pending
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
