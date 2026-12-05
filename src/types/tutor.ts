import { z } from "zod";
import {
  EVALUATION_CHECKPOINTS,
  type EvaluationCheckpointId,
  type WorkedSolution,
} from "@/lib/tutor/concept-card";

export const LEARNER_LEVELS = ["beginner", "medium", "pro"] as const;

export type LearnerLevel = (typeof LEARNER_LEVELS)[number];

export const learnerLevelSchema = z.enum(LEARNER_LEVELS);

export const MAX_TURNS = 3 as const;
export const MAX_HINTS = 2 as const;
export const MAX_CLARIFICATIONS = 1 as const;

export const UNDERSTANDING_LABELS = [
  "Demonstrated Understanding",
  "Developing",
  "Getting Started",
] as const;

export type UnderstandingLabel = (typeof UNDERSTANDING_LABELS)[number];

export const understandingLabelSchema = z.enum(UNDERSTANDING_LABELS);

export const checkpointIdSchema = z.enum(
  Object.keys(EVALUATION_CHECKPOINTS) as [
    EvaluationCheckpointId,
    ...EvaluationCheckpointId[],
  ],
);

export const tutorResponseKindSchema = z.enum([
  "welcome",
  "correct",
  "clarification",
  "hint_1",
  "hint_2",
  "redirect",
  "worked_solution",
]);

export type TutorResponseKind = z.infer<typeof tutorResponseKindSchema>;

export const tutorMessageSchema = z.object({
  id: z.string().min(1),
  role: z.enum(["learner", "tutor"]),
  content: z.string(),
  turnNumber: z.number().int().min(0).max(MAX_TURNS),
  responseKind: tutorResponseKindSchema.optional(),
  isFallback: z.boolean().optional(),
  createdAt: z.string().min(1),
});

export type TutorMessage = z.infer<typeof tutorMessageSchema>;

export const workedSolutionSchema: z.ZodType<WorkedSolution> = z.object({
  array: z.array(z.number()),
  target: z.number(),
  iterations: z.array(
    z.object({
      iteration: z.number().int().positive(),
      low: z.number().int().nonnegative(),
      high: z.number().int().nonnegative(),
      mid: z.number().int().nonnegative(),
      midValue: z.number(),
      comparison: z.string().min(1),
      action: z.string().min(1),
    }),
  ),
  middleElementsInspected: z.number().int().positive(),
  foundIndex: z.number().int().nonnegative(),
  searchSuccessful: z.boolean(),
  summaryExplanation: z.string().min(1),
});

export const completionReasonSchema = z.enum([
  "solved",
  "max_turns_reached",
  "show_solution",
]);

export type CompletionReason = z.infer<typeof completionReasonSchema>;

export const tutorRunOutcomeSchema = z.object({
  understandingLabel: understandingLabelSchema,
  labelExplanation: z.string().min(1),
  nextStepRecommendation: z.string().min(1),
  completionReason: completionReasonSchema,
  workedSolutionRevealed: z.boolean(),
  workedSolution: workedSolutionSchema.nullable(),
});

export type TutorRunOutcome = z.infer<typeof tutorRunOutcomeSchema>;

export const tutorRunStateSchema = z
  .object({
    runId: z.string().min(1),
    status: z.enum(["active", "completed"]),
    turnsUsed: z.number().int().min(0).max(MAX_TURNS),
    maxTurns: z.literal(MAX_TURNS),
    hintsUsed: z.number().int().min(0).max(MAX_HINTS),
    maxHints: z.literal(MAX_HINTS),
    clarificationsUsed: z.number().int().min(0).max(MAX_CLARIFICATIONS),
    maxClarifications: z.literal(MAX_CLARIFICATIONS),
    detectedGaps: z.array(checkpointIdSchema),
    messages: z.array(tutorMessageSchema).min(1),
    outcome: tutorRunOutcomeSchema.nullable(),
  })
  .superRefine((state, ctx) => {
    if (state.status === "completed" && state.outcome === null) {
      ctx.addIssue({
        code: "custom",
        message: "Completed runs must include an outcome.",
      });
    }
    if (state.status === "active" && state.outcome !== null) {
      ctx.addIssue({
        code: "custom",
        message: "Active runs cannot include an outcome.",
      });
    }
    if (state.clarificationsUsed > 0 && state.hintsUsed > 1) {
      ctx.addIssue({
        code: "custom",
        message:
          "At most 1 hint may be given after a neutral clarification in a 3-turn run.",
      });
    }
    if (state.hintsUsed + state.clarificationsUsed > state.turnsUsed) {
      ctx.addIssue({
        code: "custom",
        message: "Hints and clarifications cannot exceed turns used.",
      });
    }
  });

export type TutorRunState = z.infer<typeof tutorRunStateSchema>;

export const geminiClassificationSchema = z.enum([
  "correct",
  "partial",
  "incorrect",
  "needs_clarification",
  "off_topic",
  "prompt_injection",
  "show_solution",
]);

export type GeminiClassification = z.infer<typeof geminiClassificationSchema>;

export const geminiEvaluationSchema = z.object({
  classification: geminiClassificationSchema,
  reasoningSummary: z.string().trim().min(1),
  missingOrIncorrectCheckpoints: z.array(checkpointIdSchema),
  tutorResponse: z.string().trim().min(1),
  labelEvidence: z.string().trim().min(1),
  nextStepRecommendation: z.string().trim().min(1),
});

export type GeminiEvaluation = z.infer<typeof geminiEvaluationSchema>;

export const tutorActionRequestSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("reset"),
  }),
  z.object({
    action: z.literal("show_solution"),
    state: tutorRunStateSchema.optional(),
  }),
  z.object({
    action: z.literal("attempt"),
    message: z
      .string()
      .max(2000, "Message must be 2000 characters or fewer.")
      .default(""),
    state: tutorRunStateSchema.optional(),
    learnerLevel: learnerLevelSchema.default("medium"),
  }),
]);

export type TutorActionRequest = z.infer<typeof tutorActionRequestSchema>;

export interface TutorApiResponse {
  ok: boolean;
  state?: TutorRunState;
  meta?: {
    usedFallback: boolean;
    fallbackReason?: string;
    model?: string;
    evaluationClassification?: GeminiClassification | "empty_input" | "explicit_show_solution";
  };
  error?: string;
  code?:
    | "INVALID_REQUEST"
    | "RUN_ALREADY_COMPLETED"
    | "SERVER_MISCONFIGURED"
    | "INTERNAL_ERROR";
}
