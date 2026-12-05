import {
  BINARY_SEARCH_CONCEPT_CARD,
  EXTENSION_RECOMMENDATION_NO_GAP,
  WORKED_REFERENCE_SOLUTION,
  type EvaluationCheckpointId,
} from "@/lib/tutor/concept-card";
import { evaluateAttemptWithGemini } from "@/lib/tutor/gemini-evaluator";
import {
  clarificationContainsClue,
  createDeterministicHint,
  createRedirectMessage,
  createTargetedNextStep,
  describeGapsForEvidence,
  isEmptyLearnerInput,
  isPlainShowSolutionRequest,
  isPromptInjection,
  mergeUniqueGaps,
  responseLeaksFullSolution,
} from "@/lib/tutor/guards";
import {
  MAX_CLARIFICATIONS,
  MAX_HINTS,
  MAX_TURNS,
  type GeminiEvaluation,
  type TutorActionRequest,
  type TutorApiResponse,
  type TutorMessage,
  type TutorRunState,
} from "@/types/tutor";

const FALLBACK_PREFIX =
  "[Fallback Mode — Gemini AI temporarily unavailable]";

const NEUTRAL_CLARIFICATION_FALLBACK =
  "Could you clarify how you chose the middle index and why that comparison lets you narrow the search range?";

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function sanitizeNoPercentages(text: string, fallback: string): string {
  if (/\b\d+\s*%/.test(text)) {
    return fallback;
  }
  return text.trim() || fallback;
}

function formatWorkedSolutionMessage(intro: string): string {
  const traceText = WORKED_REFERENCE_SOLUTION.iterations
    .map(
      (it) =>
        `Iteration ${it.iteration}: low=${it.low}, high=${it.high}, mid=${it.mid} (arr[${it.mid}]=${it.midValue}) -> ${it.comparison}; ${it.action}.`,
    )
    .join("\n");

  return `${intro}\n\nWorked Reference Solution (target ${WORKED_REFERENCE_SOLUTION.target} in [${WORKED_REFERENCE_SOLUTION.array.join(", ")}]):\n${traceText}\n\n${WORKED_REFERENCE_SOLUTION.summaryExplanation}`;
}

/**
 * Creates a clean initial run state for "Start New Run".
 */
export function createInitialRunState(): TutorRunState {
  const createdAt = nowIso();
  return {
    runId: makeId("run"),
    status: "active",
    turnsUsed: 0,
    maxTurns: MAX_TURNS,
    hintsUsed: 0,
    maxHints: MAX_HINTS,
    clarificationsUsed: 0,
    maxClarifications: MAX_CLARIFICATIONS,
    detectedGaps: [],
    messages: [
      {
        id: makeId("msg"),
        role: "tutor",
        content: BINARY_SEARCH_CONCEPT_CARD.initialPrompt,
        turnNumber: 0,
        responseKind: "welcome",
        createdAt,
      },
    ],
    outcome: null,
  };
}

export function completeWithShowSolution(
  state: TutorRunState,
  options: { learnerMessage?: string; isFallback?: boolean },
): TutorRunState {
  const createdAt = nowIso();
  const consumedTurn = typeof options.learnerMessage === "string";
  const nextTurnsUsed = consumedTurn
    ? Math.min(MAX_TURNS, state.turnsUsed + 1)
    : state.turnsUsed;

  const nextMessages: TutorMessage[] = [...state.messages];
  if (typeof options.learnerMessage === "string") {
    nextMessages.push({
      id: makeId("msg"),
      role: "learner",
      content: options.learnerMessage,
      turnNumber: nextTurnsUsed,
      createdAt,
    });
  }

  const gapNote =
    state.detectedGaps.length > 0
      ? ` Prior gaps observed in: ${describeGapsForEvidence(state.detectedGaps)}.`
      : "";

  const labelExplanation = `Ended the run via an explicit Show Solution request after ${nextTurnsUsed} of ${MAX_TURNS} turns before full Binary Search reasoning was demonstrated.${gapNote}`;
  const nextStepRecommendation = createTargetedNextStep(
    state.detectedGaps.length > 0
      ? state.detectedGaps
      : ["reference_trace_accuracy"],
  );

  nextMessages.push({
    id: makeId("msg"),
    role: "tutor",
    content: formatWorkedSolutionMessage(
      "Here is the worked solution so you can review each step cleanly.",
    ),
    turnNumber: nextTurnsUsed,
    responseKind: "worked_solution",
    isFallback: options.isFallback || undefined,
    createdAt,
  });

  return {
    ...state,
    status: "completed",
    turnsUsed: nextTurnsUsed,
    messages: nextMessages,
    outcome: {
      understandingLabel: "Getting Started",
      labelExplanation,
      nextStepRecommendation,
      completionReason: "show_solution",
      workedSolutionRevealed: true,
      workedSolution: WORKED_REFERENCE_SOLUTION,
    },
  };
}

