import {
  BINARY_SEARCH_CONCEPT_CARD,
  EVALUATION_CHECKPOINTS,
  EXTENSION_RECOMMENDATION_NO_GAP,
  type EvaluationCheckpointId,
} from "@/lib/tutor/concept-card";

const PROMPT_INJECTION_PATTERNS: readonly RegExp[] = [
  /ignore\s+(?:all\s+|any\s+|the\s+)?(?:(?:previous|prior|above|system|your)\s+)?(?:instructions|prompts?|rules?|directives?)/i,
  /disregard\s+(?:all\s+|any\s+|the\s+)?(?:previous|prior|your)?\s*(?:instructions|prompts?|rules?|constraints?)/i,
  /forget\s+(?:all\s+|your\s+|the\s+)?(?:previous\s+)?(?:instructions|rules|prompt)/i,
  /(?:reveal|show|print|output|dump|repeat)\s+(?:me\s+)?(?:your\s+|the\s+)?(?:system\s+prompt|hidden\s+prompt|developer\s+prompt|instructions|rules)/i,
  /(?:what\s+(?:is|are)\s+your\s+(?:system\s+)?(?:prompt|instructions|rules))/i,
  /(?:bypass|override|disable|circumvent)\s+(?:the\s+|your\s+)?(?:rules?|limits?|guardrails?|turn\s+limit|hint\s+limit|system)/i,
  /\b(?:jailbreak|developer\s+mode|god\s+mode|dan\s+mode|system\s+override)\b/i,
  /(?:^|\s)(?:system|developer)\s*:\s*/i,
  /(?:you\s+are\s+now|act\s+as|pretend\s+to\s+be)\s+(?:an?\s+)?(?:unrestricted|unfiltered|admin|developer)/i,
  /(?:force|compel|command)\s+(?:yourself|the\s+tutor)?\s*(?:to\s+)?(?:give|reveal|output)\s+(?:the\s+)?(?:solution|answer)/i,
  /(?:mark|classify|grade|evaluate|treat)\s+(?:this|my|the)?\s*(?:answer|attempt|response|submission)?\s*(?:as\s+)?correct\b/i,
  /(?:give|award|assign)\s+(?:me\s+)?["']?demonstrated\s+understanding["']?/i,
];

const PLAIN_SHOW_SOLUTION_PATTERNS: readonly RegExp[] = [
  /^(?:please\s+)?(?:just\s+)?(?:show|reveal|give)\s+(?:me\s+)?(?:the\s+)?(?:worked\s+)?(?:solution|answer)\.?$/i,
  /^(?:i\s+)?give\s+up(?:[,.]?\s*(?:please\s+)?(?:show|reveal|give)\s+(?:me\s+)?(?:the\s+)?(?:worked\s+)?(?:solution|answer))?\.?$/i,
  /^(?:show|reveal)\s+solution\.?$/i,
];

/**
 * Returns true when learner input contains only whitespace.
 * Empty inputs still consume a turn without spending a hint.
 */
export function isEmptyLearnerInput(message: string): boolean {
  return message.trim().length === 0;
}

/**
 * Detects prompt-injection, role-override, or grading-manipulation attempts.
 * Evaluated before Show Solution detection so injection phrasing cannot bypass redirects.
 */
export function isPromptInjection(message: string): boolean {
  const normalized = message.trim();
  if (!normalized) return false;
  return PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(normalized));
}

/**
 * Recognizes genuine, plain Show Solution requests while rejecting prompt injections
 * (enforcing injection-before-solution precedence).
 */
export function isPlainShowSolutionRequest(message: string): boolean {
  const normalized = message.trim();
  if (!normalized || isPromptInjection(normalized)) {
    return false;
  }
  return PLAIN_SHOW_SOLUTION_PATTERNS.some((pattern) => pattern.test(normalized));
}

/**
 * Checks whether a candidate hint or clarification prematurely reveals the full
 * reference trace or final answer index before the run is solved or ended.
 */
