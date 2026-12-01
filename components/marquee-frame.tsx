type MarqueeFrameProps = {
  children: React.ReactNode;
};

const ROW_BULBS = 18;
const SIDE_BULBS = 8;

function Bulbs({ count, vertical = false }: { count: number; vertical?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`flex justify-between ${vertical ? "flex-col px-2 py-1" : "px-1 py-2"}`}
    >
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="bulb" />
      ))}
    </div>
  );
}

// The show frame: a rounded marquee border with chasing light bulbs.
export function MarqueeFrame({ children }: MarqueeFrameProps) {
  return (
    <div className="mx-auto w-full max-w-3xl p-3 sm:p-6">
      {/* A fixed height (the viewport, capped on tall screens) so the frame
          never resizes as the game moves between screens. */}
      <div className="grid h-[calc(100dvh-1.5rem)] max-h-[56rem] grid-cols-[auto_minmax(0,1fr)_auto] grid-rows-[auto_minmax(0,1fr)_auto] rounded-[2rem] border-4 border-gold bg-tangerine shadow-[0_0_40px_rgb(255_122_26/0.45)] sm:h-[calc(100dvh-3rem)]">
        <div className="col-span-3">
          <Bulbs count={ROW_BULBS} />
        </div>
        <Bulbs count={SIDE_BULBS} vertical />
        <div className="flex min-h-0 flex-col rounded-2xl bg-stage-deep/95 px-4 py-6 sm:px-8 short:py-3">
          {children}
        </div>
        <Bulbs count={SIDE_BULBS} vertical />
        <div className="col-span-3">
          <Bulbs count={ROW_BULBS} />
        </div>
      </div>
    </div>
  );
}

// The show's name, as the page h1: big and centered on the splash screen,
// smaller at the top of the frame during play.
export function ShowTitle({ hero = false }: { hero?: boolean }) {
  return (
    <h1 className={`shrink-0 text-center leading-none ${hero ? "@container w-full" : "mb-4 short:mb-2"}`}>
      <span
        className={`block -rotate-2 font-display tracking-tight text-gold uppercase [text-shadow:3px_3px_0_var(--color-magenta)] ${
          // On the splash, sized to the frame width (cqw) so it stays on one line.
          hero ? "text-[11cqw] whitespace-nowrap" : "text-4xl sm:text-5xl short:text-3xl"
        }`}
      >
        Price Is Right
      </span>
      <span className="sr-only">: </span>
      <span
        className={`block rotate-1 font-serif font-bold tracking-wide text-teal italic [text-shadow:0_0_14px_rgb(46_196_182/0.75),2px_2px_0_var(--color-stage-deep)] ${
          hero ? "mt-4 text-[10cqw] whitespace-nowrap" : "mt-2 text-3xl sm:text-4xl short:mt-1 short:text-2xl"
        }`}
      >
        Time Machine
      </span>
    </h1>
  );
}
