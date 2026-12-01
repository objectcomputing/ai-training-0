import { describe, expect, it } from "vitest";
import {
  closeness,
  EXACT_BONUS,
  MAX_BONUS_POINTS,
  MAX_ROUND_POINTS,
  scoreBonusGuess,
  scoreGuess,
} from "./scoring";

describe("closeness", () => {
  it.each([
    [0, 100],
    [5, 100],
    [10, 89],
    [25, 56],
    [50, 0],
    [90, 0],
  ])("scores %i¢ off a 100¢ price as %i of 100", (off, points) => {
    expect(closeness(off, 100, 100)).toBe(points);
  });

  it("rounds an exact half point up", () => {
    // 157¢ off 800¢ is exactly 67.5 points; floating point used to give 67.
    expect(closeness(157, 800, 100)).toBe(68);
    expect(scoreGuess(643, 800).points).toBe(68);
  });
});

describe("scoreGuess (answer 88¢)", () => {
  it.each([
    [88, 150],
    [89, 0],
    [84, 100],
    [66, 56],
    [44, 0],
    [0, 0],
  ])("guess %i¢ scores %i", (guess, points) => {
    expect(scoreGuess(guess, 88).points).toBe(points);
  });

  it("marks an exact guess", () => {
    expect(scoreGuess(88, 88)).toEqual({
      points: MAX_ROUND_POINTS + EXACT_BONUS,
      over: false,
      exact: true,
    });
  });

  it("busts any guess over the answer", () => {
    expect(scoreGuess(89, 88)).toEqual({ points: 0, over: true, exact: false });
    expect(scoreGuess(10_000, 88).over).toBe(true);
  });
});

describe("scoreBonusGuess (adjusted 300¢)", () => {
  it.each([
    [300, 250],
    [330, 178],
    [270, 178],
    [310, 200],
    [450, 0],
  ])("guess %i¢ scores %i", (guess, points) => {
    expect(scoreBonusGuess(guess, 300).points).toBe(points);
  });

  it("does not bust a guess over the price", () => {
    expect(scoreBonusGuess(330, 300)).toEqual({ points: 178, over: false, exact: false });
  });

  it("marks an exact guess", () => {
    expect(scoreBonusGuess(300, 300)).toEqual({
      points: MAX_BONUS_POINTS + EXACT_BONUS,
      over: false,
      exact: true,
    });
  });
});
