export interface ReferenceIteration {
  iteration: number;
  low: number;
  high: number;
  mid: number;
  midValue: number;
  comparison: string;
  action: string;
}

export interface WorkedSolution {
  array: readonly number[];
  target: number;
  iterations: readonly ReferenceIteration[];
  middleElementsInspected: number;
  foundIndex: number;
  searchSuccessful: boolean;
  summaryExplanation: string;
}

export type EvaluationCheckpointId =
  | "sorted_input_required"
  | "mid_calculation"
  | "discard_half_range"
  | "boundary_updates"
  | "termination_condition"
  | "reference_trace_accuracy";

export const EVALUATION_CHECKPOINTS: Record<
  EvaluationCheckpointId,
  { label: string; description: string }
> = {
  sorted_input_required: {
    label: "Sorted input precondition",
    description:
      "Binary search requires a sorted array so comparing target against arr[mid] reliably tells you which half cannot contain the target.",
  },
  mid_calculation: {
    label: "Middle index calculation",
    description:
      "At each step, mid is computed as floor((low + high) / 2).",
  },
  discard_half_range: {
    label: "Halving the search space",
    description:
      "Because elements are ordered, one comparison eliminates the middle element and the entire half where the target cannot lie.",
  },
  boundary_updates: {
    label: "Boundary updates (low / high)",
    description:
      "If target > arr[mid], set low = mid + 1; if target < arr[mid], set high = mid - 1.",
  },
  termination_condition: {
    label: "Termination condition",
    description:
      "The loop stops when arr[mid] === target (found) or when low > high (search space empty, target absent).",
  },
  reference_trace_accuracy: {
    label: "Reference trace accuracy",
    description:
      "Tracing [3, 8, 12, 17, 23, 31, 38, 42, 56] for target 31 inspects mid=4 (23), mid=6 (38), and mid=5 (31) before finding index 5.",
  },
};

export const BINARY_SEARCH_CONCEPT_CARD = {
  topic: "Binary Search",
  array: [3, 8, 12, 17, 23, 31, 38, 42, 56] as const,
  target: 31,
  initialPrompt:
    "Walk me through how Binary Search finds target 31 in the sorted array [3, 8, 12, 17, 23, 31, 38, 42, 56]. Trace each step using low, high, and mid = floor((low + high) / 2), and explain why it works and when it stops.",
  iterations: [
    {
      iteration: 1,
      low: 0,
      high: 8,
      mid: 4,
      midValue: 23,
      comparison: "31 > 23",
      action: "Discard indices 0..4 and set low = 5",
    },
    {
      iteration: 2,
      low: 5,
      high: 8,
      mid: 6,
      midValue: 38,
      comparison: "31 < 38",
      action: "Discard indices 6..8 and set high = 5",
    },
    {
      iteration: 3,
      low: 5,
      high: 5,
      mid: 5,
      midValue: 31,
      comparison: "31 === 31",
      action: "Target found at index 5",
    },
  ] as const satisfies readonly ReferenceIteration[],
  middleElementsInspected: 3,
  foundIndex: 5,
  searchSuccessful: true,
} as const;

export const WORKED_REFERENCE_SOLUTION: WorkedSolution = {
  array: BINARY_SEARCH_CONCEPT_CARD.array,
  target: BINARY_SEARCH_CONCEPT_CARD.target,
  iterations: BINARY_SEARCH_CONCEPT_CARD.iterations,
  middleElementsInspected: BINARY_SEARCH_CONCEPT_CARD.middleElementsInspected,
  foundIndex: BINARY_SEARCH_CONCEPT_CARD.foundIndex,
  searchSuccessful: BINARY_SEARCH_CONCEPT_CARD.searchSuccessful,
  summaryExplanation:
    "Binary search works because the array is sorted: comparing target 31 with arr[mid] lets us safely discard half the remaining search range each step using mid = floor((low + high) / 2). Starting with low=0, high=8: Iteration 1 checks mid=4 (arr[4]=23 < 31, so low=5); Iteration 2 checks mid=6 (arr[6]=38 > 31, so high=5); Iteration 3 checks mid=5 (arr[5]=31 === 31), finding the target at index 5 after 3 middle-element inspections. In general, search terminates either when arr[mid] === target or when low > high (target absent).",
};

export const EXTENSION_RECOMMENDATION_NO_GAP =
  "Next step: Trace Binary Search on the same array [3, 8, 12, 17, 23, 31, 38, 42, 56] for an absent target such as 25 to verify how low > high triggers termination.";
