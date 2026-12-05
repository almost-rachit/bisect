import { z } from "zod";

if (typeof window !== "undefined") {
  throw new Error("Server environment configuration cannot be imported in client code.");
}

const serverEnvSchema = z.object({
  GEMINI_API_KEY: z
    .string({ error: "GEMINI_API_KEY is required on the server." })
    .trim()
    .min(1, "GEMINI_API_KEY is required on the server."),
  GEMINI_MODEL: z
    .string()
    .trim()
    .min(1)
    .default("gemini-2.5-flash"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/**
 * Validates and returns server-only environment variables.
 * Never call or import this module from Client Components.
 */
export function getServerEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse({
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GEMINI_MODEL: process.env.GEMINI_MODEL || undefined,
  });

  if (!parsed.success) {
    const message = parsed.error.issues
      .map((issue) => issue.message)
      .join(" ");
    throw new Error(`Invalid server environment configuration: ${message}`);
  }

  return parsed.data;
}