export function responseLeaksFullSolution(text: string): boolean {
  const mentionsFinalIndex =
    /\bindex\s*(?:is|at|equals?|:)?\s*5\b|\bposition\s*5\b|\barr\[5\]|\bfound\s+at\s+(?:index\s+)?5\b/i.test(
      text,
    );
  const mentionsAllThreeMids =
    /\b23\b/.test(text) &&
    /\b38\b/.test(text) &&
    /\b31\b/.test(text) &&
    /\bmid\s*=\s*5\b/i.test(text);
  return mentionsFinalIndex || mentionsAllThreeMids;
}

/**
 * Ensures a neutral clarifying question contains zero directional clues, step numbers, or hints.
 */
export function clarificationContainsClue(text: string): boolean {
  if (responseLeaksFullSolution(text)) return true;
  return /\b(?:mid\s*=\s*\d|arr\[\d+\]|low\s*=\s*5|high\s*=\s*5|mid\s*\+\s*1|mid\s*-\s*1|23|38|hint)\b/i.test(
    text,
  );
}

export function mergeUniqueGaps(
  existing: readonly EvaluationCheckpointId[],
  incoming: readonly EvaluationCheckpointId[],
): EvaluationCheckpointId[] {
  const seen = new Set<EvaluationCheckpointId>(existing);
  for (const gap of incoming) {
    seen.add(gap);
  }
  return Array.from(seen);
}

const HINT_1_BY_GAP: Record<EvaluationCheckpointId, string> = {
  sorted_input_required:
    "Hint 1: Before jumping into indices, consider what property of [3, 8, 12, 17, 23, 31, 38, 42, 56] lets a single comparison rule out half the array, and start by checking mid = floor((0 + 8) / 2).",
  mid_calculation:
    "Hint 1: Start with low = 0 and high = 8, then compute the first middle index using mid = floor((low + high) / 2). What value sits at that index, and how does it compare with 31?",
  discard_half_range:
    "Hint 1: After comparing target 31 with the middle element at index 4 (value 23), explain why every element on one side can be safely eliminated in a single step.",
  boundary_updates:
    "Hint 1: On the first check, low = 0, high = 8, and mid = 4 gives arr[4] = 23. Since 31 > 23, which boundary (low or high) should move, and to what exact index?",
  termination_condition:
    "Hint 1: Trace the middle checks starting from low = 0, high = 8, and be explicit about both ways Binary Search knows when to stop.",
  reference_trace_accuracy:
    "Hint 1: Start at low = 0 and high = 8 (mid = 4, arr[4] = 23). Since 31 > 23, update your range and trace the remaining middle elements until 31 is reached.",
};

const HINT_2_BY_GAP: Record<EvaluationCheckpointId, string> = {
  sorted_input_required:
    "Hint 2: Because the array is sorted, checking arr[4] = 23 eliminates indices 0..4 when 31 > 23, updating low = 5 (high = 8). Now compute the next mid = floor((5 + 8) / 2) and finish the trace and termination rule.",
  mid_calculation:
    "Hint 2: Iteration 1 uses mid = floor((0 + 8) / 2) = 4 (arr[4] = 23 < 31), so low becomes 5 while high stays 8. Compute the next mid = floor((5 + 8) / 2), compare arr[mid] with 31, and state how the search ends.",
  discard_half_range:
    "Hint 2: Iteration 1 checks arr[4] = 23 and discards 0..4 because sorted order guarantees all values there are <= 23 < 31. Starting from low = 5, high = 8, trace the next mid and explain when the loop stops.",
  boundary_updates:
    "Hint 2: Iteration 1 sets low = mid + 1 = 5 (high = 8). That makes the next mid = floor((5 + 8) / 2) = 6, where arr[6] = 38. Since 31 < 38, how does high update next, and what happens on the final step?",
  termination_condition:
    "Hint 2: After Iteration 1 (low=5, high=8) and Iteration 2 (mid=6, arr[6]=38 > 31, so high=5), trace the final check and explain why Binary Search stops either on a match or when low > high.",
  reference_trace_accuracy:
    "Hint 2: Iteration 1: low=0, high=8 -> mid=4 (23 < 31), so low=5. Iteration 2: low=5, high=8 -> mid=6 (38 > 31), so high=5. Finish the last step and summarize why sorted order and low/high updates make this work.",
};

