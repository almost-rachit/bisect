import { GoogleGenAI } from "@google/genai";
import { getServerEnv } from "@/lib/env";

if (typeof window !== "undefined") {
  throw new Error("Gemini client cannot be imported in client code.");
}

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey: string | null = null;

/**
 * Returns a memoized server-side GoogleGenAI client bound to GEMINI_API_KEY.
 */
export function getGeminiClient(): { client: GoogleGenAI; model: string } {
  const env = getServerEnv();

  if (!cachedClient || cachedApiKey !== env.GEMINI_API_KEY) {
    cachedClient = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
    cachedApiKey = env.GEMINI_API_KEY;
  }

  return {
    client: cachedClient,
    model: env.GEMINI_MODEL,
  };
}

export interface GeminiPingResult {
  model: string;
  reply: string;
}

/**
 * Executes a minimal text generation request against the configured Gemini model.
 */
export async function generateGeminiTestResponse(
  prompt: string,
): Promise<GeminiPingResult> {
  const { client, model } = getGeminiClient();

  const response = await client.models.generateContent({
    model,
    contents: prompt,
    config: {
      temperature: 0.2,
      maxOutputTokens: 128,
    },
  });

  return {
    model,
    reply: (response.text ?? "").trim(),
  };
}
