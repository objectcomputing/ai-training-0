"use client";

import { useEffect, useReducer, useRef } from "react";
import { useBestScore } from "@/lib/best-score";
import { gameReducer, initialState, ROUNDS_PER_GAME, totalScore } from "@/lib/game";
import { EXACT_BONUS, MAX_BONUS_POINTS, MAX_ROUND_POINTS } from "@/lib/scoring";
import type { GameResponse } from "@/lib/types";
import { GuessForm } from "./guess-form";
import { ShowTitle } from "./marquee-frame";
import { PriceTag } from "./price-tag";
import { Reveal } from "./reveal";
import { Scoreboard } from "./scoreboard";

const BUTTON =
  "rounded-2xl bg-gold px-8 py-3 font-display text-xl text-ink uppercase shadow-[4px_4px_0_var(--color-magenta)] transition hover:bg-tangerine active:translate-y-0.5";
const HERO_BUTTON =
  "rounded-3xl bg-gold px-10 py-4 font-display text-2xl text-ink uppercase shadow-[6px_6px_0_var(--color-magenta)] transition hover:bg-tangerine active:translate-y-0.5 sm:px-14 sm:py-5 sm:text-4xl";
const QUIT_BUTTON = "mx-auto mt-8 short:mt-3 block text-sm text-cream/70 underline hover:text-gold";
const MAX_TOTAL = ROUNDS_PER_GAME * (MAX_ROUND_POINTS + EXACT_BONUS) + MAX_BONUS_POINTS + EXACT_BONUS;

