import { describe, expect, it } from "vitest";
import { SAMPLE_ROUNDS } from "./fixtures";
import { sparkline } from "./sparkline";

describe("sparkline", () => {
  it("returns an empty path and no marker for no points", () => {
    expect(sparkline([], 2000, 300, 80)).toEqual({ path: "", marker: null });
  });

  it("draws a flat series as a horizontal line through the middle", () => {
    const points = [
      { year: 2000, cents: 100 },
      { year: 2001, cents: 100 },
      { year: 2002, cents: 100 },
    ];
    const { path, marker } = sparkline(points, 2001, 300, 80, 10);
    expect(path).toBe("M10 40 L150 40 L290 40");
    expect(marker).toEqual({ x: 150, y: 40 });
  });

  it("draws a single point as a flat line with the marker in the centre", () => {
    const { path, marker } = sparkline([{ year: 1990, cents: 120 }], 1990, 300, 80, 10);
    expect(path).toBe("M10 40 L290 40");
    expect(marker).toEqual({ x: 150, y: 40 });
  });

  it("puts the highest price at the top and the lowest at the bottom", () => {
    const points = [
      { year: 2000, cents: 100 },
      { year: 2010, cents: 300 },
    ];
    expect(sparkline(points, 2010, 300, 80, 10).path).toBe("M10 70 L290 10");
  });

  it("places the marker at the highlighted year's price", () => {
    const points = [
      { year: 2000, cents: 100 },
      { year: 2005, cents: 200 },
      { year: 2010, cents: 300 },
    ];
    expect(sparkline(points, 2005, 300, 80, 10).marker).toEqual({ x: 150, y: 40 });
  });

  it("has no marker when the highlighted year is not in the history", () => {
    expect(sparkline(SAMPLE_ROUNDS[0].history, 1970, 300, 80).marker).toBeNull();
  });

  it("keeps every point of a real history inside the padded box", () => {
    const { path, marker } = sparkline(SAMPLE_ROUNDS[2].history, 1980, 300, 80, 4);
    const numbers = path.match(/-?\d+(\.\d+)?/g)!.map(Number);
    const xs = numbers.filter((_, i) => i % 2 === 0);
    const ys = numbers.filter((_, i) => i % 2 === 1);
    expect(Math.min(...xs)).toBe(4);
    expect(Math.max(...xs)).toBe(296);
    expect(Math.min(...ys)).toBe(4);
    expect(Math.max(...ys)).toBe(76);
    expect(marker).not.toBeNull();
  });
});
