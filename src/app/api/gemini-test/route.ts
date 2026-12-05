import { NextRequest, NextResponse } from "next/server";
import { generateGeminiTestResponse } from "@/lib/gemini";
import {
  geminiTestRequestSchema,
  type GeminiTestResponse,
} from "@/types/gemini";

const DEFAULT_TEST_PROMPT =
  "Respond in one concise sentence confirming the Bisect server connection is active.";

function sanitizeErrorMessage(error: unknown): string {
  if (!(error instanceof Error)) {
    return "Unknown Gemini request error.";
  }

  // Strip any accidental key-like query tokens before returning to caller.
  return error.message.replace(/AIza[0-9A-Za-z_-]{10,}/g, "[REDACTED]");
}

async function handleGeminiTest(
  prompt: string,
): Promise<NextResponse<GeminiTestResponse>> {
  const timestamp = new Date().toISOString();

  try {
    const result = await generateGeminiTestResponse(prompt);

    return NextResponse.json(
      {
        ok: true,
        model: result.model,
        reply: result.reply,
        timestamp,
      },
      { status: 200 },
    );
  } catch (error) {
    const message = sanitizeErrorMessage(error);
    const isConfigError = message.startsWith(
      "Invalid server environment configuration",
    );

    return NextResponse.json(
      {
        ok: false,
        error: message,
        timestamp,
      },
      { status: isConfigError ? 503 : 502 },
    );
  }
}

export async function GET(request: NextRequest) {
  const promptParam = request.nextUrl.searchParams.get("prompt");
  const parsed = geminiTestRequestSchema.safeParse({
    prompt: promptParam ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json<GeminiTestResponse>(
      {
        ok: false,
        error: parsed.error.issues.map((issue) => issue.message).join(" "),
        timestamp: new Date().toISOString(),
      },
      { status: 400 },
    );
  }

  return handleGeminiTest(parsed.data.prompt ?? DEFAULT_TEST_PROMPT);
}

export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json<GeminiTestResponse>(
      {
        ok: false,
        error: "Invalid JSON request body.",
        timestamp: new Date().toISOString(),
      },
      { status: 400 },
    );
  }

  const parsed = geminiTestRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json<GeminiTestResponse>(
      {
        ok: false,
        error: parsed.error.issues.map((issue) => issue.message).join(" "),
        timestamp: new Date().toISOString(),
      },
      { status: 400 },
    );
  }

  return handleGeminiTest(parsed.data.prompt ?? DEFAULT_TEST_PROMPT);
}
