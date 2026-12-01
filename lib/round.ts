// Turns FRED data into game rounds: picks items and years, converts prices
// to cents, and works out what each historical price is in today's dollars.
import { getAnnualAverages, getLatestObservation, type Observation } from "./fred";
import { CPI_SERIES_ID, ITEMS } from "./items";
import type { Item, PricePoint, Round } from "./types";

const yearOf = (date: string) => Number(date.slice(0, 4));
// dollars * 100 can land just under a half cent (1.005 * 100 is
// 100.49999999999999), so trim the floating-point noise before rounding.
const toCents = (dollars: number) => Math.round(Number((dollars * 100).toFixed(6)));

export function toPricePoints(obs: Observation[]): PricePoint[] {
  return obs
    .map((o) => ({ year: yearOf(o.date), cents: toCents(o.value) }))
    .sort((a, b) => a.year - b.year);
}

// The current year's annual average only covers the months so far, so only
// years before the latest observation's year count.
export function playableYears(history: PricePoint[], latestDate: string): number[] {
  const currentYear = yearOf(latestDate);
  return history.filter((p) => p.year < currentYear).map((p) => p.year);
}

// `cents` may be fractional (an unrounded price), so the result is rounded once.
export function adjustForInflation(cents: number, cpiThen: number, cpiNow: number): number {
  return Math.round((cents * cpiNow) / cpiThen);
}

// Fisher-Yates shuffle of a copy, then take the first `count`: no repeats.
export function pickItems(items: Item[], count: number, random: () => number = Math.random): Item[] {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, count);
}

export function buildRound(input: {
  item: Item;
  year: number;
  annual: Observation[];
  latest: Observation;
  cpiAnnual: Observation[];
  cpiLatest: Observation;
}): Round {
  const { item, year, annual, latest, cpiAnnual, cpiLatest } = input;

  const allPoints = toPricePoints(annual);
  const complete = new Set(playableYears(allPoints, latest.date));
  const history = allPoints.filter((p) => complete.has(p.year));

  const answer = history.find((p) => p.year === year);
  const answerDollars = annual.find((o) => yearOf(o.date) === year)?.value;
  if (!answer || answerDollars === undefined) {
    throw new Error(`No complete-year price for ${item.label} in ${year}`);
  }
  const cpiThen = cpiAnnual.find((o) => yearOf(o.date) === year);
  if (!cpiThen) throw new Error(`No CPI value for ${year}`);

  return {
    item,
    year,
    answerCents: answer.cents,
    history,
    latest: { date: latest.date, cents: toCents(latest.value) },
    // From the unrounded price, so it is rounded only once.
    adjustedCents: adjustForInflation(answerDollars * 100, cpiThen.value, cpiLatest.value),
  };
}

// Fetches everything a game needs from FRED in parallel and builds `count`
// rounds, each with a different item and a random complete year.
export async function createGame(count = 5, random: () => number = Math.random): Promise<Round[]> {
  const items = pickItems(ITEMS, count, random);

  const [cpiAnnual, cpiLatest, series] = await Promise.all([
    getAnnualAverages(CPI_SERIES_ID),
    getLatestObservation(CPI_SERIES_ID),
    Promise.all(
      items.map(async (item) => {
        const [annual, latest] = await Promise.all([
          getAnnualAverages(item.seriesId),
          getLatestObservation(item.seriesId),
        ]);
        return { item, annual, latest };
      }),
    ),
  ]);

  const cpiYears = new Set(cpiAnnual.map((o) => yearOf(o.date)));
  return series.map(({ item, annual, latest }) => {
    const years = playableYears(toPricePoints(annual), latest.date).filter((y) => cpiYears.has(y));
    if (years.length === 0) throw new Error(`No playable years for ${item.label}`);
    const year = years[Math.floor(random() * years.length)];
    return buildRound({ item, year, annual, latest, cpiAnnual, cpiLatest });
  });
}
