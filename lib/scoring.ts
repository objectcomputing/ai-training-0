import type { RoundScore } from "./types";

export const MAX_ROUND_POINTS = 100;
export const MAX_BONUS_POINTS = 200;
export const EXACT_BONUS = 50;

// Points for a guess that is offCents away from targetCents. Within 5% earns
// full marks, then points fall in a straight line to 0 at 50% off:
// max * (0.5 - off/target) / 0.45, rewritten in whole numbers so an exact
// half point always rounds up instead of depending on floating-point error.
export function closeness(offCents: number, targetCents: number, max: number): number {
  if (offCents * 20 <= targetCents) return max;
  return Math.max(0, Math.round((max * (targetCents - 2 * offCents) * 10) / (9 * targetCents)));
}

// Main rounds: closest without going over. Any guess above the answer busts
// (0 points), and a guess exact to the cent earns the exact bonus on top.
export function scoreGuess(guessCents: number, answerCents: number): RoundScore {
  if (guessCents > answerCents) return { points: 0, over: true, exact: false };
  if (guessCents === answerCents) {
    return { points: MAX_ROUND_POINTS + EXACT_BONUS, over: false, exact: true };
  }
  const points = closeness(answerCents - guessCents, answerCents, MAX_ROUND_POINTS);
  return { points, over: false, exact: false };
}

// Bonus round: guess the price in today's dollars. Going over is allowed, so
// it never busts and `over` is always false; only the distance counts.
export function scoreBonusGuess(guessCents: number, adjustedCents: number): RoundScore {
  if (guessCents === adjustedCents) {
    return { points: MAX_BONUS_POINTS + EXACT_BONUS, over: false, exact: true };
  }
  const points = closeness(Math.abs(guessCents - adjustedCents), adjustedCents, MAX_BONUS_POINTS);
  return { points, over: false, exact: false };
}
