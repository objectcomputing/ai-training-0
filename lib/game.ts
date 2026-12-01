import { scoreBonusGuess, scoreGuess } from "./scoring";
import type { Round, RoundScore } from "./types";

export const ROUNDS_PER_GAME = 5;

// title → loading → guessing ⇄ reveal (one pair per round) → bonus →
// bonus-reveal → over. A failed load goes to error.
export type Phase =
  "title" | "loading" | "guessing" | "reveal" | "bonus" | "bonus-reveal" | "over" | "error";

export type GameState = {
  phase: Phase;
  rounds: Round[];
  index: number; // the round being played; in the bonus phases, the bonus round
  guesses: number[];
  scores: RoundScore[];
  bonusGuess: number | null;
  bonusScore: RoundScore | null;
  error: string | null;
};

export type GameAction =
  | { type: "start" }
  | { type: "loaded"; rounds: Round[] }
  | { type: "failed"; message: string }
  | { type: "guess"; cents: number }
  | { type: "next" }
  | { type: "bonusGuess"; cents: number }
  | { type: "finish" }
  | { type: "restart" };

export const initialState: GameState = {
  phase: "title",
  rounds: [],
  index: 0,
  guesses: [],
  scores: [],
  bonusGuess: null,
  bonusScore: null,
  error: null,
};

// The bonus round replays the round with the earliest year (ties: the first).
// Returns -1 when there are no rounds.
export function bonusRoundIndex(rounds: Round[]): number {
  let best = -1;
  rounds.forEach((round, i) => {
    if (best === -1 || round.year < rounds[best].year) best = i;
  });
  return best;
}

export function totalScore(s: GameState): number {
  const rounds = s.scores.reduce((sum, score) => sum + score.points, 0);
  return rounds + (s.bonusScore?.points ?? 0);
}

function isCents(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

// Pure reducer. An action that does not make sense in the current phase (a
// double click, a late fetch result) returns the same state object unchanged.
//
// "start" works from title, over and error, so "Play again" and "Try again"
// can go straight to loading. "restart" works from any phase and always goes
// back to the title screen; the caller fetches only after "start".
export function gameReducer(s: GameState, a: GameAction): GameState {
  switch (a.type) {
    case "start":
      if (s.phase !== "title" && s.phase !== "over" && s.phase !== "error") return s;
      return { ...initialState, phase: "loading" };

    case "loaded":
      if (s.phase !== "loading") return s;
      // The rounds come from a fetch, so a malformed body must not crash the page.
      if (!Array.isArray(a.rounds) || a.rounds.length < ROUNDS_PER_GAME) {
        return { ...s, phase: "error", error: "Not enough rounds to play a game." };
      }
      return { ...s, phase: "guessing", rounds: a.rounds.slice(0, ROUNDS_PER_GAME), index: 0 };

    case "failed":
      if (s.phase !== "loading") return s;
      return { ...s, phase: "error", error: a.message };

    case "guess": {
      if (s.phase !== "guessing" || !isCents(a.cents)) return s;
      const score = scoreGuess(a.cents, s.rounds[s.index].answerCents);
      return {
        ...s,
        phase: "reveal",
        guesses: [...s.guesses, a.cents],
        scores: [...s.scores, score],
      };
    }

    case "next":
      if (s.phase !== "reveal") return s;
      if (s.index + 1 < s.rounds.length) {
        return { ...s, phase: "guessing", index: s.index + 1 };
      }
      return { ...s, phase: "bonus", index: bonusRoundIndex(s.rounds) };

    case "bonusGuess":
      if (s.phase !== "bonus" || !isCents(a.cents)) return s;
      return {
        ...s,
        phase: "bonus-reveal",
        bonusGuess: a.cents,
        bonusScore: scoreBonusGuess(a.cents, s.rounds[s.index].adjustedCents),
      };

    case "finish":
      if (s.phase !== "bonus-reveal") return s;
      return { ...s, phase: "over" };

    case "restart":
      return s.phase === "title" ? s : initialState;
  }
}
