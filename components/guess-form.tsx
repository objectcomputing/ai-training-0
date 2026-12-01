"use client";

import { useEffect, useId, useRef, useState } from "react";
import { parseDollars } from "@/lib/money";

type GuessFormProps = {
  label: string; // e.g. "Your guess for 1983"
  onSubmit: (cents: number) => void;
  disabled?: boolean;
};

// A labelled dollar input. Calls onSubmit with whole cents, or shows a
// message if what the player typed is not a dollar amount.
export function GuessForm({ label, onSubmit, disabled = false }: GuessFormProps) {
  const id = useId();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // The button the player just clicked (Play, Next round, Bonus round) is
  // gone once this form appears, so put focus where the next answer goes.
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cents = parseDollars(value);
    if (cents === null) {
      setError("Enter a dollar amount, like 1.25 or $3.50.");
      return;
    }
    setError(null);
    setValue("");
    onSubmit(cents);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mx-auto mt-6 w-full max-w-sm short:mt-3">
      <label htmlFor={id} className="block text-center font-display text-lg text-gold">
        {label}
      </label>
      <div className="mt-2 flex gap-3">
        <div className="flex min-w-0 flex-1 items-center rounded-2xl border-4 border-teal bg-cream px-3 text-ink focus-within:border-gold">
          <span aria-hidden="true" className="font-display text-2xl">
            $
          </span>
          <input
            ref={inputRef}
            id={id}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.00"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            disabled={disabled}
            aria-invalid={error !== null}
            aria-describedby={error ? `${id}-error` : undefined}
            className="w-full bg-transparent py-2 pl-1 font-display text-2xl text-ink placeholder:text-ink/40"
          />
        </div>
        <button
          type="submit"
          disabled={disabled}
          className="rounded-2xl bg-gold px-5 font-display text-lg text-ink uppercase shadow-[4px_4px_0_var(--color-magenta)] transition hover:bg-tangerine active:translate-y-0.5 disabled:opacity-50"
        >
          Guess
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-2 text-center font-semibold text-gold">
          {error}
        </p>
      )}
    </form>
  );
}
