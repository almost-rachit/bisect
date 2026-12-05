"use client";

import { useCallback, useSyncExternalStore } from "react";
import { isSoundEnabled, playPointerClick, setSoundEnabled, SOUND_CHANGE_EVENT } from "@/lib/sound";
import type { LocalRunRecord } from "@/types/history";
import { LEARNER_LEVELS, type LearnerLevel } from "@/types/tutor";

const THEME_STORAGE_KEY = "bisect:theme";
const THEME_CHANGE_EVENT = "bisect-theme-change";
const LEARNER_LEVEL_STORAGE_KEY = "bisect:learner-level";
const LEARNER_LEVEL_CHANGE_EVENT = "bisect-learner-level-change";
const HISTORY_STORAGE_KEY = "bisect:run-history";
const HISTORY_CHANGE_EVENT = "bisect-history-change";

const EMPTY_HISTORY: LocalRunRecord[] = [];
let cachedHistoryRaw: string | null = null;
let cachedHistoryParsed: LocalRunRecord[] = EMPTY_HISTORY;

function subscribeWindowEvents(
  customEventName: string,
  callback: () => void,
): () => void {
  window.addEventListener(customEventName, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(customEventName, callback);
    window.removeEventListener("storage", callback);
  };
}

function getHistorySnapshot(): LocalRunRecord[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (raw === cachedHistoryRaw) {
      return cachedHistoryParsed;
    }
    cachedHistoryRaw = raw;
    if (!raw) {
      cachedHistoryParsed = EMPTY_HISTORY;
      return cachedHistoryParsed;
    }
    const parsed = JSON.parse(raw) as unknown;
    cachedHistoryParsed = Array.isArray(parsed)
      ? (parsed as LocalRunRecord[])
      : EMPTY_HISTORY;
    return cachedHistoryParsed;
  } catch {
    return EMPTY_HISTORY;
  }
}

function getHistoryServerSnapshot(): LocalRunRecord[] {
  return EMPTY_HISTORY;
}

/**
 * Persists and subscribes to local-only Run History in browser localStorage.
 * Never transmits user or student run history to any server.
 */
export function useLocalRunHistory() {
  const history = useSyncExternalStore(
    useCallback((cb) => subscribeWindowEvents(HISTORY_CHANGE_EVENT, cb), []),
    getHistorySnapshot,
    getHistoryServerSnapshot,
  );

  const appendRun = useCallback((record: LocalRunRecord) => {
    try {
      const current = getHistorySnapshot();
      const updated = [record, ...current].slice(0, 25);
      const serialized = JSON.stringify(updated);
      window.localStorage.setItem(HISTORY_STORAGE_KEY, serialized);
      cachedHistoryRaw = serialized;
      cachedHistoryParsed = updated;
      window.dispatchEvent(new Event(HISTORY_CHANGE_EVENT));
    } catch {
      // Ignore storage access issues
    }
  }, []);

  const clearHistory = useCallback(() => {
    try {
      window.localStorage.removeItem(HISTORY_STORAGE_KEY);
      cachedHistoryRaw = null;
      cachedHistoryParsed = EMPTY_HISTORY;
      window.dispatchEvent(new Event(HISTORY_CHANGE_EVENT));
    } catch {
      // Ignore storage access issues
    }
  }, []);

  return { history, appendRun, clearHistory };
}

function getThemeSnapshot(): boolean {
  return document.documentElement.classList.contains("dark");
}

function getThemeServerSnapshot(): boolean {
  return false;
}

/**
 * Synchronizes Light / Dark theme class and localStorage preference across tabs.
 */
export function useThemePreference() {
  const isDark = useSyncExternalStore(
    useCallback((cb) => subscribeWindowEvents(THEME_CHANGE_EVENT, cb), []),
    getThemeSnapshot,
    getThemeServerSnapshot,
  );

  const toggleTheme = useCallback(() => {
    const nextDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      window.localStorage.setItem(
        THEME_STORAGE_KEY,
        nextDark ? "dark" : "light",
      );
    } catch {
      // Ignore storage access issues
    }
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }, []);

  return { isDark, toggleTheme };
}

function getSoundServerSnapshot(): boolean {
  return false;
}

/**
 * Subscribes to opt-in Web Audio API sound effect preference (muted by default).
 */
export function useSoundPreference() {
  const soundEnabled = useSyncExternalStore(
    useCallback((cb) => subscribeWindowEvents(SOUND_CHANGE_EVENT, cb), []),
    isSoundEnabled,
    getSoundServerSnapshot,
  );

  const toggleSound = useCallback(() => {
    const next = !isSoundEnabled();
    setSoundEnabled(next);
    if (next) {
      playPointerClick(true);
    }
  }, []);

  return { soundEnabled, toggleSound };
}

function getLearnerLevelSnapshot(): LearnerLevel {
  try {
    const raw = window.localStorage.getItem(LEARNER_LEVEL_STORAGE_KEY);
    if (raw && (LEARNER_LEVELS as readonly string[]).includes(raw)) {
      return raw as LearnerLevel;
    }
    return "medium";
  } catch {
    return "medium";
  }
}

function getLearnerLevelServerSnapshot(): LearnerLevel {
  return "medium";
}

/**
 * Persists and subscribes to the selected LearnerLevel ("beginner" | "medium" | "pro").
 */
export function useLearnerLevelPreference() {
  const learnerLevel = useSyncExternalStore(
    useCallback(
      (cb) => subscribeWindowEvents(LEARNER_LEVEL_CHANGE_EVENT, cb),
      [],
    ),
    getLearnerLevelSnapshot,
    getLearnerLevelServerSnapshot,
  );

  const setLearnerLevel = useCallback((level: LearnerLevel) => {
    try {
      window.localStorage.setItem(LEARNER_LEVEL_STORAGE_KEY, level);
    } catch {
      // Ignore storage access issues
    }
    window.dispatchEvent(new Event(LEARNER_LEVEL_CHANGE_EVENT));
  }, []);

  return { learnerLevel, setLearnerLevel };
}
