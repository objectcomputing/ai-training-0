import { formatCents } from "@/lib/money";
import { sparkline } from "@/lib/sparkline";
import type { PricePoint } from "@/lib/types";

type SparklineProps = {
  points: PricePoint[]; // ascending by year
  highlightYear: number;
};

const W = 300;
const H = 80;

// A tiny price-history chart with the round's year marked.
export function Sparkline({ points, highlightYear }: SparklineProps) {
  if (points.length === 0) return null;

  const { path, marker } = sparkline(points, highlightYear, W, H, 6);
  const first = points[0];
  const last = points[points.length - 1];
  const highlighted = points.find((p) => p.year === highlightYear);
  const description =
    `Price history: ${formatCents(first.cents)} in ${first.year}, ` +
    `${formatCents(last.cents)} in ${last.year}` +
    (highlighted ? `; ${highlightYear} is marked at ${formatCents(highlighted.cents)}.` : ".");

  return (
    <figure className="mx-auto w-full max-w-sm">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={description} className="h-auto w-full">
        {marker && (
          <line
            x1={marker.x}
            x2={marker.x}
            y1={0}
            y2={H}
            className="stroke-gold"
            strokeWidth={2}
            strokeDasharray="4 4"
          />
        )}
        <path
          d={path}
          fill="none"
          className="stroke-teal"
          strokeWidth={3}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {marker && (
          <circle cx={marker.x} cy={marker.y} r={6} className="fill-gold stroke-stage-deep" strokeWidth={2} />
        )}
      </svg>
      <figcaption aria-hidden="true" className="flex justify-between text-xs text-cream/80">
        <span>{first.year}</span>
        <span>{last.year}</span>
      </figcaption>
    </figure>
  );
}
