import { describe, expect, it } from "vitest";
import { SAMPLE_EARLIEST_ROUND_INDEX, SAMPLE_ROUNDS } from "./fixtures";
import {
  bonusRoundIndex,
  gameReducer,
  type GameAction,
  type GameState,
  initialState,
  ROUNDS_PER_GAME,
  totalScore,
} from "./game";
import type { Round } from "./types";

function play(actions: GameAction[], from: GameState = initialState): GameState {
  return actions.reduce(gameReducer, from);
}

const loaded = play([{ type: "start" }, { type: "loaded", rounds: SAMPLE_ROUNDS }]);

// Plays all five main rounds with the given guesses and moves on to the bonus.
function throughMainRounds(guesses: number[]): GameState {
  return play(
    guesses.flatMap((cents): GameAction[] => [{ type: "guess", cents }, { type: "next" }]),
    loaded,
  );
}

describe("gameReducer", () => {
  it("plays a perfect game for 1000 points", () => {
    let s = play([{ type: "start" }]);
    expect(s.phase).toBe("loading");

    s = gameReducer(s, { type: "loaded", rounds: SAMPLE_ROUNDS });
    expect(s).toMatchObject({ phase: "guessing", index: 0, rounds: SAMPLE_ROUNDS });

    for (let i = 0; i < ROUNDS_PER_GAME; i++) {
      expect(s).toMatchObject({ phase: "guessing", index: i });
      s = gameReducer(s, { type: "guess", cents: SAMPLE_ROUNDS[i].answerCents });
      expect(s.phase).toBe("reveal");
      expect(s.scores[i]).toEqual({ points: 150, over: false, exact: true });
      s = gameReducer(s, { type: "next" });
    }

    expect(s).toMatchObject({ phase: "bonus", index: SAMPLE_EARLIEST_ROUND_INDEX });
    const bonus = SAMPLE_ROUNDS[SAMPLE_EARLIEST_ROUND_INDEX];
    s = gameReducer(s, { type: "bonusGuess", cents: bonus.adjustedCents });
    expect(s).toMatchObject({ phase: "bonus-reveal", bonusGuess: bonus.adjustedCents });
    expect(s.bonusScore).toEqual({ points: 250, over: false, exact: true });

    s = gameReducer(s, { type: "finish" });
    expect(s.phase).toBe("over");
    expect(s.guesses).toEqual(SAMPLE_ROUNDS.map((r) => r.answerCents));
    expect(totalScore(s)).toBe(1000);
  });

  it("records busts and partial scores", () => {
    // Eggs 141¢ goes over, bread 55¢ is exact, gas 122¢ is 50% under, milk 319¢
    // is under 5% off, bananas 49¢ is 24.5% under.
    const s = throughMainRounds([142, 55, 61, 304, 37]);
    expect(s.scores.map((score) => score.points)).toEqual([0, 150, 0, 100, 57]);
    expect(s.scores[0].over).toBe(true);
    expect(totalScore(s)).toBe(307);
  });

  it("scores the bonus against the earliest round's price in today's dollars", () => {
    // Gas 1980 is 491¢ today; 10% over still scores.
    const s = gameReducer(throughMainRounds([0, 0, 0, 0, 0]), { type: "bonusGuess", cents: 540 });
    expect(s.bonusScore).toEqual({ points: 178, over: false, exact: false });
    expect(totalScore(s)).toBe(178);
  });

  it("goes to error when loading fails", () => {
    const s = play([{ type: "start" }, { type: "failed", message: "FRED is down" }]);
    expect(s).toMatchObject({ phase: "error", error: "FRED is down" });
  });

  it("goes to error when too few rounds arrive", () => {
    const s = play([{ type: "start" }, { type: "loaded", rounds: SAMPLE_ROUNDS.slice(0, 4) }]);
    expect(s.phase).toBe("error");
    expect(s.error).toBeTruthy();
  });

  it("goes to error instead of crashing when the rounds are missing or not a list", () => {
    // What a 200 response of {} or {"rounds": null} turns into.
    for (const rounds of [undefined, null, {}, "rounds"]) {
      const s = play([{ type: "start" }, { type: "loaded", rounds: rounds as unknown as Round[] }]);
      expect(s.phase).toBe("error");
      expect(s.error).toBeTruthy();
    }
  });

  it("can start again from over or error with a clean slate", () => {
    const over = play(
      [{ type: "bonusGuess", cents: 100 }, { type: "finish" }],
      throughMainRounds([1, 2, 3, 4, 5]),
    );
    const failed = play([{ type: "start" }, { type: "failed", message: "x" }]);
    for (const s of [over, failed]) {
      expect(gameReducer(s, { type: "start" })).toEqual({ ...initialState, phase: "loading" });
    }
  });

  it("restarts to the title screen from any phase", () => {
    expect(gameReducer(loaded, { type: "restart" })).toBe(initialState);
    expect(gameReducer(play([{ type: "start" }]), { type: "restart" })).toBe(initialState);
    expect(gameReducer(initialState, { type: "restart" })).toBe(initialState);
  });

  it("ignores a fetch result that arrives after a restart", () => {
    const s = play([{ type: "start" }, { type: "restart" }]);
    expect(gameReducer(s, { type: "loaded", rounds: SAMPLE_ROUNDS })).toBe(s);
  });

  it.each<[string, GameState, GameAction]>([
    ["guess on the title screen", initialState, { type: "guess", cents: 100 }],
    ["start while playing", loaded, { type: "start" }],
    ["loaded while playing", loaded, { type: "loaded", rounds: SAMPLE_ROUNDS }],
    ["failed while playing", loaded, { type: "failed", message: "x" }],
    ["next before guessing", loaded, { type: "next" }],
    ["bonusGuess in a main round", loaded, { type: "bonusGuess", cents: 100 }],
    ["finish in a main round", loaded, { type: "finish" }],
    [
      "a second guess in reveal",
      gameReducer(loaded, { type: "guess", cents: 100 }),
      { type: "guess", cents: 100 },
    ],
    ["a negative guess", loaded, { type: "guess", cents: -1 }],
    ["a fractional guess", loaded, { type: "guess", cents: 1.5 }],
    ["a NaN guess", loaded, { type: "guess", cents: NaN }],
  ])("ignores %s", (_, s, action) => {
    expect(gameReducer(s, action)).toBe(s);
  });

  it("ignores a second bonus guess and an invalid one", () => {
    const bonus = throughMainRounds([0, 0, 0, 0, 0]);
    expect(gameReducer(bonus, { type: "bonusGuess", cents: -5 })).toBe(bonus);
    const revealed = gameReducer(bonus, { type: "bonusGuess", cents: 100 });
    expect(gameReducer(revealed, { type: "bonusGuess", cents: 200 })).toBe(revealed);
    expect(gameReducer(revealed, { type: "next" })).toBe(revealed);
  });
});

describe("bonusRoundIndex", () => {
  const withYears = (years: number[]): Round[] =>
    years.map((year) => ({ ...SAMPLE_ROUNDS[0], year }));

  it("picks the earliest year", () => {
    expect(bonusRoundIndex(SAMPLE_ROUNDS)).toBe(SAMPLE_EARLIEST_ROUND_INDEX);
  });

  it("picks the first of tied years", () => {
    expect(bonusRoundIndex(withYears([2000, 1990, 1995, 1990]))).toBe(1);
  });

  it("returns -1 for no rounds", () => {
    expect(bonusRoundIndex([])).toBe(-1);
  });
});
