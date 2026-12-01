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
    [0.05, 100],
    [0.1, 89],
    [0.25, 56],
    [0.5, 0],
    [0.9, 0],
  ])("scores an error of %s as %i of 100", (error, points) => {
    expect(closeness(error, 100)).toBe(points);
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
