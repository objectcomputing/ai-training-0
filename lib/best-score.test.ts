import { describe, expect, it } from "vitest";
import { BEST_SCORE_KEY, readBestScore, saveBestScore } from "./best-score";

// A minimal in-memory Storage, since tests run in Node without a DOM.
class FakeStorage implements Storage {
  private data = new Map<string, string>();
  get length() {
    return this.data.size;
  }
  clear() {
    this.data.clear();
  }
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  key(index: number) {
    return [...this.data.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

// Like Safari private mode or a blocked site: every access throws.
class ThrowingStorage extends FakeStorage {
  getItem(): string | null {
    throw new Error("SecurityError");
  }
  setItem(): void {
    throw new Error("QuotaExceededError");
  }
}

function storageWith(value: string): Storage {
  const storage = new FakeStorage();
  storage.setItem(BEST_SCORE_KEY, value);
  return storage;
}

describe("readBestScore", () => {
  it("returns null when nothing is stored", () => {
    expect(readBestScore(new FakeStorage())).toBeNull();
  });

  it("reads a stored score", () => {
    expect(readBestScore(storageWith("640"))).toBe(640);
    expect(readBestScore(storageWith("0"))).toBe(0);
  });

  it.each(["", "abc", "-5", "1.5", "1e3", " 12", "Infinity", "99999999999999999999"])(
    "ignores the garbage value %j",
    (value) => {
      expect(readBestScore(storageWith(value))).toBeNull();
    },
  );

  it("returns null when storage throws", () => {
    expect(readBestScore(new ThrowingStorage())).toBeNull();
  });
});

describe("saveBestScore", () => {
  it("saves the first score", () => {
    const storage = new FakeStorage();
    expect(saveBestScore(storage, 420)).toBe(420);
    expect(readBestScore(storage)).toBe(420);
  });

  it("keeps the higher of the old and new scores", () => {
    const storage = storageWith("500");
    expect(saveBestScore(storage, 300)).toBe(500);
    expect(readBestScore(storage)).toBe(500);
    expect(saveBestScore(storage, 900)).toBe(900);
    expect(readBestScore(storage)).toBe(900);
  });

  it("replaces a garbage value", () => {
    const storage = storageWith("not a number");
    expect(saveBestScore(storage, 120)).toBe(120);
    expect(readBestScore(storage)).toBe(120);
  });

  it("ignores an invalid score", () => {
    const storage = storageWith("500");
    expect(saveBestScore(storage, -1)).toBe(500);
    expect(saveBestScore(storage, NaN)).toBe(500);
    expect(saveBestScore(new FakeStorage(), 2.5)).toBe(0);
  });

  it("returns the score without throwing when storage throws", () => {
    expect(saveBestScore(new ThrowingStorage(), 750)).toBe(750);
  });
});
