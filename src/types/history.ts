import type { CompletionReason, UnderstandingLabel } from "@/types/tutor";

export interface LocalRunRecord {
  id: string;
  completedAt: string;
  understandingLabel: UnderstandingLabel;
  turnsUsed: number;
  hintsUsed: number;
  elapsedSeconds: number;
  completionReason: CompletionReason;
  labelExplanation: string;
  nextStepRecommendation: string;
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
