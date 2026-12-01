// Test fixtures: sample FRED responses and sample rounds. Values are close to
// real FRED data but trimmed and rounded to keep the file short. Nothing here
// is used by the running app.
import { ITEMS } from "./items";
import type { Item, Round } from "./types";

// Builds a raw FRED /fred/series/observations JSON body around [date, value]
// rows, with the same envelope fields the real API returns.
function fredResponse(
  rows: [date: string, value: string][],
  options: { sortOrder: "asc" | "desc"; limit: number; count: number },
) {
  return {
    realtime_start: "2026-12-01",
    realtime_end: "2026-12-01",
    observation_start: "1600-01-01",
    observation_end: "9999-12-31",
    units: "lin",
    output_type: 1,
    file_type: "json",
    order_by: "observation_date",
    sort_order: options.sortOrder,
    count: options.count,
    offset: 0,
    limit: options.limit,
    observations: rows.map(([date, value]) => ({
      realtime_start: "2026-12-01",
      realtime_end: "2026-12-01",
      date,
      value,
    })),
  };
}

// Eggs (APU0000708111), annual averages (frequency=a&aggregation_method=avg),
// trimmed to 2018 onward. Like the real API, FRED reports the partial current
// year (2026, data runs through Oct 2026) as "." because it has no complete
// annual average yet.
export const FRED_EGGS_ANNUAL_JSON = fredResponse(
  [
    ["2018-01-01", "1.743"],
    ["2019-01-01", "1.408"],
    ["2020-01-01", "1.506"],
    ["2021-01-01", "1.669"],
    ["2022-01-01", "2.864"],
    ["2023-01-01", "2.882"],
    ["2024-01-01", "3.172"],
    ["2025-01-01", "4.617"],
    ["2026-01-01", "."],
  ],
  { sortOrder: "asc", limit: 100000, count: 9 },
);

// Eggs, latest monthly values (sort_order=desc&limit=12). The newest month is
// missing ("."), so the latest usable value is 2026-09-01 = $3.091.
export const FRED_EGGS_LATEST_JSON = fredResponse(
  [
    ["2026-10-01", "."],
    ["2026-09-01", "3.091"],
    ["2026-08-01", "3.024"],
    ["2026-07-01", "2.987"],
    ["2026-06-01", "3.012"],
    ["2026-05-01", "3.118"],
    ["2026-04-01", "3.207"],
    ["2026-03-01", "3.344"],
    ["2026-02-01", "3.412"],
    ["2026-01-01", "3.468"],
    ["2025-12-01", "3.541"],
    ["2025-11-01", "3.602"],
  ],
  { sortOrder: "desc", limit: 12, count: 562 },
);

// CPI (CPIAUCSL), annual averages for the years the sample rounds use, plus
// the partial 2026 that FRED reports as ".".
export const FRED_CPI_ANNUAL_JSON = fredResponse(
  [
    ["1980-01-01", "82.384"],
    ["1985-01-01", "107.567"],
    ["1995-01-01", "152.383"],
    ["2005-01-01", "195.267"],
    ["2018-01-01", "251.107"],
    ["2019-01-01", "255.657"],
    ["2020-01-01", "258.811"],
    ["2021-01-01", "270.970"],
    ["2022-01-01", "292.655"],
    ["2023-01-01", "304.702"],
    ["2024-01-01", "313.689"],
    ["2025-01-01", "321.981"],
    ["2026-01-01", "."],
  ],
  { sortOrder: "asc", limit: 100000, count: 13 },
);

// CPI, latest monthly values (sort_order=desc&limit=12). "Now" is 331.842.
export const FRED_CPI_LATEST_JSON = fredResponse(
  [
    ["2026-10-01", "331.842"],
    ["2026-09-01", "331.208"],
    ["2026-08-01", "330.517"],
    ["2026-07-01", "329.934"],
    ["2026-06-01", "329.402"],
    ["2026-05-01", "328.871"],
    ["2026-04-01", "328.290"],
    ["2026-03-01", "327.703"],
    ["2026-02-01", "327.115"],
    ["2026-01-01", "326.588"],
    ["2025-12-01", "325.931"],
    ["2025-11-01", "325.304"],
  ],
  { sortOrder: "desc", limit: 12, count: 958 },
);

