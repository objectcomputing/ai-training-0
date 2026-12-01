"use client";

import { useEffect, useRef } from "react";
import { formatCents } from "@/lib/money";
import type { Round, RoundScore } from "@/lib/types";
import { Sparkline } from "./sparkline";

type RevealProps = {
  round: Round;
  guessCents: number;
  score: RoundScore;
  onNext: () => void;
  nextLabel: string; // e.g. "Next round" or "See final score"
  bonus?: boolean; // the inflation bonus: the answer is round.adjustedCents
};

// "2026-09-01" → "September 2026". UTC so the month never shifts by time zone.
function monthYear(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function Callout({ score, bonus }: { score: RoundScore; bonus: boolean }) {
  if (score.exact) return <>Right on the money! Exact-price bonus!</>;
  if (score.over) return <>Oh no, you went over! No points this round.</>;
  if (score.points === 0) return <>Too far off to score. So close… ish.</>;
  return bonus ? <>Close to today&apos;s price. Nice!</> : <>Under without going over. Nice!</>;
}

export function Reveal({ round, guessCents, score, onNext, nextLabel, bonus = false }: RevealProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const answerCents = bonus ? round.adjustedCents : round.answerCents;
  const { item, year, latest } = round;

  // The guess form disappears when the reveal appears, so move keyboard and
  // screen-reader focus to the answer instead of losing it.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <section className="text-center">
      <p className="text-sm font-semibold tracking-widest text-teal uppercase">
        {item.label}, {item.unit}, {year}
        {bonus && " — in today's dollars"}
      </p>

      <h2 ref={headingRef} tabIndex={-1} className="mt-3 focus:outline-none">
        <span className="sr-only">It cost </span>
        <span className="inline-block rounded-3xl border-4 border-gold bg-cream px-4 py-2 font-display text-5xl text-ink shadow-[6px_6px_0_var(--color-magenta)] motion-safe:animate-flip sm:px-8 sm:text-6xl short:text-4xl">
          {formatCents(answerCents)}
        </span>
      </h2>

      <p className="mt-3 text-lg short:mt-2">
        Your guess: <strong className="font-display">{formatCents(guessCents)}</strong>
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
        <p
          className={`w-fit rounded-full px-5 py-2 font-display text-lg motion-safe:animate-pop ${
            score.over ? "bg-magenta text-cream" : "bg-gold text-ink"
          }`}
        >
          <Callout score={score} bonus={bonus} />
        </p>
        <p className="font-display text-3xl text-gold motion-safe:animate-pop [animation-delay:0.2s]">
          +{score.points} points
        </p>
      </div>

      <div className="mt-4 grid items-center gap-3 rounded-2xl bg-stage p-4 sm:grid-cols-2 short:mt-3 short:p-3">
        <Sparkline points={round.history} highlightYear={year} />
        <ul className="space-y-1 text-sm sm:text-left">
          {bonus ? (
            <li>
              In {year} it was {formatCents(round.answerCents)} on the shelf.
            </li>
          ) : (
            <li>
              That&apos;s about {formatCents(round.adjustedCents)} in today&apos;s dollars.
            </li>
          )}
          <li>
            Today it costs {formatCents(latest.cents)} ({monthYear(latest.date)}).
          </li>
        </ul>
      </div>

      <button
        type="button"
        onClick={onNext}
        className="mt-5 rounded-2xl bg-gold px-8 py-3 short:mt-3 short:py-2 font-display text-xl text-ink uppercase shadow-[4px_4px_0_var(--color-magenta)] transition hover:bg-tangerine active:translate-y-0.5"
      >
        {nextLabel}
      </button>
    </section>
  );
}
