import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearFredCache, MissingApiKeyError, parseObservations } from "./fred";
import {
  FRED_CPI_ANNUAL_JSON,
  FRED_CPI_LATEST_JSON,
  FRED_EGGS_ANNUAL_JSON,
  FRED_EGGS_LATEST_JSON,
  SAMPLE_ROUNDS,
} from "./fixtures";
import { CPI_SERIES_ID, ITEMS } from "./items";
import { adjustForInflation, buildRound, createGame, pickItems, playableYears, toPricePoints } from "./round";

const eggsAnnual = parseObservations(FRED_EGGS_ANNUAL_JSON);
const eggsLatest = parseObservations(FRED_EGGS_LATEST_JSON)[0];
const cpiAnnual = parseObservations(FRED_CPI_ANNUAL_JSON);
const cpiLatest = parseObservations(FRED_CPI_LATEST_JSON)[0];

// A repeatable stand-in for Math.random.
function sequence(...values: number[]) {
  let i = 0;
  return () => values[i++ % values.length];
}

describe("price helpers", () => {
  it("converts dollars to whole cents", () => {
    expect(toPricePoints([{ date: "2019-01-01", value: 1.408 }])).toEqual([{ year: 2019, cents: 141 }]);
  });

  it("rounds exact half cents up despite floating-point error", () => {
    // 1.005 * 100 is 100.49999999999999 and 0.565 * 100 is 56.49999999999999.
    const points = toPricePoints([
      { date: "2000-01-01", value: 1.005 },
      { date: "2001-01-01", value: 0.565 },
    ]);
    expect(points.map((p) => p.cents)).toEqual([101, 57]);
  });

  it("plays every complete year from the FRED fixtures", () => {
    // FRED sends "." for the partial 2026, so parsing has already dropped it.
    const years = playableYears(toPricePoints(eggsAnnual), eggsLatest.date);
    expect(years).toEqual([2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]);
  });

  it("leaves out the latest observation's year even if it has a value", () => {
    const history = [
      { year: 2024, cents: 317 },
      { year: 2025, cents: 462 },
      { year: 2026, cents: 321 },
    ];
    expect(playableYears(history, "2026-09-01")).toEqual([2024, 2025]);
  });

  it("adjusts for inflation with the CPI ratio", () => {
    expect(adjustForInflation(100, 100, 250)).toBe(250);
    expect(adjustForInflation(141, 255.657, 331.842)).toBe(183);
  });
});

describe("pickItems", () => {
  it("picks the requested number of distinct items", () => {
    for (const random of [Math.random, sequence(0), sequence(0.999)]) {
      const picked = pickItems(ITEMS, 5, random);
      expect(picked).toHaveLength(5);
      expect(new Set(picked.map((i) => i.seriesId)).size).toBe(5);
      picked.forEach((item) => expect(ITEMS).toContain(item));
    }
  });
});

describe("buildRound", () => {
  it("builds the sample eggs round from the FRED fixtures", () => {
    const round = buildRound({ item: ITEMS[0], year: 2019, annual: eggsAnnual, latest: eggsLatest, cpiAnnual, cpiLatest });
    expect(round).toEqual(SAMPLE_ROUNDS[0]);
  });

  it("adjusts the unrounded price for inflation, rounding only once", () => {
    // $1.004 doubles to 200.8¢ → 201¢. Doubling the rounded 100¢ would give 200¢.
    const round = buildRound({
      item: ITEMS[0],
      year: 2000,
      annual: [{ date: "2000-01-01", value: 1.004 }],
      latest: { date: "2001-06-01", value: 2 },
      cpiAnnual: [{ date: "2000-01-01", value: 100 }],
      cpiLatest: { date: "2001-06-01", value: 200 },
    });
    expect(round.answerCents).toBe(100);
    expect(round.adjustedCents).toBe(201);
  });

  it("refuses a year with no complete data", () => {
    const input = { item: ITEMS[0], annual: eggsAnnual, latest: eggsLatest, cpiAnnual, cpiLatest };
    expect(() => buildRound({ ...input, year: 2026 })).toThrow(/2026/);
  });
});

describe("createGame", () => {
  // CPI requests get the CPI fixtures (or `cpiAnnualJson`); every item gets
  // the eggs fixtures.
  function stubFred(cpiAnnualJson: unknown = FRED_CPI_ANNUAL_JSON) {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string) => {
        const params = new URL(input).searchParams;
        const isCpi = params.get("series_id") === CPI_SERIES_ID;
        const isLatest = params.get("sort_order") === "desc";
        if (isCpi) return Response.json(isLatest ? FRED_CPI_LATEST_JSON : cpiAnnualJson);
        return Response.json(isLatest ? FRED_EGGS_LATEST_JSON : FRED_EGGS_ANNUAL_JSON);
      }),
    );
  }

  // The CPI annual fixture cut down to the given years.
  function cpiAnnualFor(years: number[]) {
    return {
      ...FRED_CPI_ANNUAL_JSON,
      observations: FRED_CPI_ANNUAL_JSON.observations.filter((o) => years.includes(Number(o.date.slice(0, 4)))),
    };
  }

  beforeEach(() => {
    clearFredCache();
    vi.stubEnv("FRED_API_KEY", "test-key");
    stubFred();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("builds five rounds with different items and complete years", async () => {
    const rounds = await createGame(5, sequence(0.1, 0.5, 0.9, 0.3, 0.7));

    expect(rounds).toHaveLength(5);
    expect(new Set(rounds.map((r) => r.item.seriesId)).size).toBe(5);
    for (const round of rounds) {
      expect(round.year).toBeGreaterThanOrEqual(2018);
      expect(round.year).toBeLessThanOrEqual(2025);
      expect(round.history.map((p) => p.year)).toContain(round.year);
    }
    // Annual + latest for five items and for CPI.
    expect(fetch).toHaveBeenCalledTimes(12);
  });

  it("only picks years that also have a CPI value", async () => {
    // The eggs data covers 2018–2025, but CPI only 2019. Random 0 would pick
    // 2018, the first item year, if years without CPI were not filtered out.
    stubFred(cpiAnnualFor([2019]));
    const rounds = await createGame(5, sequence(0));
    expect(rounds.map((r) => r.year)).toEqual([2019, 2019, 2019, 2019, 2019]);
  });

  it("fails when an item has no year with both a price and a CPI value", async () => {
    stubFred(cpiAnnualFor([1980]));
    await expect(createGame(5, sequence(0))).rejects.toThrow(/No playable years/);
  });

  it("fails with MissingApiKeyError when the key is unset", async () => {
    vi.stubEnv("FRED_API_KEY", undefined);
    await expect(createGame()).rejects.toThrow(MissingApiKeyError);
    expect(fetch).not.toHaveBeenCalled();
  });
});
