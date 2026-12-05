const SOUND_STORAGE_KEY = "bisect:sound-enabled";
export const SOUND_CHANGE_EVENT = "bisect-sound-change";

let audioCtx: AudioContext | null = null;
let lastClickPlayedAt = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  if (!audioCtx) {
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {
      // Ignore autoplay resume errors
    });
  }
  return audioCtx;
}

export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SOUND_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? "true" : "false");
  } catch {
    // Ignore storage access issues
  }
  window.dispatchEvent(new Event(SOUND_CHANGE_EVENT));
}

/**
 * Plays a soft, crisp mechanical click for pointer and step adjustments
 * when sound feedback is opted in.
 */
export function playPointerClick(force = false): void {
  if (!force && !isSoundEnabled()) return;
  const timestamp =
    typeof performance !== "undefined" ? performance.now() : Date.now();
  if (timestamp - lastClickPlayedAt < 45) return;
  lastClickPlayedAt = timestamp;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(820, now);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.025);

    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.03);
  } catch {
    // Ignore Web Audio errors in restricted environments
  }
}

/**
 * Plays a clean two-note harmonic chime when a run finishes or reveals the solution.
 */
export function playCompletionChime(): void {
  if (!isSoundEnabled()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const notes = [523.25, 783.99]; // C5 -> G5
    const baseTime = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const start = baseTime + idx * 0.095;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.045, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + 0.3);
    });
  } catch {
    // Ignore Web Audio errors in restricted environments
  }
}
