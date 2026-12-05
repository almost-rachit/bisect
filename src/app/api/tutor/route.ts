import { NextRequest, NextResponse } from "next/server";
import { executeTutorAction } from "@/lib/tutor/orchestrator";
import { createInitialRunState } from "@/lib/tutor/state-machine";
import {
  tutorActionRequestSchema,
  type TutorApiResponse,
} from "@/types/tutor";

/**
 * GET /api/tutor returns a fresh initial run state without consuming a turn.
 */
export async function GET() {
  return NextResponse.json<TutorApiResponse>(
    {
      ok: true,
      state: createInitialRunState(),
      meta: { usedFallback: false },
    },
    { status: 200 },
  );
}

/**
 * POST /api/tutor validates learner actions/state with Zod, enforces all
 * Binary Search tutoring state machine rules, and invokes Gemini server-side.
 */
export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json<TutorApiResponse>(
      {
        ok: false,
        error: "Invalid JSON request body.",
        code: "INVALID_REQUEST",
      },
      { status: 400 },
    );
  }

  const parsed = tutorActionRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json<TutorApiResponse>(
      {
        ok: false,
        error: parsed.error.issues.map((issue) => issue.message).join(" "),
        code: "INVALID_REQUEST",
      },
      { status: 400 },
    );
  }

  const result = await executeTutorAction({
    ...parsed.data,
    ...(parsed.data.action === "attempt"
      ? { learnerLevel: parsed.data.learnerLevel ?? "medium" }
      : {}),
  });
  return NextResponse.json<TutorApiResponse>(result.body, {
    status: result.status,
  });
}