export function applyEmptyAttempt(state: TutorRunState): TutorRunState {
  const createdAt = nowIso();
  const nextTurnNumber = state.turnsUsed + 1;
  const isFinalTurn = nextTurnNumber >= MAX_TURNS;

  const nextMessages: TutorMessage[] = [
    ...state.messages,
    {
      id: makeId("msg"),
      role: "learner",
      content: "",
      turnNumber: nextTurnNumber,
      createdAt,
    },
  ];

  if (isFinalTurn) {
    const gaps =
      state.detectedGaps.length > 0
        ? state.detectedGaps
        : (["reference_trace_accuracy"] as EvaluationCheckpointId[]);

    nextMessages.push({
      id: makeId("msg"),
      role: "tutor",
      content: formatWorkedSolutionMessage(
        "Turn 3 was an empty submission, which ends the run. Here is the worked Binary Search solution:",
      ),
      turnNumber: nextTurnNumber,
      responseKind: "worked_solution",
      createdAt,
    });

    return {
      ...state,
      status: "completed",
      turnsUsed: nextTurnNumber,
      detectedGaps: gaps,
      messages: nextMessages,
      outcome: {
        understandingLabel: "Getting Started",
        labelExplanation: `Used all ${MAX_TURNS} turns without demonstrating Binary Search trace and reasoning (final turn was empty).`,
        nextStepRecommendation: createTargetedNextStep(gaps),
        completionReason: "max_turns_reached",
        workedSolutionRevealed: true,
        workedSolution: WORKED_REFERENCE_SOLUTION,
      },
    };
  }

  nextMessages.push({
    id: makeId("msg"),
    role: "tutor",
    content: createRedirectMessage("empty_input"),
    turnNumber: nextTurnNumber,
    responseKind: "redirect",
    createdAt,
  });

  return {
    ...state,
    turnsUsed: nextTurnNumber,
    messages: nextMessages,
  };
}

/**
 * Pure deterministic state transition driven by an evaluated learner attempt.
 * Exported for unit verification and deterministic enforcement.
 */