function item(seriesId: string): Item {
  const found = ITEMS.find((i) => i.seriesId === seriesId);
  if (!found) throw new Error(`Unknown series ${seriesId}`);
  return found;
}

// Five rounds with distinct items. answerCents is the history point for the
// round's year, and adjustedCents is the round's unrounded annual price times
// 331.842 / cpiThen, rounded once, using the CPI fixtures above. Round 0 (eggs) is exactly what buildRound should
// produce from the eggs and CPI JSON above. The other histories are sampled
// every five years to stay short; real rounds have one point per year.
export const SAMPLE_ROUNDS: Round[] = [
  {
    // cpiThen 255.657 (2019)
    item: item("APU0000708111"),
    year: 2019,
    answerCents: 141,
    history: [
      { year: 2018, cents: 174 },
      { year: 2019, cents: 141 },
      { year: 2020, cents: 151 },
      { year: 2021, cents: 167 },
      { year: 2022, cents: 286 },
      { year: 2023, cents: 288 },
      { year: 2024, cents: 317 },
      { year: 2025, cents: 462 },
    ],
    latest: { date: "2026-09-01", cents: 309 },
    adjustedCents: 183,
  },
  {
    // cpiThen 107.567 (1985)
    item: item("APU0000702111"),
    year: 1985,
    answerCents: 55,
    history: [
      { year: 1980, cents: 51 },
      { year: 1985, cents: 55 },
      { year: 1990, cents: 70 },
      { year: 1995, cents: 84 },
      { year: 2000, cents: 99 },
      { year: 2005, cents: 104 },
      { year: 2010, cents: 139 },
      { year: 2015, cents: 142 },
      { year: 2020, cents: 143 },
      { year: 2025, cents: 186 },
    ],
    latest: { date: "2026-09-01", cents: 191 },
    adjustedCents: 170,
  },
  {
    // cpiThen 82.384 (1980). The earliest year, so this is the bonus round.
    item: item("APU000074714"),
    year: 1980,
    answerCents: 122,
    history: [
      { year: 1976, cents: 61 },
      { year: 1980, cents: 122 },
      { year: 1985, cents: 120 },
      { year: 1990, cents: 116 },
      { year: 1995, cents: 115 },
      { year: 2000, cents: 152 },
      { year: 2005, cents: 230 },
      { year: 2010, cents: 279 },
      { year: 2015, cents: 245 },
      { year: 2020, cents: 218 },
      { year: 2025, cents: 314 },
    ],
    latest: { date: "2026-10-01", cents: 309 },
    adjustedCents: 491,
  },
  {
    // cpiThen 195.267 (2005)
    item: item("APU0000709112"),
    year: 2005,
    answerCents: 319,
    history: [
      { year: 1996, cents: 262 },
      { year: 2000, cents: 278 },
      { year: 2005, cents: 319 },
      { year: 2010, cents: 326 },
      { year: 2015, cents: 342 },
      { year: 2020, cents: 332 },
      { year: 2025, cents: 414 },
    ],
    latest: { date: "2026-09-01", cents: 421 },
    adjustedCents: 542,
  },
  {
    // cpiThen 152.383 (1995)
    item: item("APU0000711211"),
    year: 1995,
    answerCents: 49,
    history: [
      { year: 1980, cents: 34 },
      { year: 1985, cents: 37 },
      { year: 1990, cents: 43 },
      { year: 1995, cents: 49 },
      { year: 2000, cents: 51 },
      { year: 2005, cents: 49 },
      { year: 2010, cents: 59 },
      { year: 2015, cents: 58 },
      { year: 2020, cents: 58 },
      { year: 2025, cents: 64 },
    ],
    latest: { date: "2026-09-01", cents: 65 },
    adjustedCents: 107,
  },
];

// Index in SAMPLE_ROUNDS of the round with the earliest year (gas, 1980).
export const SAMPLE_EARLIEST_ROUND_INDEX = 2;
