import { describe, expect, it } from "vitest";
import { formatCents, parseDollars } from "./money";

describe("parseDollars", () => {
  it.each([
    ["0.88", 88],
    ["$0.88", 88],
    [".88", 88],
    ["$.5", 50],
    ["3", 300],
    ["3.5", 350],
    ["$1,234.5", 123450],
    ["1234.56", 123456],
    ["1,000,000", 100000000],
    ["0", 0],
    ["$0.00", 0],
    ["  $2.10  ", 210],
  ])("parses %j as %i cents", (input, cents) => {
    expect(parseDollars(input)).toBe(cents);
  });

  it.each([
    "",
    "   ",
    "$",
    ".",
    "abc",
    "-1",
    "$-1.00",
    "1.234",
    "1.",
    "1,23",
    "12,34.5",
    ",123",
    "1 000",
    "$ 5",
    "5$",
    "1e3",
    "0x10",
    "99999999999999999999",
  ])("rejects %j", (input) => {
    expect(parseDollars(input)).toBeNull();
  });
});

describe("formatCents", () => {
  it.each([
    [0, "$0.00"],
    [5, "$0.05"],
    [88, "$0.88"],
    [100, "$1.00"],
    [123450, "$1,234.50"],
    [100000000, "$1,000,000.00"],
  ])("formats %i cents as %s", (cents, text) => {
    expect(formatCents(cents)).toBe(text);
  });

  it("round-trips with parseDollars", () => {
    for (const cents of [0, 1, 88, 309, 123450]) {
      expect(parseDollars(formatCents(cents))).toBe(cents);
    }
  });
});
