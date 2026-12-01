import type { PricePoint } from "./types";

export type SparklineShape = {
  path: string; // SVG path "d" attribute for the price line
  marker: { x: number; y: number } | null; // where highlightYear sits, if it is in the data
};

// Scales a price history into a w×h box (leaving `pad` on every side) and
// returns an SVG path plus the position of the highlighted year. Years run
// left to right and higher prices sit higher up. A series with one point or
// one price is drawn as a flat line through the middle.
export function sparkline(
  points: PricePoint[],
  highlightYear: number,
  w: number,
  h: number,
  pad = 4,
): SparklineShape {
  if (points.length === 0) return { path: "", marker: null };

  const years = points.map((p) => p.year);
  const prices = points.map((p) => p.cents);
  const minYear = Math.min(...years);
  const maxYear = Math.max(...years);
  const minCents = Math.min(...prices);
  const maxCents = Math.max(...prices);

  const x = (year: number) =>
    maxYear === minYear ? w / 2 : pad + ((year - minYear) / (maxYear - minYear)) * (w - 2 * pad);
  const y = (cents: number) =>
    maxCents === minCents ? h / 2 : pad + ((maxCents - cents) / (maxCents - minCents)) * (h - 2 * pad);

  const path =
    points.length === 1
      ? `M${round(pad)} ${round(h / 2)} L${round(w - pad)} ${round(h / 2)}`
      : points.map((p, i) => `${i === 0 ? "M" : "L"}${round(x(p.year))} ${round(y(p.cents))}`).join(" ");

  const hit = points.find((p) => p.year === highlightYear);
  const marker = hit ? { x: round(x(hit.year)), y: round(y(hit.cents)) } : null;

  return { path, marker };
}

// One decimal place is plenty for a 300px-wide chart and keeps paths short.
function round(n: number): number {
  return Math.round(n * 10) / 10;
}