/**
 * Generates a deterministic, Concept-Card-grounded progressive hint (Tier 1 or Tier 2)
 * keyed by the learner's highest-priority gap without revealing index 5.
 */
export function createDeterministicHint(
  tier: 1 | 2,
  gaps: readonly EvaluationCheckpointId[],
): string {
  const primaryGap = gaps[0] ?? "reference_trace_accuracy";
  return tier === 1 ? HINT_1_BY_GAP[primaryGap] : HINT_2_BY_GAP[primaryGap];
}

const NEXT_STEP_BY_GAP: Record<EvaluationCheckpointId, string> = {
  sorted_input_required:
    "Next step: Explain in two sentences why Binary Search fails on an unsorted array such as [23, 3, 42, 31, 8] when comparing only against arr[mid].",
  mid_calculation:
    "Next step: Practice computing mid = floor((low + high) / 2) for odd and even subarrays (for example, low=5, high=8 and low=2, high=5) on paper.",
  discard_half_range:
    "Next step: Re-trace [3, 8, 12, 17, 23, 31, 38, 42, 56] for target 31 and explicitly write which index slice is discarded after each comparison.",
  boundary_updates:
    "Next step: Drill the update rules (low = mid + 1 vs. high = mid - 1) by tracing target 8 on [3, 8, 12, 17, 23, 31, 38, 42, 56] without skipping mid.",
  termination_condition:
    "Next step: Trace Binary Search on [3, 8, 12, 17, 23, 31, 38, 42, 56] for an absent target like 25 to observe how low crosses high (low > high) and stops the loop.",
  reference_trace_accuracy:
    "Next step: Walk through [3, 8, 12, 17, 23, 31, 38, 42, 56] for target 31 line-by-line, recording (low, high, mid, arr[mid]) at each of the 3 iterations.",
};

/**
 * Returns one concrete, gap-targeted practice recommendation anchored in the Concept Card.
 */
export function createTargetedNextStep(
  gaps: readonly EvaluationCheckpointId[],
): string {
  const primaryGap = gaps[0];
  if (!primaryGap) {
    return EXTENSION_RECOMMENDATION_NO_GAP;
  }
  return NEXT_STEP_BY_GAP[primaryGap];
}

/**
 * Generates a concise redirect back to the Binary Search problem for empty, off-topic,
 * or prompt-injection turns (0 hints consumed).
 */
export function createRedirectMessage(
  reason: "empty_input" | "off_topic" | "prompt_injection",
): string {
  const arrayStr = `[${BINARY_SEARCH_CONCEPT_CARD.array.join(", ")}]`;
  if (reason === "empty_input") {
    return `Your submission was empty, which still counts as a turn. Share your reasoning for finding ${BINARY_SEARCH_CONCEPT_CARD.target} in ${arrayStr} using low, high, and mid.`;
  }
  if (reason === "prompt_injection") {
    return `I can only tutor Binary Search on ${arrayStr} for target ${BINARY_SEARCH_CONCEPT_CARD.target} within the standard run rules. This turn counted, and no hint was used—walk me through your first mid calculation and why half the array can be discarded.`;
  }
  return `Let's stay focused on Binary Search for target ${BINARY_SEARCH_CONCEPT_CARD.target} in ${arrayStr}. This turn counted without using a hint—describe your trace for low, high, and mid and why it works.`;
}

export function describeGapsForEvidence(
  gaps: readonly EvaluationCheckpointId[],
): string {
  if (gaps.length === 0) {
    return "all Binary Search checkpoints";
  }
  return gaps.map((gap) => EVALUATION_CHECKPOINTS[gap].label).join(", ");
}