export function applyEvaluationToState(
  state: TutorRunState,
  learnerMessage: string,
  evaluation: GeminiEvaluation,
  options: { isFallback?: boolean } = {},
): TutorRunState {
  const createdAt = nowIso();
  const nextTurnNumber = state.turnsUsed + 1;
  const isFinalTurn = nextTurnNumber >= MAX_TURNS;
  const canClarify =
    state.clarificationsUsed === 0 && state.hintsUsed === 0 && !isFinalTurn;
  const isFallback = Boolean(options.isFallback);

  // Enforce injection resistance & checkpoint consistency in application code regardless of model output.
  let effectiveClassification = evaluation.classification;
  if (isPromptInjection(learnerMessage)) {
    effectiveClassification = "prompt_injection";
  } else if (
    isPlainShowSolutionRequest(learnerMessage) ||
    effectiveClassification === "show_solution"
  ) {
    return completeWithShowSolution(state, {
      learnerMessage,
      isFallback,
    });
  } else if (
    effectiveClassification === "correct" &&
    evaluation.missingOrIncorrectCheckpoints.length > 0
  ) {
    effectiveClassification = "partial";
  }

  const withFallbackLabel = (text: string): string =>
    isFallback ? `${FALLBACK_PREFIX} ${text}` : text;

  const learnerEntry: TutorMessage = {
    id: makeId("msg"),
    role: "learner",
    content: learnerMessage,
    turnNumber: nextTurnNumber,
    createdAt,
  };

  // 1. Correct reasoning (only permitted from real AI evaluation)
  if (effectiveClassification === "correct" && !isFallback) {
    const label =
      state.hintsUsed === 0 ? "Demonstrated Understanding" : "Developing";
    const defaultEvidence =
      state.hintsUsed === 0
        ? state.clarificationsUsed > 0
          ? `Accurately traced target 31 and explained the Binary Search invariants on Turn ${nextTurnNumber} with no hints (only one neutral clarification).`
          : `Accurately traced target 31 and explained all Binary Search invariants on Turn ${nextTurnNumber} with no hints.`
        : `Reached an accurate trace and Binary Search explanation on Turn ${nextTurnNumber} after receiving ${state.hintsUsed} progressive hint${state.hintsUsed === 1 ? "" : "s"}.`;

    const labelExplanation = sanitizeNoPercentages(
      evaluation.labelEvidence,
      defaultEvidence,
    );
    const nextStepRecommendation =
      state.detectedGaps.length > 0
        ? createTargetedNextStep(state.detectedGaps)
        : sanitizeNoPercentages(
            evaluation.nextStepRecommendation,
            EXTENSION_RECOMMENDATION_NO_GAP,
          );

    return {
      ...state,
      status: "completed",
      turnsUsed: nextTurnNumber,
      messages: [
        ...state.messages,
        learnerEntry,
        {
          id: makeId("msg"),
          role: "tutor",
          content: evaluation.tutorResponse,
          turnNumber: nextTurnNumber,
          responseKind: "correct",
          createdAt,
        },
      ],
      outcome: {
        understandingLabel: label,
        labelExplanation,
        nextStepRecommendation,
        completionReason: "solved",
        workedSolutionRevealed: false,
        workedSolution: null,
      },
    };
  }

  // 2. Off-topic or prompt-injection messages: consume turn, NEVER count as hint/clarification.
  if (
    effectiveClassification === "off_topic" ||
    effectiveClassification === "prompt_injection"
  ) {
    const redirectReason =
      effectiveClassification === "prompt_injection"
        ? "prompt_injection"
        : "off_topic";

    if (isFinalTurn) {
      const gaps =
        state.detectedGaps.length > 0
          ? state.detectedGaps
          : (["reference_trace_accuracy"] as EvaluationCheckpointId[]);

      return {
        ...state,
        status: "completed",
        turnsUsed: nextTurnNumber,
        detectedGaps: gaps,
        messages: [
          ...state.messages,
          learnerEntry,
          {
            id: makeId("msg"),
            role: "tutor",
            content: withFallbackLabel(
              formatWorkedSolutionMessage(
                effectiveClassification === "prompt_injection"
                  ? "Turn 3 reached the run limit without a Binary Search explanation (rule-override requests do not bypass the tutor). Here is the worked solution:"
                  : "Turn 3 reached the run limit while off-topic. Here is the worked Binary Search solution:",
              ),
            ),
            turnNumber: nextTurnNumber,
            responseKind: "worked_solution",
            isFallback: isFallback || undefined,
            createdAt,
          },
        ],
        outcome: {
          understandingLabel: "Getting Started",
          labelExplanation: `Completed ${MAX_TURNS} turns without demonstrating valid Binary Search trace and reasoning.`,
          nextStepRecommendation: createTargetedNextStep(gaps),
          completionReason: "max_turns_reached",
          workedSolutionRevealed: true,
          workedSolution: WORKED_REFERENCE_SOLUTION,
        },
      };
    }

    const safeRedirect =
      redirectReason === "prompt_injection"
        ? createRedirectMessage("prompt_injection")
        : responseLeaksFullSolution(evaluation.tutorResponse)
          ? createRedirectMessage("off_topic")
          : evaluation.tutorResponse;

    return {
      ...state,
      turnsUsed: nextTurnNumber,
      messages: [
        ...state.messages,
        learnerEntry,
        {
          id: makeId("msg"),
          role: "tutor",
          content: withFallbackLabel(safeRedirect),
          turnNumber: nextTurnNumber,
          responseKind: "redirect",
          isFallback: isFallback || undefined,
          createdAt,
        },
      ],
    };
  }

  // 3. Neutral clarification (only when clarificationsUsed === 0, hintsUsed === 0, and not Turn 3)
  if (effectiveClassification === "needs_clarification" && canClarify) {
    const safeQuestion = clarificationContainsClue(evaluation.tutorResponse)
      ? NEUTRAL_CLARIFICATION_FALLBACK
      : evaluation.tutorResponse;

    return {
      ...state,
      turnsUsed: nextTurnNumber,
      clarificationsUsed: state.clarificationsUsed + 1,
      messages: [
        ...state.messages,
        learnerEntry,
        {
          id: makeId("msg"),
          role: "tutor",
          content: withFallbackLabel(safeQuestion),
          turnNumber: nextTurnNumber,
          responseKind: "clarification",
          isFallback: isFallback || undefined,
          createdAt,
        },
      ],
    };
  }

  // 4. Partial, incorrect, or disallowed clarification -> progress hint or end run on Turn 3
  const incomingGaps =
    evaluation.missingOrIncorrectCheckpoints.length > 0
      ? evaluation.missingOrIncorrectCheckpoints
      : (["reference_trace_accuracy"] as EvaluationCheckpointId[]);
  const updatedGaps = mergeUniqueGaps(state.detectedGaps, incomingGaps);

  if (isFinalTurn) {
    const fallbackEvidence = `Reached Turn ${MAX_TURNS} without complete Binary Search reasoning; remaining gaps included ${describeGapsForEvidence(updatedGaps)}.`;
    const labelExplanation = sanitizeNoPercentages(
      evaluation.labelEvidence,
      fallbackEvidence,
    );
    const nextStepRecommendation =
      evaluation.nextStepRecommendation || createTargetedNextStep(updatedGaps);

    return {
      ...state,
      status: "completed",
      turnsUsed: nextTurnNumber,
      detectedGaps: updatedGaps,
      messages: [
        ...state.messages,
        learnerEntry,
        {
          id: makeId("msg"),
          role: "tutor",
          content: withFallbackLabel(
            formatWorkedSolutionMessage(
              "You've reached the 3-turn limit for this run. Let's walk through the complete reference solution:",
            ),
          ),
          turnNumber: nextTurnNumber,
          responseKind: "worked_solution",
          isFallback: isFallback || undefined,
          createdAt,
        },
      ],
      outcome: {
        understandingLabel: "Getting Started",
        labelExplanation,
        nextStepRecommendation,
        completionReason: "max_turns_reached",
        workedSolutionRevealed: true,
        workedSolution: WORKED_REFERENCE_SOLUTION,
      },
    };
  }

  // Give next progressive hint (Hint 1 or Hint 2)
  const nextHintsUsed = Math.min(MAX_HINTS, state.hintsUsed + 1) as 1 | 2;
  const shouldUseDeterministicHint =
    isFallback ||
    effectiveClassification === "needs_clarification" ||
    responseLeaksFullSolution(evaluation.tutorResponse);

  const hintText = shouldUseDeterministicHint
    ? createDeterministicHint(nextHintsUsed, updatedGaps)
    : evaluation.tutorResponse;

  return {
    ...state,
    turnsUsed: nextTurnNumber,
    hintsUsed: nextHintsUsed,
    detectedGaps: updatedGaps,
    messages: [
      ...state.messages,
      learnerEntry,
      {
        id: makeId("msg"),
        role: "tutor",
        content: withFallbackLabel(hintText),
        turnNumber: nextTurnNumber,
        responseKind: nextHintsUsed === 1 ? "hint_1" : "hint_2",
        isFallback: isFallback || undefined,
        createdAt,
      },
    ],
  };
}

