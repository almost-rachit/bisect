const PREFERRED_ENGLISH_VOICES = [
  "Google US English",
  "Samantha",
  "Daniel",
  "Alex",
  "Karen",
] as const;

export interface SpeechHandle {
  cancel: () => void;
}

/**
 * Returns true when running in a browser that exposes the Web Speech API.
 */
export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance !== "undefined"
  );
}

/**
 * Selects the cleanest available English system voice (preferring Google US English,
 * Samantha, or Daniel when available) for clear algorithmic narration.
 */
export function pickPreferredEnglishVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSynthesisSupported()) return null;
  try {
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;

    for (const preferredName of PREFERRED_ENGLISH_VOICES) {
      const exact = voices.find((v) =>
        v.name.toLowerCase().includes(preferredName.toLowerCase()),
      );
      if (exact) return exact;
    }

    const usVoice = voices.find((v) => v.lang.toLowerCase().startsWith("en-us"));
    if (usVoice) return usVoice;

    return voices.find((v) => v.lang.toLowerCase().startsWith("en")) ?? null;
  } catch {
    return null;
  }
}

/**
 * Immediately stops any active or queued Web Speech synthesis narration.
 * Safe to invoke during SSR or on unmount.
 */
export function stopSpeechNarration(): void {
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech synthesis cancellation errors
  }
}

/**
 * Speaks a single narration sentence with Web Speech API (rate 1.0, en-US),
 * calling `onDone` cleanly on completion — with a deterministic timer fallback
 * when `window.speechSynthesis` is unavailable or yields no voices.
 */
export function speakNarrationBeat(
  text: string,
  onDone: () => void,
): SpeechHandle {
  let cancelled = false;
  let fallbackTimer: number | null = null;
  let settled = false;

  const finish = () => {
    if (cancelled || settled) return;
    settled = true;
    if (fallbackTimer !== null && typeof window !== "undefined") {
      window.clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    onDone();
  };

  const estimatedReadMs = Math.max(2800, Math.min(7200, text.length * 62));

  if (!isSpeechSynthesisSupported()) {
    if (typeof window !== "undefined") {
      fallbackTimer = window.setTimeout(finish, estimatedReadMs);
    }
    return {
      cancel: () => {
        cancelled = true;
        if (fallbackTimer !== null && typeof window !== "undefined") {
          window.clearTimeout(fallbackTimer);
          fallbackTimer = null;
        }
      },
    };
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(text);
    const voice = pickPreferredEnglishVoice();
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = "en-US";
    }
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onend = () => {
      finish();
    };
    utterance.onerror = () => {
      finish();
    };

    // Guard against browsers where speechSynthesis silently stalls without firing onend
    fallbackTimer = window.setTimeout(finish, estimatedReadMs + 2500);
    window.speechSynthesis.speak(utterance);
  } catch {
    if (typeof window !== "undefined") {
      fallbackTimer = window.setTimeout(finish, estimatedReadMs);
    }
  }

  return {
    cancel: () => {
      cancelled = true;
      if (fallbackTimer !== null && typeof window !== "undefined") {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      stopSpeechNarration();
    },
  };
}
