import { formatCents } from "@/lib/money";
import type { Item } from "@/lib/types";

type PriceTagProps = {
  item: Item;
  year: number;
  priceCents?: number; // leave out while the player is still guessing
};

// A big swinging price-tag card: "Eggs, per dozen, 1983".
export function PriceTag({ item, year, priceCents }: PriceTagProps) {
  return (
    <div className="mx-auto w-full max-w-sm origin-top -rotate-2 motion-safe:animate-swing">
      <div className="relative rounded-3xl border-4 border-tangerine bg-cream px-6 pt-10 pb-6 text-center short:pt-7 short:pb-3 text-ink shadow-[6px_6px_0_var(--color-magenta)]">
        {/* The hole the tag's string goes through. */}
        <span
          aria-hidden="true"
          className="absolute top-3 left-1/2 size-4 -translate-x-1/2 rounded-full border-4 border-tangerine bg-stage-deep"
        />
        <p className="font-display text-2xl leading-tight sm:text-3xl short:text-2xl">{item.label}</p>
        <p className="mt-1 text-sm font-semibold tracking-widest text-magenta uppercase">{item.unit}</p>
        <p className="mt-4 inline-block rounded-full bg-ink px-5 py-1 font-display text-4xl text-gold sm:text-5xl short:mt-2 short:text-3xl">
          <span className="sr-only">in </span>
          {year}
        </p>
        {priceCents !== undefined && (
          <p className="mt-4 font-display text-5xl text-ink short:mt-2 short:text-4xl">{formatCents(priceCents)}</p>
        )}
      </div>
    </div>
  );
}
