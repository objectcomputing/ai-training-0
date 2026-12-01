type MarqueeFrameProps = {
  children: React.ReactNode;
  title?: string; // shown as the page's h1 on a sign above the content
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
export function MarqueeFrame({ children, title }: MarqueeFrameProps) {
  return (
    <div className="mx-auto w-full max-w-3xl p-3 sm:p-6">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] rounded-[2rem] border-4 border-gold bg-tangerine shadow-[0_0_40px_rgb(255_122_26/0.45)]">
        <div className="col-span-3">
          <Bulbs count={ROW_BULBS} />
        </div>
        <Bulbs count={SIDE_BULBS} vertical />
        <div className="rounded-2xl bg-stage-deep/95 px-4 py-6 sm:px-8">
          {title && (
            <h1 className="mb-6 -rotate-2 text-center font-display text-4xl leading-none tracking-tight text-gold uppercase [text-shadow:3px_3px_0_var(--color-magenta)] sm:text-6xl">
              {title}
            </h1>
          )}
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