// The whole game on one client component: the reducer in lib/game.ts holds
// the state, and this file decides what to show for each phase.
export function Game() {
  const [state, dispatch] = useReducer(gameReducer, initialState);
  const [best, saveBest] = useBestScore();
  // The in-flight /api/game request, so a restart can cancel it and a late
  // response from an old game is never applied to a new one.
  const request = useRef<AbortController | null>(null);
  // The loading, game-over and error screens each have a heading here. The
  // button that led to them is gone, so focus moves to the heading instead of
  // falling back to the page. Guess screens focus their input (GuessForm) and
  // reveals focus the answer (Reveal).
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, [state.phase]);

  // Called from the Play, Play again and Try again buttons. The fetch lives
  // in this click handler, not in an effect or during render.
  async function startGame() {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    dispatch({ type: "start" });

    try {
      const response = await fetch("/api/game", { signal: controller.signal });
      const data = (await response.json()) as GameResponse;
      if (controller.signal.aborted) return;
      if ("error" in data) {
        dispatch({ type: "failed", message: data.error });
      } else if (!response.ok) {
        dispatch({ type: "failed", message: `The game server answered with HTTP ${response.status}.` });
      } else {
        dispatch({ type: "loaded", rounds: data.rounds });
      }
    } catch {
      if (controller.signal.aborted) return;
      dispatch({
        type: "failed",
        message: "Could not load a game. Check the terminal running `npm run dev` for errors.",
      });
    }
  }

  function quit() {
    request.current?.abort();
    request.current = null;
    dispatch({ type: "restart" });
  }

  // Save the best score here, in the click that ends the game, so it is
  // saved exactly once per game.
  function finishGame() {
    saveBest(totalScore(state));
    dispatch({ type: "finish" });
  }

  const round = state.rounds[state.index];
  const score = totalScore(state);
  const quitButton = (
    <button type="button" onClick={quit} className={QUIT_BUTTON}>
      Quit to title
    </button>
  );

  if (state.phase === "title") {
    return (
      <div className="my-auto text-center">
        <ShowTitle hero />
        <button type="button" onClick={startGame} className={`mt-12 short:mt-8 ${HERO_BUTTON}`}>
          Play
        </button>
      </div>
    );
  }

  return (
    <>
      <ShowTitle />
      {/* Each screen is centered under the title; one taller than the space
          scrolls here instead of growing the frame. */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="my-auto">{renderScreen()}</div>
      </div>
    </>
  );

  function renderScreen() {
    switch (state.phase) {
      case "loading":
        return (
          <div className="text-center">
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="font-display text-2xl text-gold focus:outline-none motion-safe:animate-pulse"
            >
              Warming up the time machine…
            </h2>
            {quitButton}
          </div>
        );

      case "guessing":
        return (
          <div>
            <Scoreboard round={state.index + 1} totalRounds={ROUNDS_PER_GAME} score={score} best={best} />
            <PriceTag item={round.item} year={round.year} />
            <GuessForm
              key={state.index}
              label={`What did it cost in ${round.year}?`}
              onSubmit={(cents) => dispatch({ type: "guess", cents })}
            />
            {quitButton}
          </div>
        );

      case "reveal":
        return (
          <div>
            <Scoreboard round={state.index + 1} totalRounds={ROUNDS_PER_GAME} score={score} best={best} />
            <Reveal
              key={state.index}
              round={round}
              guessCents={state.guesses[state.index]}
              score={state.scores[state.index]}
              onNext={() => dispatch({ type: "next" })}
              nextLabel={state.index + 1 < state.rounds.length ? "Next round" : "Bonus round"}
            />
            {quitButton}
          </div>
        );

      case "bonus":
        return (
          <div>
            <Scoreboard round={ROUNDS_PER_GAME + 1} totalRounds={ROUNDS_PER_GAME} score={score} best={best} />
            <p className="mx-auto mb-4 max-w-md text-center short:mb-2">
              <strong className="font-display text-gold">Bonus round!</strong> What would this cost in
              today&apos;s dollars? Going over is fine this time: closest
              wins, up to {MAX_BONUS_POINTS} points.
            </p>
            <PriceTag item={round.item} year={round.year} priceCents={round.answerCents} />
            <GuessForm
              label="Your guess in today's dollars"
              onSubmit={(cents) => dispatch({ type: "bonusGuess", cents })}
            />
            {quitButton}
          </div>
        );

      case "bonus-reveal":
        return (
          <div>
            <Scoreboard round={ROUNDS_PER_GAME + 1} totalRounds={ROUNDS_PER_GAME} score={score} best={best} />
            <Reveal
              bonus
              round={round}
              guessCents={state.bonusGuess ?? 0}
              score={state.bonusScore ?? { points: 0, over: false, exact: false }}
              onNext={finishGame}
              nextLabel="See final score"
            />
          </div>
        );

      case "over":
        return (
          <div className="text-center">
            <h2 ref={headingRef} tabIndex={-1} className="font-display text-3xl text-gold focus:outline-none">
              Game over!
            </h2>
            <p className="mt-4 text-lg">Your total</p>
            <p className="font-display text-6xl text-cream short:text-5xl">{score.toLocaleString("en-US")}</p>
            <p className="mt-1 text-sm text-cream/80">out of {MAX_TOTAL.toLocaleString("en-US")}</p>
            <p className="mt-4 font-display text-xl text-gold">
              Best score: {best === null ? "–" : best.toLocaleString("en-US")}
            </p>
            <ul className="mx-auto mt-6 max-w-sm space-y-1 text-left text-sm short:mt-3">
              {state.rounds.map((r, i) => (
                <li key={r.item.seriesId} className="flex justify-between gap-4">
                  <span>
                    {r.item.label}, {r.year}
                  </span>
                  <span className="font-display">+{state.scores[i]?.points ?? 0}</span>
                </li>
              ))}
              <li className="flex justify-between gap-4 text-gold">
                <span>Bonus: today&apos;s dollars</span>
                <span className="font-display">+{state.bonusScore?.points ?? 0}</span>
              </li>
            </ul>
            <button type="button" onClick={startGame} className={`mt-8 ${BUTTON}`}>
              Play again
            </button>
          </div>
        );

      case "error":
        return (
          <div className="text-center">
            <h2 ref={headingRef} tabIndex={-1} className="font-display text-3xl text-gold focus:outline-none">
              The time machine is stuck!
            </h2>
            <p role="alert" className="mx-auto mt-4 max-w-md rounded-2xl bg-stage p-4 text-left">
              {state.error}
            </p>
            <div className="mx-auto mt-4 max-w-md text-left text-sm">
              <p className="font-semibold text-teal">No FRED key yet?</p>
              <ol className="mt-1 list-decimal space-y-1 pl-5">
                <li>
                  Add your FRED API key to <code>.env</code> in the repo root, as the README shows.
                </li>
                <li>
                  Restart <code>npm run dev</code>, then click Try again.
                </li>
              </ol>
            </div>
            <button type="button" onClick={startGame} className={`mt-8 ${BUTTON}`}>
              Try again
            </button>
            {quitButton}
          </div>
        );
    }
  }
}
