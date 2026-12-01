import type { RoundScore } from "./types";

export const MAX_ROUND_POINTS = 100;
export const MAX_BONUS_POINTS = 200;
export const EXACT_BONUS = 50;

// Points for a guess that is off by errorFraction (0.1 = 10% off). Within 5%
// earns full marks, then points fall in a straight line to 0 at 50% off.
export function closeness(errorFraction: number, max: number): number {
  if (errorFraction <= 0.05) return max;
  return Math.max(0, Math.round((max * (0.5 - errorFraction)) / 0.45));
}

// Main rounds: closest without going over. Any guess above the answer busts
// (0 points), and a guess exact to the cent earns the exact bonus on top.
export function scoreGuess(guessCents: number, answerCents: number): RoundScore {
  if (guessCents > answerCents) return { points: 0, over: true, exact: false };
  if (guessCents === answerCents) {
    return { points: MAX_ROUND_POINTS + EXACT_BONUS, over: false, exact: true };
  }
  const error = (answerCents - guessCents) / answerCents;
  return { points: closeness(error, MAX_ROUND_POINTS), over: false, exact: false };
}

// Bonus round: guess the price in today's dollars. Going over is allowed, so
// it never busts and `over` is always false; only the distance counts.
export function scoreBonusGuess(guessCents: number, adjustedCents: number): RoundScore {
  if (guessCents === adjustedCents) {
    return { points: MAX_BONUS_POINTS + EXACT_BONUS, over: false, exact: true };
  }
  const error = Math.abs(guessCents - adjustedCents) / adjustedCents;
  return { points: closeness(error, MAX_BONUS_POINTS), over: false, exact: false };
}
