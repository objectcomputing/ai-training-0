import { useCallback, useSyncExternalStore } from "react";

// The player's best total, kept in localStorage so it survives a reload.
export const BEST_SCORE_KEY = "price-time-machine:best-score";

// Returns the stored best score, or null when there is none, the value is not
// a whole number of points, or storage is unavailable (private mode, blocked).
export function readBestScore(storage: Storage): number | null {
  try {
    const raw = storage.getItem(BEST_SCORE_KEY);
    if (raw === null || !/^\d+$/.test(raw)) return null;
    const score = Number(raw);
    return Number.isSafeInteger(score) ? score : null;
  } catch {
    return null;
  }
}

// Stores score if it beats the current best and returns the best score after
// saving. A storage that throws on write still gets the right answer back.
export function saveBestScore(storage: Storage, score: number): number {
  const current = readBestScore(storage);
  if (!Number.isSafeInteger(score) || score < 0) return current ?? 0;
  if (current !== null && current >= score) return current;
  try {
    storage.setItem(BEST_SCORE_KEY, String(score));
  } catch {
    // Storage full or blocked: the best score just won't persist.
  }
  return score;
}

// Same-tab subscribers; the "storage" event only fires in other tabs.
const listeners = new Set<() => void>();

function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function getSnapshot(): number | null {
  const storage = browserStorage();
  return storage ? readBestScore(storage) : null;
}

// The server has no localStorage, so it renders "no best score" and the
// client fills it in after hydration without a mismatch.
function getServerSnapshot(): null {
  return null;
}

export function useBestScore(): [number | null, (score: number) => void] {
  const best = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const save = useCallback((score: number) => {
    const storage = browserStorage();
    if (!storage) return;
    saveBestScore(storage, score);
    listeners.forEach((listener) => listener());
  }, []);
  return [best, save];
}
