"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { playPointerClick } from "@/lib/sound";
import { BINARY_SEARCH_CONCEPT_CARD } from "@/lib/tutor/concept-card";

type WorkbenchTab = "scratchpad" | "calculator" | "concept";

interface WorkbenchPaneProps {
  notes: string;
  onNotesChange: (value: string) => void;
  onClearNotes: () => void;
  onInsertNotesIntoAnswer: (text: string) => void;
  canInsertNotes: boolean;
}

const ARRAY = BINARY_SEARCH_CONCEPT_CARD.array;
const TARGET = BINARY_SEARCH_CONCEPT_CARD.target;
const MAX_INDEX = ARRAY.length - 1;

const SCRATCHPAD_CHIPS = [
  "low = ",
  "high = ",
  "mid = floor((low + high) / 2)",
  "arr[mid]",
  "low = mid + 1",
  "high = mid - 1",
  "low > high",
] as const;

interface ConceptEntry {
  id: string;
  category: "Rule" | "Formula" | "Complexity" | "Checkpoint";
  title: string;
  body: string;
  keywords: string;
}

const CONCEPT_ENTRIES: readonly ConceptEntry[] = [
  {
    id: "sorted-precondition",
    category: "Rule",
    title: "Sorted Input Precondition",
    body: "Binary search requires a sorted array so comparing target against arr[mid] reliably tells you which half cannot contain the target.",
    keywords: "sorted order precondition monotonic invariant",
  },
  {
    id: "midpoint-formula",
    category: "Formula",
    title: "Midpoint Index Formula",
    body: "mid = floor((low + high) / 2). Always round down to an integer index within [low, high].",
    keywords: "mid floor low high division index integer",
  },
  {
    id: "discard-half",
    category: "Rule",
    title: "Discard Half the Search Space",
    body: "Because elements are ordered, one comparison against arr[mid] eliminates arr[mid] and the entire half where target cannot lie.",
    keywords: "halving eliminate discard slice range",
  },
  {
    id: "boundary-updates",
    category: "Formula",
    title: "Boundary Updates (low / high)",
    body: "If target > arr[mid], set low = mid + 1. If target < arr[mid], set high = mid - 1.",
    keywords: "update low mid+1 high mid-1 left right",
  },
  {
    id: "termination",
    category: "Rule",
    title: "Termination Conditions",
    body: "Stop immediately when arr[mid] === target (found), or when low > high (search space empty, target absent).",
    keywords: "stop terminate exit found absent low > high",
  },
  {
    id: "complexity",
    category: "Complexity",
    title: "Time O(log n) · Space O(1)",
    body: "Halving the candidate window at each comparison yields O(log n) time complexity and O(1) auxiliary space for iterative Binary Search.",
    keywords: "O(log n) O(1) time space complexity logarithmic",
  },
  {
    id: "checkpoint-trace",
    category: "Checkpoint",
    title: "Evaluation Checkpoint: Stepwise Trace",
    body: "Record initial low/high, mid and arr[mid] at each iteration, each low/high update, final index, and middle elements inspected.",
    keywords: "trace iterations count inspections checklist",
  },
] as const;

function HighlightedText({ text, query }: { text: string; query: string }) {
  const trimmed = query.trim();
  if (!trimmed) return <>{text}</>;

  const lowerText = text.toLowerCase();
  const lowerQuery = trimmed.toLowerCase();
  const parts: { value: string; match: boolean }[] = [];

  let cursor = 0;
  while (cursor < text.length) {
    const idx = lowerText.indexOf(lowerQuery, cursor);
    if (idx === -1) {
      parts.push({ value: text.slice(cursor), match: false });
      break;
    }
    if (idx > cursor) {
      parts.push({ value: text.slice(cursor, idx), match: false });
    }
    parts.push({
      value: text.slice(idx, idx + trimmed.length),
      match: true,
    });
    cursor = idx + trimmed.length;
  }

  return (
    <>
      {parts.map((part, i) =>
        part.match ? (
          <mark
            key={i}
            className="rounded bg-[#D95D24]/20 px-0.5 text-[#181816] dark:bg-[#FF6B2B]/30 dark:text-[#F3F2EE]"
          >
            {part.value}
          </mark>
        ) : (
          <Fragment key={i}>{part.value}</Fragment>
        ),
      )}
    </>
  );
}

