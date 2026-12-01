import type { Item } from "./types";

// FRED series for the CPI-U (all items, seasonally adjusted), used to convert
// a historical price into today's dollars.
export const CPI_SERIES_ID = "CPIAUCSL";

// Items the game can ask about. Each one is a FRED "average price" series from
// the BLS. To add an item, append an entry with its FRED series ID.
export const ITEMS: Item[] = [
  // Food
  { seriesId: "APU0000708111", label: "A dozen eggs", unit: "per dozen", category: "food" },
  { seriesId: "APU0000702111", label: "A pound of white bread", unit: "per lb", category: "food" },
  { seriesId: "APU0000709112", label: "A gallon of whole milk", unit: "per gallon", category: "food" },
  { seriesId: "APU0000711211", label: "A pound of bananas", unit: "per lb", category: "food" },
  { seriesId: "APU0000703112", label: "A pound of ground beef", unit: "per lb", category: "food" },
  { seriesId: "APU0000706111", label: "A pound of whole chicken", unit: "per lb", category: "food" },

  // Energy
  { seriesId: "APU000074714", label: "A gallon of regular gas", unit: "per gallon", category: "energy" },
];
