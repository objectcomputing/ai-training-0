// All money in the game is integer cents. These helpers convert between
// what a player types ("$1,234.50") and cents (123450).

// Optional "$", then either comma-grouped thousands ("1,234") or plain digits,
// then an optional decimal part of one or two digits.
const DOLLARS = /^\$?(\d{1,3}(?:,\d{3})+|\d*)(?:\.(\d{1,2}))?$/;

export function parseDollars(input: string): number | null {
  const match = DOLLARS.exec(input.trim());
  if (!match) return null;

  const [, whole, fraction] = match;
  if (whole === "" && fraction === undefined) return null; // "" or "$"

  const dollars = Number(whole.replaceAll(",", "") || "0");
  const cents = Number((fraction ?? "").padEnd(2, "0"));
  const total = dollars * 100 + cents;
  return Number.isSafeInteger(total) ? total : null;
}

const USD = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function formatCents(cents: number): string {
  return USD.format(Math.round(cents) / 100);
}
