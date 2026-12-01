import type { Item } from "./types";

// FRED series for the CPI-U (all items, seasonally adjusted), used to convert
// a historical price into today's dollars.
export const CPI_SERIES_ID = "CPIAUCSL";

// Items the game can ask about. Each one is a FRED "average price" series from
// the BLS. To add an item, append an entry with its FRED series ID. The label
// is the plain item name and the unit says how much, so the screen reads
// "Eggs, per dozen, 1983".
// A new category is added to the `Category` type in lib/types.ts first.
export const ITEMS: Item[] = [
  // Food
  { seriesId: "APU0000708111", label: "Eggs", unit: "per dozen", category: "food" },
  { seriesId: "APU0000702111", label: "White bread", unit: "per lb", category: "food" },
  { seriesId: "APU0000709112", label: "Whole milk", unit: "per gallon", category: "food" },
  { seriesId: "APU0000711211", label: "Bananas", unit: "per lb", category: "food" },
  { seriesId: "APU0000703112", label: "Ground beef", unit: "per lb", category: "food" },
  { seriesId: "APU0000706111", label: "Whole chicken", unit: "per lb", category: "food" },

  // Energy
  { seriesId: "APU000074714", label: "Regular gas", unit: "per gallon", category: "energy" },
];