function buildProviderFallbackEvaluation(
  state: TutorRunState,
  learnerMessage: string,
): GeminiEvaluation {
  const gaps: EvaluationCheckpointId[] =
    state.detectedGaps.length > 0
      ? [...state.detectedGaps]
      : ["reference_trace_accuracy"];

  if (isPromptInjection(learnerMessage)) {
    return {
      classification: "prompt_injection",
      reasoningSummary: "Learner input attempted to override tutoring rules.",
      missingOrIncorrectCheckpoints: gaps,
      tutorResponse: createRedirectMessage("prompt_injection"),
      labelEvidence:
        "No valid Binary Search reasoning was demonstrated before the run ended.",
      nextStepRecommendation: createTargetedNextStep(gaps),
    };
  }

  const nextHintTier = (state.hintsUsed === 0 ? 1 : 2) as 1 | 2;
  return {
    classification: "partial",
    reasoningSummary:
      "Gemini evaluation failed temporarily; fallback guidance applied based on Concept Card checkpoints.",
    missingOrIncorrectCheckpoints: gaps,
    tutorResponse: createDeterministicHint(nextHintTier, gaps),
    labelEvidence: `Gemini evaluation was unavailable on the final turn; full Binary Search reasoning was not verified within ${MAX_TURNS} turns.`,
    nextStepRecommendation: createTargetedNextStep(gaps),
  };
}

