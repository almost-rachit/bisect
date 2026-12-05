import { z } from "zod";

export const geminiTestRequestSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(1, "Prompt must not be empty.")
    .max(500, "Prompt must be 500 characters or fewer.")
    .optional(),
});

export type GeminiTestRequest = z.infer<typeof geminiTestRequestSchema>;

export interface GeminiTestResponse {
  ok: boolean;
  model?: string;
  reply?: string;
  error?: string;
  timestamp: string;
}
