import { evaluateAttemptWithGemini } from "@/lib/tutor/gemini-evaluator";
import {
  isEmptyLearnerInput,
  isPlainShowSolutionRequest,
  isPromptInjection,
} from "@/lib/tutor/guards";
import {
  applyEmptyAttempt,
  applyEvaluationToState,
  buildProviderFallbackEvaluation,
  completeWithShowSolution,
  createInitialRunState,
} from "@/lib/tutor/state-machine";
import {
  MAX_CLARIFICATIONS,
  MAX_HINTS,
  MAX_TURNS,
  type TutorActionRequest,
  type TutorApiResponse,
} from "@/types/tutor";

function isServerConfigError(error: unknown): boolean {
  return (
    error instanceof Error &&
    error.message.startsWith("Invalid server environment configuration")
  );
}

function sanitizeProviderError(error: unknown): string {
  if (!(error instanceof Error)) {
    return "Unknown Gemini provider error.";
  }
  return error.message
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, "[REDACTED]")
    .split("\n")[0]
    .slice(0, 240);
}

/**
 * Coordinates /api/tutor requests between deterministic pre-guards,
 * server-side Gemini evaluation, and the pure tutor state machine.
 *
 * Enforces precedence invariants:
 * - Already completed runs return HTTP 409 without mutating progress.
 * - Empty inputs consume a turn deterministically without calling Gemini.
 * - Prompt-injection checks always run before plain-text Show Solution checks.
 * - Gemini outages fall back deterministically via buildProviderFallbackEvaluation
 *   (which never awards Demonstrated Understanding or leaks secrets/stack traces).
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

  // Prompt-injection detection MUST precede plain-text Show Solution detection.
  if (
    !isPromptInjection(learnerMessage) &&
    isPlainShowSolutionRequest(learnerMessage)
  ) {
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
      learnerLevel: request.learnerLevel ?? "medium",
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

    const fallbackReason = sanitizeProviderError(error);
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