export function WorkbenchPane({
  notes,
  onNotesChange,
  onClearNotes,
  onInsertNotesIntoAnswer,
  canInsertNotes,
}: WorkbenchPaneProps) {
  const [activeTab, setActiveTab] = useState<WorkbenchTab>("scratchpad");
  const [justInserted, setJustInserted] = useState(false);

  // Midpoint Calculator state (allows low > high to demonstrate termination!)
  const [calcLow, setCalcLow] = useState(0);
  const [calcHigh, setCalcHigh] = useState(MAX_INDEX);

  // Concept Card instant search state
  const [searchQuery, setSearchQuery] = useState("");

  const notesTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!justInserted) return;
    const timer = window.setTimeout(() => setJustInserted(false), 1600);
    return () => window.clearTimeout(timer);
  }, [justInserted]);

  const handleInsertChip = (chip: string) => {
    const el = notesTextareaRef.current;
    if (!el) {
      onNotesChange(notes ? `${notes}${notes.endsWith("\n") ? "" : " "}${chip}` : chip);
      return;
    }
    const start = el.selectionStart ?? notes.length;
    const end = el.selectionEnd ?? notes.length;
    const updated = `${notes.slice(0, start)}${chip}${notes.slice(end)}`;
    onNotesChange(updated);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + chip.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleInsertNotes = () => {
    if (!canInsertNotes || notes.trim().length === 0) return;
    onInsertNotesIntoAnswer(notes);
    setJustInserted(true);
  };

  const clampIndex = (val: number) => Math.max(0, Math.min(MAX_INDEX, val));

  const calcSum = calcLow + calcHigh;
  const calcHalf = calcSum / 2;
  const calcMid = Math.floor(calcHalf);
  const isRangeEmpty = calcLow > calcHigh;
  const calcVal = !isRangeEmpty ? ARRAY[calcMid] : null;

  const filteredConcepts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return CONCEPT_ENTRIES;
    return CONCEPT_ENTRIES.filter(
      (entry) =>
        entry.title.toLowerCase().includes(q) ||
        entry.body.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q) ||
        entry.keywords.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const tabs: { id: WorkbenchTab; label: string }[] = [
    { id: "scratchpad", label: "Scratchpad" },
    { id: "calculator", label: "Midpoint Calc" },
    { id: "concept", label: "Concept Card" },
  ];

  return (
    <section
      aria-label="Learner Utility Workbench"
      className="rounded-2xl border border-[#E4E0D5] bg-white shadow-2xs dark:border-[#27272B] dark:bg-[#17171A]"
    >
      {/* Tab Header */}
      <div
        role="tablist"
        aria-label="Workbench tools"
        className="flex items-center gap-1 border-b border-[#E4E0D5] bg-[#F4F2EC]/70 p-1.5 rounded-t-2xl dark:border-[#27272B] dark:bg-[#121214]"
      >
        {tabs.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 rounded-xl px-2.5 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#D95D24] ${
                selected
                  ? "bg-white text-[#181816] shadow-2xs ring-1 ring-[#E4E0D5] dark:bg-[#17171A] dark:text-[#F3F2EE] dark:ring-[#27272B]"
                  : "text-[#5C584F] hover:text-[#181816] dark:text-[#9E9B93] dark:hover:text-[#F3F2EE]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Scratchpad */}
      {activeTab === "scratchpad" && (
        <div
          role="tabpanel"
          className="animate-bisect-in space-y-3 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[#5C584F] dark:text-[#9E9B93]">
              Draft your step trace side-by-side
            </span>
            <span className="rounded-md border border-[#E4E0D5] bg-[#FAF9F5] px-2 py-0.5 font-mono text-[10px] font-medium text-[#5C584F] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#9E9B93]">
              Notes Only · Non-Executing
            </span>
          </div>

          {/* Quick Index & Formula Chips */}
          <div className="flex flex-wrap gap-1.5">
            {SCRATCHPAD_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => handleInsertChip(chip)}
                className="rounded-lg border border-[#E4E0D5] bg-[#FAF9F5] px-2.5 py-1.5 font-mono text-[10px] font-medium text-[#3E3B35] transition hover:border-[#D95D24]/45 hover:bg-[#D95D24]/8 hover:text-[#B44112] sm:px-2 sm:py-1 dark:border-[#27272B] dark:bg-[#121214] dark:text-[#D1CFC7] dark:hover:border-[#FF6B2B]/50 dark:hover:bg-[#FF6B2B]/12 dark:hover:text-[#FF854D]"
              >
                + {chip}
              </button>
            ))}
          </div>

          <textarea
            ref={notesTextareaRef}
            aria-label="Scratchpad notes"
            rows={8}
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            placeholder={`// Scratchpad (never executed, 0 turns used)\nIter 1: low=0, high=8 -> mid=4, arr[4]=23\n...`}
            className="w-full resize-y rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] px-3 py-2.5 font-mono text-xs leading-relaxed text-[#181816] placeholder:text-[#8A8477] focus:border-[#D95D24] focus:bg-white focus:ring-2 focus:ring-[#D95D24]/15 focus:outline-none dark:border-[#27272B] dark:bg-[#121214] dark:text-[#F3F2EE] dark:placeholder:text-[#6E6C66] dark:focus:border-[#FF6B2B] dark:focus:bg-[#0B0B0C] dark:focus:ring-[#FF6B2B]/20"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleInsertNotes}
              disabled={!canInsertNotes || notes.trim().length === 0}
              className="inline-flex items-center justify-center rounded-xl border border-[#D95D24]/30 bg-[#D95D24]/10 px-3 py-1.5 text-xs font-semibold text-[#B44112] transition hover:bg-[#D95D24]/18 disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#FF6B2B]/35 dark:bg-[#FF6B2B]/15 dark:text-[#FF854D] dark:hover:bg-[#FF6B2B]/25"
            >
              {justInserted ? "Inserted into Answer ✓" : "Insert Notes into Answer"}
            </button>

            <button
              type="button"
              onClick={onClearNotes}
              disabled={notes.length === 0}
              className="rounded-lg border border-[#E4E0D5] bg-[#FAF9F5] px-2.5 py-1.5 text-[11px] font-medium text-[#5C584F] transition hover:bg-[#EFECE3] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#27272B] dark:bg-[#121214] dark:text-[#9E9B93] dark:hover:bg-[#27272B]"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Tab 2: Midpoint Calculator */}
      {activeTab === "calculator" && (
        <div
          role="tabpanel"
          className="animate-bisect-in space-y-3.5 p-4"
        >
          <p className="text-[11px] leading-relaxed text-[#5C584F] dark:text-[#9E9B93]">
            Verify single-step boundary math for any{" "}
            <code className="font-mono">low</code> and{" "}
            <code className="font-mono">high</code> in{" "}
            <code className="font-mono">0..{MAX_INDEX}</code> without revealing
            the full run sequence.
          </p>

          {/* low & high numeric inputs + steppers */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] p-3 dark:border-[#27272B] dark:bg-[#121214]">
              <label
                htmlFor="calc-low-input"
                className="block font-mono text-[10px] font-semibold tracking-wider text-[#5C584F] uppercase dark:text-[#9E9B93]"
              >
                low index
              </label>
              <div className="mt-1.5 flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Decrement calculator low"
                  onClick={() => {
                    playPointerClick();
                    setCalcLow((v) => clampIndex(v - 1));
                  }}
                  disabled={calcLow <= 0}
                  className="h-8 w-8 rounded-lg border border-[#E4E0D5] bg-white font-mono text-sm font-semibold text-[#181816] hover:bg-[#EFECE3] disabled:opacity-35 dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#F3F2EE] dark:hover:bg-[#27272B]"
                >
                  -
                </button>
                <input
                  id="calc-low-input"
                  type="number"
                  min={0}
                  max={MAX_INDEX}
                  value={calcLow}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value, 10);
                    setCalcLow(Number.isNaN(parsed) ? 0 : clampIndex(parsed));
                  }}
                  className="h-8 w-full min-w-0 rounded-lg border border-[#E4E0D5] bg-white text-center font-mono text-sm font-bold text-[#181816] focus:border-[#D95D24] focus:outline-none dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#F3F2EE] dark:focus:border-[#FF6B2B]"
                />
                <button
                  type="button"
                  aria-label="Increment calculator low"
                  onClick={() => {
                    playPointerClick();
                    setCalcLow((v) => clampIndex(v + 1));
                  }}
                  disabled={calcLow >= MAX_INDEX}
                  className="h-8 w-8 rounded-lg border border-[#E4E0D5] bg-white font-mono text-sm font-semibold text-[#181816] hover:bg-[#EFECE3] disabled:opacity-35 dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#F3F2EE] dark:hover:bg-[#27272B]"
                >
                  +
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] p-3 dark:border-[#27272B] dark:bg-[#121214]">
              <label
                htmlFor="calc-high-input"
                className="block font-mono text-[10px] font-semibold tracking-wider text-[#5C584F] uppercase dark:text-[#9E9B93]"
              >
                high index
              </label>
              <div className="mt-1.5 flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Decrement calculator high"
                  onClick={() => {
                    playPointerClick();
                    setCalcHigh((v) => clampIndex(v - 1));
                  }}
                  disabled={calcHigh <= 0}
                  className="h-8 w-8 rounded-lg border border-[#E4E0D5] bg-white font-mono text-sm font-semibold text-[#181816] hover:bg-[#EFECE3] disabled:opacity-35 dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#F3F2EE] dark:hover:bg-[#27272B]"
                >
                  -
                </button>
                <input
                  id="calc-high-input"
                  type="number"
                  min={0}
                  max={MAX_INDEX}
                  value={calcHigh}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value, 10);
                    setCalcHigh(Number.isNaN(parsed) ? 0 : clampIndex(parsed));
                  }}
                  className="h-8 w-full min-w-0 rounded-lg border border-[#E4E0D5] bg-white text-center font-mono text-sm font-bold text-[#181816] focus:border-[#D95D24] focus:outline-none dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#F3F2EE] dark:focus:border-[#FF6B2B]"
                />
                <button
                  type="button"
                  aria-label="Increment calculator high"
                  onClick={() => {
                    playPointerClick();
                    setCalcHigh((v) => clampIndex(v + 1));
                  }}
                  disabled={calcHigh >= MAX_INDEX}
                  className="h-8 w-8 rounded-lg border border-[#E4E0D5] bg-white font-mono text-sm font-semibold text-[#181816] hover:bg-[#EFECE3] disabled:opacity-35 dark:border-[#27272B] dark:bg-[#17171A] dark:text-[#F3F2EE] dark:hover:bg-[#27272B]"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Computational Readout */}
          {isRangeEmpty ? (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200">
              <p className="font-mono font-semibold">
                low ({calcLow}) &gt; high ({calcHigh}) → Search Space Empty
              </p>
              <p className="mt-1 text-[11px] leading-relaxed">
                When <code className="font-mono">low &gt; high</code>, no valid
                indices remain and Binary Search terminates.
              </p>
            </div>
          ) : (
            <div className="space-y-2 rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] p-3.5 font-mono text-xs dark:border-[#27272B] dark:bg-[#121214]">
              <div className="flex items-center justify-between text-[#5C584F] dark:text-[#9E9B93]">
                <span>low + high</span>
                <span className="font-semibold text-[#181816] dark:text-[#F3F2EE]">
                  {calcLow} + {calcHigh} = {calcSum}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#5C584F] dark:text-[#9E9B93]">
                <span>(low + high) / 2</span>
                <span className="font-semibold text-[#181816] dark:text-[#F3F2EE]">
                  {calcHalf}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-[#E4E0D5] pt-2 dark:border-[#27272B]">
                <span className="text-[#5C584F] dark:text-[#9E9B93]">
                  mid = floor((low + high) / 2)
                </span>
                <span className="text-sm font-bold text-[#C84B16] dark:text-[#FF6B2B]">
                  {calcMid}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#5C584F] dark:text-[#9E9B93]">
                  arr[{calcMid}]
                </span>
                <span className="text-sm font-bold text-[#181816] dark:text-white">
                  {calcVal}
                </span>
              </div>
              {calcVal !== null && (
                <div className="flex items-center justify-between border-t border-[#E4E0D5] pt-2 dark:border-[#27272B]">
                  <span className="text-[#5C584F] dark:text-[#9E9B93]">
                    Compare vs target ({TARGET})
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                      calcVal === TARGET
                        ? "bg-emerald-600/15 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                        : "bg-[#D95D24]/12 text-[#B44112] dark:bg-[#FF6B2B]/15 dark:text-[#FF854D]"
                    }`}
                  >
                    {calcVal === TARGET
                      ? `${calcVal} === ${TARGET}`
                      : TARGET > calcVal
                        ? `${TARGET} > ${calcVal}`
                        : `${TARGET} < ${calcVal}`}
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                playPointerClick();
                setCalcLow(0);
                setCalcHigh(MAX_INDEX);
              }}
              className="rounded-lg border border-[#E4E0D5] bg-[#FAF9F5] px-2.5 py-1 text-[11px] font-medium text-[#5C584F] hover:bg-[#EFECE3] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#9E9B93] dark:hover:bg-[#27272B]"
            >
              Reset (0, {MAX_INDEX})
            </button>
          </div>
        </div>
      )}

      {/* Tab 3: Concept Card & Instant Search */}
      {activeTab === "concept" && (
        <div
          role="tabpanel"
          className="animate-bisect-in space-y-3 p-4"
        >
          {/* Search Input */}
          <div className="relative">
            <input
              type="text"
              aria-label="Search Concept Card rules and formulas"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search rules, floor, O(log n), low > high..."
              className="w-full rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] py-2.5 pr-10 pl-3 text-xs text-[#181816] placeholder:text-[#8A8477] focus:border-[#D95D24] focus:bg-white focus:ring-2 focus:ring-[#D95D24]/15 focus:outline-none sm:py-2 dark:border-[#27272B] dark:bg-[#121214] dark:text-[#F3F2EE] dark:placeholder:text-[#6E6C66] dark:focus:border-[#FF6B2B] dark:focus:bg-[#0B0B0C]"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear concept search"
                onClick={() => setSearchQuery("")}
                className="absolute top-1/2 right-1.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-xs font-semibold text-[#7A7467] hover:bg-[#EFECE3] hover:text-[#181816] dark:text-[#8A877F] dark:hover:bg-[#27272B] dark:hover:text-white"
              >
                ×
              </button>
            )}
          </div>

          {/* Filtered Concept Entries */}
          <div className="max-h-[340px] space-y-2 overflow-y-auto pr-0.5">
            {filteredConcepts.length === 0 ? (
              <p className="rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] p-3 text-xs text-[#5C584F] dark:border-[#27272B] dark:bg-[#121214] dark:text-[#9E9B93]">
                No Concept Card entries match &ldquo;{searchQuery}&rdquo;.
              </p>
            ) : (
              filteredConcepts.map((entry) => (
                <article
                  key={entry.id}
                  className="rounded-xl border border-[#E4E0D5] bg-[#FAF9F5] p-3 dark:border-[#27272B] dark:bg-[#121214]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#181816] dark:text-[#F3F2EE]">
                      <HighlightedText
                        text={entry.title}
                        query={searchQuery}
                      />
                    </h3>
                    <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#5C584F] ring-1 ring-[#E4E0D5] dark:bg-[#17171A] dark:text-[#9E9B93] dark:ring-[#27272B]">
                      {entry.category}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#5C584F] dark:text-[#C5C2B8]">
                    <HighlightedText text={entry.body} query={searchQuery} />
                  </p>
                </article>
              ))
            )}
          </div>
        </div>
      )}
    </section>
  );
}