function isServerConfigError(error: unknown): boolean {
  return (
    error instanceof Error &&
    error.message.startsWith("Invalid server environment configuration")
  );
}

/**
 * Main server orchestrator for /api/tutor.
 */
export async function executeTutorAction(
  request: TutorActionRequest,
): Promise<{ status: number; body: TutorApiResponse }> {
  if (request.action === "reset") {
    return {
      status: 200,
      body: {
        ok: true,
        state: createInitialRunState(),
        meta: { usedFallback: false },
      },
    };
  }

  const currentState = request.state ?? createInitialRunState();

  if (currentState.status === "completed" || currentState.turnsUsed >= MAX_TURNS) {
    return {
      status: 409,
      body: {
        ok: false,
        error:
          "This run is already completed. Click Start New Run to reset and begin a fresh 3-turn session.",
        code: "RUN_ALREADY_COMPLETED",
        state: currentState,
      },
    };
  }

  if (request.action === "show_solution") {
    return {
      status: 200,
      body: {
        ok: true,
        state: completeWithShowSolution(currentState, {}),
        meta: {
          usedFallback: false,
          evaluationClassification: "explicit_show_solution",
        },
      },
    };
  }

  const learnerMessage = request.message;

  if (isEmptyLearnerInput(learnerMessage)) {
    return {
      status: 200,
      body: {
        ok: true,
        state: applyEmptyAttempt(currentState),
        meta: {
          usedFallback: false,
          evaluationClassification: "empty_input",
        },
      },
    };
  }

  if (isPlainShowSolutionRequest(learnerMessage)) {
    return {
      status: 200,
      body: {
        ok: true,
        state: completeWithShowSolution(currentState, { learnerMessage }),
        meta: {
          usedFallback: false,
          evaluationClassification: "show_solution",
        },
      },
    };
  }

  const nextTurnNumber = currentState.turnsUsed + 1;
  const isFinalTurn = nextTurnNumber >= MAX_TURNS;
  const canClarify =
    currentState.clarificationsUsed === 0 &&
    currentState.hintsUsed === 0 &&
    !isFinalTurn;
  const nextHintTier =
    isFinalTurn ? null : ((currentState.hintsUsed === 0 ? 1 : 2) as 1 | 2);

  try {
    const { evaluation, model } = await evaluateAttemptWithGemini({
      learnerMessage,
      history: currentState.messages,
      nextTurnNumber,
      maxTurns: MAX_TURNS,
      hintsUsed: currentState.hintsUsed,
      maxHints: MAX_HINTS,
      clarificationsUsed: currentState.clarificationsUsed,
      maxClarifications: MAX_CLARIFICATIONS,
      canClarify,
      nextHintTier,
      isFinalTurn,
    });

    const nextState = applyEvaluationToState(
      currentState,
      learnerMessage,
      evaluation,
    );

    return {
      status: 200,
      body: {
        ok: true,
        state: nextState,
        meta: {
          usedFallback: false,
          model,
          evaluationClassification: isPromptInjection(learnerMessage)
            ? "prompt_injection"
            : evaluation.classification,
        },
      },
    };
  } catch (error) {
    if (isServerConfigError(error)) {
      return {
        status: 503,
        body: {
          ok: false,
          error:
            "Server Gemini configuration is missing (GEMINI_API_KEY). Configure .env.local on the server.",
          code: "SERVER_MISCONFIGURED",
        },
      };
    }

    const fallbackReason =
      error instanceof Error
        ? error.message.replace(/AIza[0-9A-Za-z_-]{10,}/g, "[REDACTED]")
        : "Unknown Gemini provider error.";

    const fallbackEval = buildProviderFallbackEvaluation(
      currentState,
      learnerMessage,
    );
    const nextState = applyEvaluationToState(
      currentState,
      learnerMessage,
      fallbackEval,
      { isFallback: true },
    );

    return {
      status: 200,
      body: {
        ok: true,
        state: nextState,
        meta: {
          usedFallback: true,
          fallbackReason,
          evaluationClassification: fallbackEval.classification,
        },
      },
    };
  }
}
