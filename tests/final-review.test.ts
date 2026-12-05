import { describe, expect, it } from "vitest";
import { check, PACKS } from "../src/core/index.js";

// Added after the final review on 5 December 2026: a market index's move over a day is market news, not a product's
// past performance, unless the line goes on to the product's own figures.
const run = (text: string) =>
  check(text, PACKS, {
    contentType: "blog",
    audience: "retail",
    countries: ["GB"],
    excludedCountries: [],
    channels: ["website"],
  });
const perf = (text: string) => run(text).findings.some((f) => /past-performance|comparisons/.test(f.ruleId));

describe("final review", () => {
  it("does not read a day's index move as past performance", () => {
    expect(perf("The S&P 500 slipped 0.6% on Thursday.")).toBe(false);
    expect(perf("In late trading the Nasdaq was down 1.4% today.")).toBe(false);
  });
  it("still reads the product's own figures in the same line", () => {
    expect(perf("The S&P 500 slipped 0.6% on Thursday, while our fund returned 9% last year.")).toBe(true);
    expect(perf("Our Growth Pot rose 4% today.")).toBe(true);
  });
});
