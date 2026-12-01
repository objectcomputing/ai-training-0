export type Category = "food" | "energy" | "housing";

export type Item = { seriesId: string; label: string; unit: string; category: Category };

export type PricePoint = { year: number; cents: number };

export type Round = {
  item: Item;
  year: number;
  answerCents: number;
  history: PricePoint[]; // ascending, complete years only
  latest: { date: string; cents: number }; // "YYYY-MM-DD", latest month
  adjustedCents: number; // answer in today's dollars (CPI)
};

export type RoundScore = { points: number; over: boolean; exact: boolean };

export type GameResponse = { rounds: Round[] } | { error: string };
